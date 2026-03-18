import { useEffect, useMemo, useState } from 'react';
import { RiderPortalService } from '../../services/api';
import { Package, MapPin, Map, RefreshCw, LogOut, CheckCircle, Check, Truck, Navigation, X } from 'lucide-react';

type RiderTransitionStatus = 'picked_up' | 'on_the_way' | 'delivered';

const statusLabel: Record<string, string> = {
  created: 'Nuevo',
  pending_store_acceptance: 'Pendiente en tienda',
  accepted_by_store: 'Aceptado por tienda',
  preparing: 'Preparando',
  ready_for_pickup: 'Listo para recojo',
  rider_assigned: 'Asignado',
  picked_up: 'Recogido',
  on_the_way: 'En camino',
  delivered: 'Finalizado',
};

const statusColor: Record<string, string> = {
  created: '#3b82f6',
  pending_store_acceptance: '#f59e0b',
  accepted_by_store: '#f59e0b',
  preparing: '#f59e0b',
  ready_for_pickup: '#10b981',
  rider_assigned: '#8b5cf6',
  picked_up: '#6366f1',
  on_the_way: '#3b82f6',
  delivered: '#10b981',
};

const formatAddress = (order: any) => {
  const a = order?.addresses;
  if (!a) return 'Sin dirección';
  return [a.address_line1, a.district, a.city].filter(Boolean).join(', ');
};

