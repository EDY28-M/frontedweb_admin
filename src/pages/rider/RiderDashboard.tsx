import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { RiderPortalService } from '../../services/api';
import { socketService } from '../../services/socketService';
import { readMapPoint, type MapPoint } from '../../utils/mapPoint';
const RiderDeliveryMap = lazy(() => import('../../components/RiderDeliveryMap'));
import { Package, MapPin, Map, RefreshCw, LogOut, CheckCircle, Check, Truck, Navigation, X } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_ACTION_LABELS,
  ORDER_STATUS_BADGE_CLASS,
  allowedNextStatuses,
  type OrderStatus,
} from '../../constants/orderStatus';

const headerButtonStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.4rem',
  padding: '0.6rem 1rem',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color-solid)',
  cursor: 'pointer',
};

const primaryButtonStyle: CSSProperties = {
  flex: 1,
  padding: '0.8rem',
  borderRadius: 'var(--radius-md)',
  border: 'none',
  background: 'var(--primary)',
  color: '#fff',
  fontWeight: 600,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '0.4rem',
};

const secondaryButtonStyle: CSSProperties = {
  flex: 1,
  padding: '0.8rem',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color-solid)',
  color: 'var(--text-muted)',
  fontWeight: 600,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '0.4rem',
};

const formatAddress = (order: any) => {
  const a = order?.addresses;
  if (!a) return 'Sin dirección';
  return [a.address_line1, a.district, a.city].filter(Boolean).join(', ');
};

// One action button per available forward transition for the active-order
// card. `secondary` actions (release/fail/return) ask for confirmation
// first since they're disruptive to the delivery in progress.
interface RiderActionDef {
  status: OrderStatus;
  label: string;
  variant: 'primary' | 'secondary';
  confirm?: string;
}

const activeOrderActions = (status: OrderStatus): RiderActionDef[] => {
  const next = allowedNextStatuses(status, 'rider');
  if (status === 'rider_assigned') {
    return next.map((s) => ({
      status: s,
      label: s === 'picked_up' ? 'Recogí el pedido' : ORDER_STATUS_ACTION_LABELS[s] || ORDER_STATUS_LABELS[s],
      variant: s === 'picked_up' ? 'primary' : 'secondary',
      confirm: s === 'ready_for_pickup' ? '¿Soltar este pedido? Volverá a la bolsa de pedidos disponibles.' : undefined,
    }));
  }
  if (status === 'on_the_way') {
    return next.map((s) => ({
      status: s,
      label: ORDER_STATUS_ACTION_LABELS[s] || ORDER_STATUS_LABELS[s],
      variant: s === 'delivered' ? 'primary' : 'secondary',
      confirm: s === 'failed_delivery' || s === 'returned_to_store'
        ? `¿Confirmas "${ORDER_STATUS_ACTION_LABELS[s] || ORDER_STATUS_LABELS[s]}" para este pedido?`
        : undefined,
    }));
  }
  if (status === 'failed_delivery') {
    return next.map((s) => ({
      status: s,
      label: s === 'on_the_way' ? 'Reintentar entrega' : ORDER_STATUS_ACTION_LABELS[s] || ORDER_STATUS_LABELS[s],
      variant: s === 'on_the_way' ? 'primary' : 'secondary',
      confirm: s === 'returned_to_store' ? '¿Confirmas devolver este pedido a la tienda?' : undefined,
    }));
  }
  // picked_up -> on_the_way (single primary action)
  return next.map((s) => ({
    status: s,
    label: ORDER_STATUS_ACTION_LABELS[s] || ORDER_STATUS_LABELS[s],
    variant: 'primary',
  }));
};

