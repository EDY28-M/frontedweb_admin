import { useCallback, useEffect, useRef, useState } from 'react';
import { OrdersService, RidersService } from '../services/api';
import { socketService } from '../services/socketService';
import { Search, Truck, Bike } from 'lucide-react';
import { matchesOrder } from '../utils/orderSearch';
import type { WebOrder, RiderOption } from '../types/orders';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_ACTION_LABELS,
  ORDER_STATUS_BADGE_CLASS,
  allowedNextStatuses,
  isTerminal,
  type OrderStatus,
} from '../constants/orderStatus';

const STATUSES_REQUIRING_REASON: OrderStatus[] = ['cancelled'];

interface ApiErrorLike {
  response?: {
    status?: number;
    data?: { message?: string };
  };
}

const getApiErrorStatus = (e: unknown): number | undefined => (e as ApiErrorLike)?.response?.status;
const getApiErrorMessage = (e: unknown): string | undefined => (e as ApiErrorLike)?.response?.data?.message;

const Orders = () => {
  const [orders, setOrders] = useState<WebOrder[]>([]);
  const [riders, setRiders] = useState<RiderOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const busy = useRef(false);
  const [confirmingPayment, setConfirmingPayment] = useState<string | null>(null);
  const fetchInFlight = useRef(false);
  const refetchQueued = useRef(false);

  const fetchOrders = useCallback(async function refreshOrders() {
    if (fetchInFlight.current) {
      refetchQueued.current = true;
      return;
    }
    fetchInFlight.current = true;
    try {
      const data = await OrdersService.getAll();
      setOrders(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      console.error('Failed to fetch orders', err);
      setError('No se pudieron cargar los pedidos.');
    } finally {
      setLoading(false);
      fetchInFlight.current = false;
      if (refetchQueued.current) {
        refetchQueued.current = false;
        void refreshOrders();
      }
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    RidersService.getAll().then((r) => setRiders(Array.isArray(r) ? r : [])).catch(() => {});

    socketService.connect();
    const unsubStatus = socketService.onOrderStatusChanged(() => fetchOrders());
    const unsubReconnect = socketService.onReconnect(() => fetchOrders());
    return () => {
      unsubStatus();
      unsubReconnect();
    };
  }, [fetchOrders]);

  const handleAssignRider = async (orderId: string, riderUserId: string) => {
    if (busy.current) return;
    busy.current = true;
    setBusyOrder(orderId);
    setActionError('');
    try {
      await OrdersService.assignRider(orderId, riderUserId);
      setError('');
      await fetchOrders();
    } catch (e: unknown) {
      handleActionError(e, 'No se pudo asignar el repartidor.');
    } finally {
      busy.current = false;
      setBusyOrder(null);
    }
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
      await OrdersService.updateStatus(orderId, status, notes);
      setError('');
      await fetchOrders();
    } catch (e: unknown) {
      handleActionError(e, 'No se pudo actualizar el estado.');
    } finally {
      busy.current = false;
      setBusyOrder(null);
    }
  };

  const handleConfirmCash = async (orderId: string, paymentId: string, amount: number) => {
    if (busy.current || !window.confirm(`¿Confirmas que recibiste S/ ${amount.toFixed(2)} en efectivo?`)) return;
    busy.current = true;
    setBusyOrder(orderId);
    setActionError('');
    setConfirmingPayment(paymentId);
    try {
      await OrdersService.confirmCash(orderId, paymentId, amount);
      setError('');
      await fetchOrders();
    } catch (e: unknown) {
      handleActionError(e, 'No se pudo confirmar el cobro.');
    } finally {
      busy.current = false;
      setBusyOrder(null);
      setConfirmingPayment(null);
    }
  };

  const handleActionError = (e: unknown, fallback: string) => {
    const status = getApiErrorStatus(e);
    if (status === 409) {
      setActionError('Este pedido ya fue actualizado. Revisa el estado antes de intentar otra vez.');
    } else if (status === 400) {
      setActionError(getApiErrorMessage(e) || fallback);
    } else if (status === 403) {
      setActionError('No tienes permiso para realizar esta acción.');
    } else {
      setActionError(fallback);
    }
    fetchOrders();
  };

  const visibleOrders = orders.filter(order => (
    (filter === 'all' || (filter === 'active' ? !isTerminal(order.status) : filter === 'history' ? isTerminal(order.status) : order.status === 'delivered' && order.payment_status === 'pending'))
    && matchesOrder(query, order.order_code, order.id, order.customer_name_snapshot, order.stores?.name, ORDER_STATUS_LABELS[order.status as OrderStatus])
  ));

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Pedidos en Vivo</h1>
          <p className="page-subtitle">Gestiona pedidos, entregas y cobros.</p>
        </div>
        <div className="search-container" style={{ width: '250px' }}>
          <Search size={18} className="search-icon" />
          <input type="search" aria-label="Buscar pedidos" placeholder="Pedido, cliente o tienda" className="search-input" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
      </div>

      <div className="order-toolbar">
        <label>Mostrar <select className="form-input" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Todos</option><option value="active">En curso</option><option value="history">Historial</option><option value="cash">Cobros pendientes</option></select></label>
        <span role="status">{visibleOrders.length} de {orders.length} pedidos</span>
        <button className="form-input" onClick={fetchOrders}>Actualizar</button>
      </div>
      {(error || actionError) && (
        <div role="alert" className="error-message" style={{ marginBottom: '1rem' }}>
          {actionError || error} <button className="form-input" onClick={() => {setActionError(''); fetchOrders();}}>Actualizar lista</button>
        </div>
      )}

      <div className="glass-card table-container">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando pedidos...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nº Pedido</th>
                <th>Cliente</th>
                <th>Tienda</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Repartidor</th>
                <th>Fecha</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map(order => {
                const rider = order.users_orders_rider_user_idTousers;
                const riderName = rider ? `${rider.first_name || ''} ${rider.last_name || ''}`.trim() : null;
                const status = order.status as OrderStatus;
                const nextStatuses = allowedNextStatuses(status, 'admin');
                const cash = (order.payments ?? []).find(p => p.status === 'pending' && p.payment_methods?.code === 'cash');
                return (
                <tr key={order.id}>
                  <td className="cell-id">{order.order_code || order.id.substring(0,8)}</td>
                  <td className="cell-main">
                    {order.customer_name_snapshot || order.users_orders_customer_user_idTousers?.email || '—'}
                  </td>
                  <td>{order.stores?.name || '—'}</td>
                  <td style={{fontWeight: 700}}>S/ {Number(order.total_amount || 0).toFixed(2)}<div className="cell-muted">{order.payment_status === 'paid' ? 'Pagado' : order.payment_status === 'pending' ? 'Pago pendiente' : order.payment_status}</div></td>
                  <td>
                    <span className={`status-badge ${ORDER_STATUS_BADGE_CLASS[status] || ''}`}>
                       {status === 'on_the_way' && <Truck size={14} style={{marginRight: '4px'}} />}
                       {ORDER_STATUS_LABELS[status] || order.status}
                    </span>
                  </td>
                  <td>
                    {riderName ? (
                      <span className="role-badge"><Bike size={12} style={{marginRight: '4px'}} />{riderName}</span>
                    ) : status === 'ready_for_pickup' ? (
                      <select
                        className="form-input"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                        onChange={(e) => { const v = e.target.value; if (v) handleAssignRider(order.id, v); }}
                        value=""
                        disabled={busyOrder !== null}
                        aria-label={`Asignar repartidor al pedido ${order.order_code}`}
                      >
                        <option value="">Asignar...</option>
                        {riders.filter(r => r.status === 'active').map((r) => (
                          <option key={r.id} value={r.user_id}>{r.users?.first_name} {r.users?.last_name}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="cell-muted">—</span>
                    )}
                  </td>
                  <td className="cell-muted">{new Date(order.created_at).toLocaleString()}</td>
                  <td>
                    {status === 'delivered' && cash && order.payment_status === 'pending' && (
                      <button className="form-input" disabled={busyOrder !== null} onClick={() => handleConfirmCash(order.id, cash.id, Number(cash.amount))}>{confirmingPayment === cash.id ? 'Confirmando...' : 'Confirmar efectivo'}</button>
                    )}
                    {nextStatuses.length > 0 && !isTerminal(status) && (
                      <select
                        className="form-input"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                        value=""
                        disabled={busyOrder !== null}
                        aria-label={`Cambiar estado del pedido ${order.order_code}`}
                        onChange={(e) => { const v = e.target.value; if (v) handleStatusChange(order.id, v as OrderStatus); }}
                      >
                        <option value="">Cambiar estado...</option>
                        {nextStatuses.map((s) => (
                          <option key={s} value={s}>{ORDER_STATUS_ACTION_LABELS[s] || ORDER_STATUS_LABELS[s]}</option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              );})}
              {visibleOrders.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)'}}>
                    {error ? 'No se pudo consultar la lista.' : orders.length ? 'No hay pedidos que coincidan con los filtros.' : 'No hay pedidos registrados.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
export default Orders;