const RiderDashboard = () => {
  const [availableOrders, setAvailableOrders] = useState<any[]>([]);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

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
    setLoading(true);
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = window.setInterval(load, 15000);
    return () => window.clearInterval(interval);
  }, []);

  const logout = () => {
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
      alert(err.response?.data?.message || 'No se pudo aceptar el pedido');
    } finally {
      setBusyOrderId(null);
    }
  };

  const rejectOrder = async (orderId: string) => {
    setBusyOrderId(orderId);
    try {
      await RiderPortalService.rejectOrder(orderId);
      markOrderRejected(orderId);
      await load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'No se pudo rechazar el pedido');
    } finally {
      setBusyOrderId(null);
    }
  };

  const updateStatus = async (orderId: string, status: RiderTransitionStatus) => {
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

  const nextActionFor = (status: string) => {
    if (status === 'ready_for_pickup') return { status: 'on_the_way' as const, label: 'Pedido recogido' };
    if (status === 'on_the_way') return { status: 'delivered' as const, label: 'Marcar entregado' };
    return null;
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 1.5rem', maxWidth: 1100, margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <div className="page-header" style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#1e293b' }}>
            <Navigation size={28} color="#ef4444" /> Panel de Repartidor
          </h1>
          <p className="page-subtitle" style={{ color: '#64748b', marginTop: '0.5rem' }}>
            {riderUser?.first_name ? `Hola ${riderUser.first_name},` : 'Hola,'} encuentra pedidos cerca a ti y actualiza su estado fácilmente.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.8rem' }}>
          <button className="action-btn" onClick={load} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: 'white', cursor: 'pointer' }}>
            <RefreshCw size={18} /> Actualizar
          </button>
          <button className="action-btn" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: 'white', color: '#ef4444', cursor: 'pointer' }}>
            <LogOut size={18} /> Salir
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'start' }}>
        <div className="glass-card" style={{ padding: '1.5rem', background: '#fff', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '2px solid #f1f5f9' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Package size={22} color="#f59e0b" style={{ minWidth: 22 }} /> Disponibles
            </h2>
            <span style={{ background: '#fef3c7', color: '#d97706', padding: '0.2rem 0.8rem', borderRadius: '99px', fontSize: '0.9rem', fontWeight: 600 }}>
              {availableOrders.length}
            </span>
          </div>
          {loading ? (
            <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>Buscando pedidos...</div>
          ) : availableOrders.length === 0 ? (
            <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem', border: '2px dashed #e2e8f0', borderRadius: '12px' }}>No hay pedidos disponibles ahora.</div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {availableOrders.map((o) => (
                <div key={o.id} style={{ padding: '1.2rem', borderRadius: '12px', border: '1px solid #e2e8f0', background: '#f8fafc', transition: 'all 0.2s ease' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#334155', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {o.stores?.name || 'Tienda'}
                      </div>
                      <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <MapPin size={14} /> Tienda: {o.store_branches?.name || '-'}
                      </div>
                      <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Map size={14} /> Cliente: {formatAddress(o)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, fontSize: '1.3rem', color: '#0f172a' }}>S/ {Number(o.total_amount || 0).toFixed(2)}</div>
                      <div style={{ marginTop: '0.4rem' }}>
                        <span style={{ fontSize: '0.8rem', padding: '0.2rem 0.6rem', borderRadius: '4px', background: `${statusColor[o.status] || '#cbd5e1'}20`, color: statusColor[o.status] || '#475569', fontWeight: 600 }}>
                          {statusLabel[o.status] || o.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                    <button
                      disabled={busyOrderId === o.id}
                      onClick={() => acceptOrder(o.id)}
                      style={{ flex: 1, padding: '0.8rem', borderRadius: '8px', border: 'none', background: '#ec4899', color: 'white', fontWeight: 600, cursor: busyOrderId === o.id ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.4rem', opacity: busyOrderId === o.id ? 0.7 : 1 }}
                    >
                      {busyOrderId === o.id ? 'Procesando...' : <><Check size={18} /> Aceptar Viaje</>}
                    </button>
                    <button
                      disabled={busyOrderId === o.id}
                      onClick={() => rejectOrder(o.id)}
                      style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', cursor: busyOrderId === o.id ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                      title="Rechazar"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card" style={{ padding: '1.5rem', background: '#fff', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '2px solid #f1f5f9' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={22} color="#3b82f6" style={{ minWidth: 22 }} /> Mis Viajes Activos
            </h2>
            <span style={{ background: '#dbeafe', color: '#2563eb', padding: '0.2rem 0.8rem', borderRadius: '99px', fontSize: '0.9rem', fontWeight: 600 }}>
              {activeOrders.length}
            </span>
          </div>
          {loading ? (
            <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>Cargando...</div>
          ) : activeOrders.length === 0 ? (
            <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem', border: '2px dashed #e2e8f0', borderRadius: '12px' }}>No tienes viajes en curso.</div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {activeOrders.map((o) => {
                const action = nextActionFor(o.status);
                return (
                  <div key={o.id} style={{ padding: '1.2rem', borderRadius: '12px', border: `2px solid ${statusColor[o.status] || '#e2e8f0'}`, background: '#f8fafc' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
                      <div>
                        <div style={{ fontWeight: 700, color: '#334155', fontSize: '1.1rem' }}>
                          {o.stores?.name || 'Tienda'}
                        </div>
                        <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Map size={14} /> Destino: {formatAddress(o)}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, fontSize: '1.3rem', color: '#0f172a' }}>S/ {Number(o.total_amount || 0).toFixed(2)}</div>
                        <div style={{ marginTop: '0.4rem' }}>
                          <span style={{ fontSize: '0.8rem', padding: '0.2rem 0.6rem', borderRadius: '4px', background: `${statusColor[o.status] || '#cbd5e1'}20`, color: statusColor[o.status] || '#475569', fontWeight: 600 }}>
                            {statusLabel[o.status] || o.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    {action ? (
                      <button
                        disabled={busyOrderId === o.id}
                        onClick={() => updateStatus(o.id, action.status)}
                        style={{ width: '100%', marginTop: '1rem', padding: '0.9rem', borderRadius: '8px', border: 'none', background: statusColor[action.status] || '#3b82f6', color: 'white', fontWeight: 600, cursor: busyOrderId === o.id ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.4rem', opacity: busyOrderId === o.id ? 0.7 : 1, transition: 'all 0.2s ease' }}
                      >
                        {busyOrderId === o.id ? 'Procesando...' : <><CheckCircle size={18} /> {action.label}</>}
                      </button>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '0.8rem', marginTop: '1rem', background: '#fef3c7', borderRadius: '8px', color: '#d97706', fontSize: '0.9rem', fontWeight: 500 }}>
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
