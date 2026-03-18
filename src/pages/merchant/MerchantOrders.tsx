import { useState, useEffect, Fragment } from 'react';
import { MerchantService } from '../../services/api';
import { ShoppingCart, ChevronDown, ChevronUp, Search } from 'lucide-react';

const MerchantOrders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchOrders = () => {
    MerchantService.getOrders()
      .then((d) => setOrders(Array.isArray(d) ? d : []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId: string, status: string) => {
    try {
      await MerchantService.updateOrderStatus(orderId, status);
      fetchOrders();
    } catch (e) {
      console.error(e);
    }
  };

  const statusLabels: Record<string, string> = {
    pending: 'Pendiente',
    confirmed: 'Confirmado',
    preparing: 'En preparación',
    ready_for_pickup: 'Listo para recoger',
    picked_up: 'En camino',
    delivered: 'Entregado',
    cancelled: 'Cancelado',
  };

  if (loading) {
    return <div className="animate-fade-in" style={{ padding: '2rem' }}>Cargando pedidos...</div>;
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Pedidos</h1>
          <p className="page-subtitle">Quién pide, qué productos y estado de cada pedido</p>
        </div>
        <div className="search-container" style={{ width: '250px' }}>
          <Search size={18} className="search-icon" />
          <input type="text" placeholder="Buscar pedido..." className="search-input" />
        </div>
      </div>

      <div className="glass-card table-container">
        {orders.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <ShoppingCart size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
            <p>No hay pedidos registrados</p>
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
              {orders.map((o) => {
                const isExpanded = expandedId === o.id;
                const customer = o.users_orders_customer_user_idTousers;
                const rider = o.users_orders_rider_user_idTousers;
                return (
                  <Fragment key={o.id}>
                    <tr onClick={() => setExpandedId(isExpanded ? null : o.id)} style={{ cursor: 'pointer' }}>
                      <td>{isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</td>
                      <td className="cell-id">{o.order_code}</td>
                      <td className="cell-main">{o.customer_name_snapshot || `${customer?.first_name || ''} ${customer?.last_name || ''}`.trim() || '—'}</td>
                      <td>{o.customer_phone_snapshot || customer?.phone_e164 || '—'}</td>
                      <td>{o.stores?.name}</td>
                      <td>S/ {Number(o.total_amount || 0).toFixed(2)}</td>
                      <td><span className={`status-badge ${o.status}`}>{statusLabels[o.status] || o.status}</span></td>
                      <td className="cell-muted">{new Date(o.created_at).toLocaleString()}</td>
                      <td>
                        {!['delivered', 'cancelled'].includes(o.status) && (
                          <select
                            className="form-input"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                            value={['preparing', 'ready_for_pickup', 'cancelled'].includes(o.status) ? o.status : 'default'}
                            onChange={(e) => {
                              if (e.target.value && e.target.value !== 'default') handleStatusChange(o.id, e.target.value);
                            }}
                          >
                            {!['preparing', 'ready_for_pickup', 'cancelled'].includes(o.status) && (
                              <option value="default" disabled>{statusLabels[o.status] || 'Recibido'}</option>
                            )}
                            <option value="preparing">En preparación</option>
                            <option value="ready_for_pickup">Listo para recoger</option>
                            <option value="cancelled">Cancelar</option>
                          </select>
                        )}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${o.id}-detail`}>
                        <td colSpan={9} style={{ padding: '1rem 1.5rem', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                          <div style={{ display: 'grid', gap: '1rem' }}>
                            <div>
                              <strong>Productos:</strong>
                              <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
                                {(o.order_items || []).map((item: any) => (
                                  <li key={item.id}>
                                    {item.item_name_snapshot || item.catalog_items?.name || 'Producto'} × {item.qty} — S/ {Number(item.base_unit_price_amount || item.line_total_amount || 0).toFixed(2)}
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