const RiderDashboard = () => {
  const [availableOrders, setAvailableOrders] = useState<any[]>([]);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const [shareGps, setShareGps] = useState(false);
  const [riderPoint, setRiderPoint] = useState<MapPoint | null>(null);
  const [gpsError, setGpsError] = useState('');
  const hasActiveOrders = activeOrders.length > 0;
  const fetchInFlight = useRef(false);
  const refetchQueued = useRef(false);

  useEffect(() => {
    if (!shareGps || !hasActiveOrders) { setRiderPoint(null); return; }
    if (!navigator.geolocation || !window.isSecureContext) {
      setGpsError('GPS requiere HTTPS o localhost.');
      return;
    }
    let stopped = false;
    let lastSend = 0;
    let sending = false;
    const watch = navigator.geolocation.watchPosition(async ({ coords }) => {
      if (stopped) return;
      setRiderPoint({ lat: coords.latitude, lng: coords.longitude });
      if (sending || Date.now() - lastSend < 15000) return;
      sending = true;
      lastSend = Date.now();
      try {
        await RiderPortalService.updateLocation({
          latitude: coords.latitude, longitude: coords.longitude,
          ...(Number.isFinite(coords.accuracy) && coords.accuracy <= 9999 ? { accuracy_meters: coords.accuracy } : {}),
          ...(coords.heading !== null && coords.heading >= 0 && coords.heading < 360 ? { heading: Math.min(359.99, coords.heading) } : {}),
        });
        if (!stopped) setGpsError('');
      } catch { if (!stopped) setGpsError('No se pudo enviar el GPS. Se reintentará.'); }
      finally { sending = false; }
    }, () => { if (!stopped) setGpsError('No se pudo obtener la ubicación. Revisa los permisos.'); }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 });
    return () => { stopped = true; navigator.geolocation.clearWatch(watch); };
  }, [shareGps, hasActiveOrders]);

  const rejectedStorageKey = 'rider_rejected_orders';

  const getRejectedOrderIds = (): string[] => {
    try {
      const parsed = JSON.parse(localStorage.getItem(rejectedStorageKey) || '[]');
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  };

  const markOrderRejected = (orderId: string) => {
    const current = getRejectedOrderIds();
    if (current.includes(orderId)) return;
    localStorage.setItem(rejectedStorageKey, JSON.stringify([...current, orderId]));
  };

  const riderUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('rider_user') || '{}');
    } catch {
      return {};
    }
  }, []);

  const load = async () => {
    if (fetchInFlight.current) {
      refetchQueued.current = true;
      return;
    }
    fetchInFlight.current = true;
    // `loading` stays true only until the first load completes — background
    // refetches (poll / socket events) must not blank the lists.
    try {
      const [available, active] = await Promise.all([
        RiderPortalService.getAvailableOrders(),
        RiderPortalService.getActiveOrders(),
      ]);
      const rejectedIds = new Set(getRejectedOrderIds());
      const filteredAvailable = Array.isArray(available)
        ? available.filter((o: any) => o?.id && !rejectedIds.has(o.id))
        : [];
      setAvailableOrders(filteredAvailable);
      setActiveOrders(Array.isArray(active) ? active : []);
      setLoadError('');
    } catch (err) {
      // Called from the poll and socket callbacks, so it must never reject.
      console.error('Failed to load rider orders', err);
      setLoadError('No se pudieron actualizar los pedidos. Reintentando…');
    } finally {
      setLoading(false);
      fetchInFlight.current = false;
      if (refetchQueued.current) {
        refetchQueued.current = false;
        load();
      }
    }
  };

  useEffect(() => {
    load();
    // Fallback poll: cheap and covers socket outages, kept alongside realtime updates.
    const interval = window.setInterval(load, 15000);

    socketService.connect();
    const unsubStatus = socketService.onOrderStatusChanged(() => load());
    const unsubReconnect = socketService.onReconnect(() => load());

    return () => {
      window.clearInterval(interval);
      unsubStatus();
      unsubReconnect();
    };
  }, []);

  const logout = () => {
    socketService.disconnect();
    localStorage.removeItem('rider_token');
    localStorage.removeItem('rider_user');
    window.location.href = '/rider/login';
  };

  const acceptOrder = async (orderId: string) => {
    setBusyOrderId(orderId);
    try {
      await RiderPortalService.acceptOrder(orderId);
      await load();
    } catch (err: any) {
      if (err?.response?.status === 409) {
        alert('Otro repartidor ya tomó este pedido.');
      } else {
        alert(err.response?.data?.message || 'No se pudo aceptar el pedido');
      }
      await load();
    } finally {
      setBusyOrderId(null);
    }
  };

  // Hides a POOL order locally only — this is NOT the backend reject
  // endpoint (that's for releasing an order the rider already accepted).
  const hidePoolOrder = (orderId: string) => {
    markOrderRejected(orderId);
    setAvailableOrders((prev) => prev.filter((o) => o.id !== orderId));
  };

  // Releases an order this rider already has (rider_assigned -> ready_for_pickup)
  // via the backend reject endpoint, after confirmation.
  const releaseOrder = async (orderId: string) => {
    if (!window.confirm('¿Soltar este pedido? Volverá a la bolsa de pedidos disponibles.')) return;
    setBusyOrderId(orderId);
    try {
      await RiderPortalService.rejectOrder(orderId);
      await load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'No se pudo soltar el pedido');
    } finally {
      setBusyOrderId(null);
    }
  };

  const updateStatus = async (orderId: string, status: OrderStatus, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setBusyOrderId(orderId);
    try {
      await RiderPortalService.updateOrderStatus(orderId, status);
      await load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'No se pudo actualizar el estado');
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 1.5rem', maxWidth: 1100, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: '2rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Navigation size={28} color="#ef4444" /> Panel de Repartidor
          </h1>
          <p className="page-subtitle">
            {riderUser?.first_name ? `Hola ${riderUser.first_name},` : 'Hola,'} encuentra pedidos cerca a ti y actualiza su estado fácilmente.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.8rem' }}>
          <button onClick={load} style={headerButtonStyle}>
            <RefreshCw size={18} /> Actualizar
          </button>
          <button onClick={logout} style={{ ...headerButtonStyle, color: 'var(--danger)' }}>
            <LogOut size={18} /> Salir
          </button>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="glass-card" style={{ padding: '0.8rem 1rem', marginBottom: '1.5rem', color: 'var(--danger)' }}>
          {loadError}
        </div>
      )}

      <div className="glass-card" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <label><input type="checkbox" checked={shareGps} onChange={e => setShareGps(e.target.checked)} /> Compartir mi GPS durante entregas activas</label>
        <p className="cell-muted">{gpsError || (shareGps && hasActiveOrders ? 'Ubicación compartida mientras el portal está abierto.' : 'No se comparte ubicación sin un viaje activo y tu autorización.')}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '2rem', alignItems: 'start' }}>
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '2px solid var(--border-color)' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Package size={22} color="#f59e0b" style={{ minWidth: 22 }} /> Disponibles
            </h2>
            <span className="role-badge">{availableOrders.length}</span>
          </div>
          {loading ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Buscando pedidos...</div>
          ) : availableOrders.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem', border: '2px dashed var(--border-color)', borderRadius: '12px' }}>No hay pedidos disponibles ahora.</div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {availableOrders.map((o) => {
                const status = o.status as OrderStatus;
                return (
                <div key={o.id} style={{ padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                        {o.stores?.name || 'Tienda'}
                      </div>
                      <div className="cell-muted" style={{ marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <MapPin size={14} /> Tienda: {o.store_branches?.name || '-'}
                      </div>
                      <div className="cell-muted" style={{ marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Map size={14} /> Cliente: {formatAddress(o)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, fontSize: '1.3rem' }}>S/ {Number(o.total_amount || 0).toFixed(2)}</div>
                      <div style={{ marginTop: '0.4rem' }}>
                        <span className={`status-badge ${ORDER_STATUS_BADGE_CLASS[status] || ''}`}>
                          {ORDER_STATUS_LABELS[status] || o.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                    <button
                      disabled={busyOrderId === o.id}
                      onClick={() => acceptOrder(o.id)}
                      style={{ ...primaryButtonStyle, opacity: busyOrderId === o.id ? 0.7 : 1, cursor: busyOrderId === o.id ? 'not-allowed' : 'pointer' }}
                    >
                      {busyOrderId === o.id ? 'Procesando...' : <><Check size={18} /> Aceptar Viaje</>}
                    </button>
                    <button
                      disabled={busyOrderId === o.id}
                      onClick={() => hidePoolOrder(o.id)}
                      style={{ ...secondaryButtonStyle, flex: 'none', padding: '0.8rem', cursor: busyOrderId === o.id ? 'not-allowed' : 'pointer' }}
                      title="Ocultar"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              );})}
            </div>
          )}
        </div>

        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '2px solid var(--border-color)' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={22} color="#3b82f6" style={{ minWidth: 22 }} /> Mis Viajes Activos
            </h2>
            <span className="role-badge admin">{activeOrders.length}</span>
          </div>
          {loading ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Cargando...</div>
          ) : activeOrders.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem', border: '2px dashed var(--border-color)', borderRadius: '12px' }}>No tienes viajes en curso.</div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {activeOrders.map((o) => {
                const status = o.status as OrderStatus;
                const actions = activeOrderActions(status);
                const destination = readMapPoint(status === 'rider_assigned' ? o.store_branches?.addresses : o.addresses);
                return (
                  <div key={o.id} style={{ padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                          {o.stores?.name || 'Tienda'}
                        </div>
                        <div className="cell-muted" style={{ marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Map size={14} /> Destino: {formatAddress(o)}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, fontSize: '1.3rem' }}>S/ {Number(o.total_amount || 0).toFixed(2)}</div>
                        <div style={{ marginTop: '0.4rem' }}>
                          <span className={`status-badge ${ORDER_STATUS_BADGE_CLASS[status] || ''}`}>
                            {ORDER_STATUS_LABELS[status] || o.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    {destination && <Suspense fallback={<p>Cargando mapa...</p>}><RiderDeliveryMap destination={destination} rider={riderPoint} /></Suspense>}
                    {actions.length > 0 ? (
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                        {actions.map((action) => (
                          <button
                            key={action.status}
                            disabled={busyOrderId === o.id}
                            onClick={() =>
                              action.status === 'ready_for_pickup'
                                ? releaseOrder(o.id)
                                : updateStatus(o.id, action.status, action.confirm)
                            }
                            style={{
                              ...(action.variant === 'primary' ? primaryButtonStyle : secondaryButtonStyle),
                              opacity: busyOrderId === o.id ? 0.7 : 1,
                              cursor: busyOrderId === o.id ? 'not-allowed' : 'pointer',
                            }}
                          >
                            {busyOrderId === o.id ? 'Procesando...' : <>{action.variant === 'primary' && <CheckCircle size={18} />} {action.label}</>}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="status-badge status-waiting" style={{ display: 'block', textAlign: 'center', marginTop: '1rem' }}>
                        Esperando que la tienda prepare el pedido
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RiderDashboard;
