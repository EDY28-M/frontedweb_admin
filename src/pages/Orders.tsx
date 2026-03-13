import { useState, useEffect } from 'react';
import { OrdersService } from '../services/api';
import { Search, Truck } from 'lucide-react';

const Orders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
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

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'delivered': return 'active';
      case 'cancelled': return 'deleted';
      case 'in_transit': return 'pending';
      case 'pending': return 'pending';
      default: return 'pending';
    }
  }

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
                <th>Total</th>
                <th>Estado</th>
                <th>Etapa de Entrega</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.id}>
                  <td className="cell-id">#{order.id.substring(0,8)}</td>
                  <td className="cell-main">
                    {order.users_orders_customer_user_idTousers ? 
                      order.users_orders_customer_user_idTousers.email : 'Invitado Desconocido'}
                  </td>
                  <td style={{fontWeight: 700}}>S/ {order.total_amount_cents / 100}</td>
                  <td>
                    <span className={`status-badge ${getStatusColor(order.status)}`}>
                       {order.status === 'in_transit' && <Truck size={14} style={{marginRight: '4px'}} />}
                       {order.status === 'in_transit' ? 'en tránsito' : order.status === 'pending' ? 'pendiente' : order.status === 'delivered' ? 'entregado' : order.status === 'cancelled' ? 'cancelado' : order.status}
                    </span>
                  </td>
                  <td>
                    <span className="role-badge">{order.delivery_status === 'waiting' ? 'esperando' : order.delivery_status || 'esperando'}</span>
                  </td>
                  <td className="cell-muted">{new Date(order.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)'}}>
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
