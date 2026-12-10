import { useCallback, useEffect, useRef, useState, Fragment } from 'react';
import { MerchantService } from '../../services/api';
import { socketService } from '../../services/socketService';
import { ShoppingCart, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { matchesOrder } from '../../utils/orderSearch';
import type { WebOrder } from '../../types/orders';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_ACTION_LABELS,
  ORDER_STATUS_BADGE_CLASS,
  allowedNextStatuses,
  isTerminal,
  type OrderStatus,
} from '../../constants/orderStatus';

const STATUSES_REQUIRING_REASON: OrderStatus[] = ['rejected_by_store', 'cancelled'];

interface ApiErrorLike {
  response?: {
    status?: number;
    data?: { message?: string };
  };
}

const getApiErrorStatus = (e: unknown): number | undefined => (e as ApiErrorLike)?.response?.status;
const getApiErrorMessage = (e: unknown): string | undefined => (e as ApiErrorLike)?.response?.data?.message;

const MerchantOrders = () => {
  const [orders, setOrders] = useState<WebOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('active');
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const busy = useRef(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const fetchInFlight = useRef(false);
  const refetchQueued = useRef(false);

  const fetchOrders = useCallback(function refreshOrders() {
    if (fetchInFlight.current) {
      refetchQueued.current = true;
      return;
    }
    fetchInFlight.current = true;
    return MerchantService.getOrders()
      .then((d) => {
        setOrders(Array.isArray(d) ? d : []);
        setError('');
      })
      .catch((err) => {
        console.error(err);
        setError('No se pudieron cargar los pedidos.');
      })
      .finally(() => {
        setLoading(false);
        fetchInFlight.current = false;
        if (refetchQueued.current) {
          refetchQueued.current = false;
          void refreshOrders();
        }
      });
  }, []);

  useEffect(() => {
    fetchOrders();

    socketService.connect();
    const unsubStatus = socketService.onOrderStatusChanged(() => fetchOrders());
    const unsubReconnect = socketService.onReconnect(() => fetchOrders());
    return () => {
      unsubStatus();
      unsubReconnect();
    };
  }, [fetchOrders]);

  const handleActionError = (e: unknown, fallback: string) => {
    const status = getApiErrorStatus(e);
    if (status === 409) {
      setActionError('Este pedido ya fue actualizado. Revisa su estado.');
    } else if (status === 400) {
      setActionError(getApiErrorMessage(e) || fallback);
    } else if (status === 403) {
      setActionError('No tienes permiso para realizar esta acción.');
    } else {
      setActionError(fallback);
    }
    fetchOrders();
  };

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    if (busy.current) return;
    let notes: string | undefined;
    if (STATUSES_REQUIRING_REASON.includes(status)) {
      const reason = window.prompt('Motivo (se guardará como nota del pedido):');
      if (reason === null) return; // user cancelled
      notes = reason.trim() || undefined;
    }
    busy.current = true;
    setBusyOrder(orderId);
    setActionError('');
    try {
      await MerchantService.updateOrderStatus(orderId, status, notes);
      setError('');
      await fetchOrders();
    } catch (e: unknown) {
      handleActionError(e, 'No se pudo actualizar el estado.');
    } finally {
      busy.current = false;
      setBusyOrder(null);
    }
  };

  if (loading) {
    return <div className="animate-fade-in" style={{ padding: '2rem' }}>Cargando pedidos...</div>;
  }

  const visibleOrders = orders.filter(o => (filter === 'all' || (filter === 'active' ? !isTerminal(o.status) : isTerminal(o.status))) && matchesOrder(query, o.id, o.order_code, o.customer_name_snapshot, o.stores?.name, ORDER_STATUS_LABELS[o.status as OrderStatus]));
  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Pedidos</h1>
          <p className="page-subtitle">Quién pide, qué productos y estado de cada pedido</p>
        </div>
        <div className="search-container" style={{ width: '250px' }}>
          <Search size={18} className="search-icon" />
          <input type="search" aria-label="Buscar pedido" placeholder="Pedido o cliente" className="search-input" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
      </div>

      <div className="order-toolbar">
        <label>Mostrar <select className="form-input" value={filter} onChange={e => setFilter(e.target.value)}><option value="active">En curso</option><option value="all">Todos</option><option value="history">Historial</option></select></label>
        <span role="status">{visibleOrders.length} de {orders.length} pedidos</span>
        <button className="form-input" onClick={fetchOrders}>Actualizar</button>
      </div>
      {(error || actionError) && (
        <div role="alert" className="error-message" style={{ marginBottom: '1rem' }}>
          {actionError || error} <button className="form-input" onClick={() => {setActionError(''); fetchOrders();}}>Actualizar lista</button>
        </div>
      )}

      <div className="glass-card table-container">
        {visibleOrders.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <ShoppingCart size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
            <p>{error ? 'No se pudo consultar la lista.' : orders.length ? 'No hay pedidos que coincidan con los filtros.' : 'No hay pedidos registrados.'}</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}></th>
                <th>Código</th>
                <th>Cliente</th>
                <th>Teléfono</th>
                <th>Tienda</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Fecha</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((o) => {
                const isExpanded = expandedId === o.id;
                const customer = o.users_orders_customer_user_idTousers;
                const rider = o.users_orders_rider_user_idTousers;
                const status = o.status as OrderStatus;
                const nextStatuses = allowedNextStatuses(status, 'merchant');
                return (
                  <Fragment key={o.id}>
                    <tr onClick={() => setExpandedId(isExpanded ? null : o.id)} style={{ cursor: 'pointer' }}>
                      <td><button aria-label={`Detalles de pedido ${o.order_code}`} aria-expanded={isExpanded} onClick={e => {e.stopPropagation(); setExpandedId(isExpanded ? null : o.id);}}>{isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</button></td>
                      <td className="cell-id">{o.order_code}</td>
                      <td className="cell-main">{o.customer_name_snapshot || `${customer?.first_name || ''} ${customer?.last_name || ''}`.trim() || '—'}</td>
                      <td>{o.customer_phone_snapshot || customer?.phone_e164 || '—'}</td>
                      <td>{o.stores?.name}</td>
                      <td>S/ {Number(o.total_amount || 0).toFixed(2)}</td>
                      <td><span className={`status-badge ${ORDER_STATUS_BADGE_CLASS[status] || ''}`}>{ORDER_STATUS_LABELS[status] || o.status}</span></td>
                      <td className="cell-muted">{new Date(o.created_at).toLocaleString()}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        {nextStatuses.length > 0 && !isTerminal(status) ? (
                          <select
                            className="form-input"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                            value=""
                            onChange={(e) => { const v = e.target.value; if (v) handleStatusChange(o.id, v as OrderStatus); }}
                            disabled={busyOrder !== null}
                            aria-label={`Cambiar estado del pedido ${o.order_code}`}
                          >
                            <option value="">Cambiar estado...</option>
                            {nextStatuses.map((s) => (
                              <option key={s} value={s}>{ORDER_STATUS_ACTION_LABELS[s] || ORDER_STATUS_LABELS[s]}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="cell-muted">Sin acciones</span>
                        )}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${o.id}-detail`}>
                        <td colSpan={9} style={{ padding: '1rem 1.5rem', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border-color)' }}>
                          <div style={{ display: 'grid', gap: '1rem' }}>
                            <div>
                              <strong>Productos:</strong>
                              <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
                                {(o.order_items || []).map(item => (
                                  <li key={item.id}>
                                    {item.item_name_snapshot || item.catalog_items?.name || 'Producto'} × {item.qty} — S/ {Number(item.line_total_amount ?? Number(item.base_unit_price_amount || 0) * Number(item.qty || 1)).toFixed(2)}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            {rider && (
                              <div>
                                <strong>Repartidor asignado:</strong> {rider.first_name} {rider.last_name}
                              </div>
                            )}
                            {o.notes && (
                              <div><strong>Notas:</strong> {o.notes}</div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default MerchantOrders;
