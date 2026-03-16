import { useState, useEffect } from 'react';
import { OrdersService, RidersService } from '../services/api';
import { Search, Truck, Bike } from 'lucide-react';

const Orders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [riders, setRiders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
    RidersService.getAll().then((r) => setRiders(Array.isArray(r) ? r : [])).catch(() => {});
  }, []);

  const fetchOrders = async () => {
    try {
      const data = await OrdersService.getAll();
      setOrders(data);
    } catch (error) {
      console.error("Failed to fetch orders", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignRider = async (orderId: string, riderUserId: string) => {
    try {
      await OrdersService.update(orderId, { rider_user_id: riderUserId });
      fetchOrders();
    } catch (e) {
      console.error(e);
    }
  };

  const handleStatusChange = async (orderId: string, status: string) => {
    try {
      await OrdersService.update(orderId, { status });
      fetchOrders();
    } catch (e) {
      console.error(e);
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'delivered': return 'active';
      case 'cancelled': return 'deleted';
      case 'on_the_way': case 'picked_up': return 'pending';
      case 'preparing': case 'ready_for_pickup': return 'pending';
      default: return 'pending';
    }
  };

  const statusLabels: Record<string, string> = {
    created: 'Creado', pending_store_acceptance: 'Pendiente', accepted_by_store: 'Aceptado',
    preparing: 'En preparación', ready_for_pickup: 'Listo', rider_assigned: 'Repartidor asignado',
    picked_up: 'Recogido', on_the_way: 'En camino', delivered: 'Entregado', cancelled: 'Cancelado',
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Pedidos en Vivo</h1>
          <p className="page-subtitle">Rastrea entregas y carritos de compras activos.</p>
        </div>
        <div className="search-container" style={{ width: '250px' }}>
          <Search size={18} className="search-icon" />
          <input type="text" placeholder="Buscar ID de pedido..." className="search-input" />
        </div>
      </div>
      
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
              {orders.map(order => {
                const rider = order.users_orders_rider_user_idTousers;
                const riderName = rider ? `${rider.first_name || ''} ${rider.last_name || ''}`.trim() : null;
                return (
                <tr key={order.id}>
                  <td className="cell-id">{order.order_code || order.id.substring(0,8)}</td>
                  <td className="cell-main">
                    {order.customer_name_snapshot || order.users_orders_customer_user_idTousers?.email || '—'}
                  </td>
                  <td>{order.stores?.name || '—'}</td>
                  <td style={{fontWeight: 700}}>S/ {Number(order.total_amount || 0).toFixed(2)}</td>
                  <td>
                    <span className={`status-badge ${getStatusColor(order.status)}`}>
                       {order.status === 'on_the_way' && <Truck size={14} style={{marginRight: '4px'}} />}
                       {statusLabels[order.status] || order.status}
                    </span>
                  </td>
                  <td>
                    {riderName ? (
                      <span className="role-badge"><Bike size={12} style={{marginRight: '4px'}} />{riderName}</span>
                    ) : (
                      <select
                        className="form-input"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                        onChange={(e) => { const v = e.target.value; if (v) handleAssignRider(order.id, v); }}
                        value=""
                      >
                        <option value="">Asignar...</option>
                        {riders.filter(r => r.status === 'active').map((r) => (
                          <option key={r.id} value={r.user_id}>{r.users?.first_name} {r.users?.last_name}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="cell-muted">{new Date(order.created_at).toLocaleString()}</td>
                  <td>
                    {!['delivered', 'cancelled'].includes(order.status) && (
                      <select
                        className="form-input"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      >
                        <option value="preparing">En preparación</option>
                        <option value="ready_for_pickup">Listo para recoger</option>
                        <option value="rider_assigned">Repartidor asignado</option>
                        <option value="picked_up">Recogido</option>
                        <option value="on_the_way">En camino</option>
                        <option value="delivered">Entregado</option>
                        <option value="cancelled">Cancelado</option>
                      </select>
                    )}
                  </td>
                </tr>
              );})}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)'}}>
                    No hay pedidos activos en el sistema.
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
