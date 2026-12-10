import { useState, useEffect } from 'react';
import { MerchantService } from '../../services/api';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_BADGE_CLASS,
  type OrderStatus,
} from '../../constants/orderStatus';
import '../Dashboard.css';

const EXCLUDED_REVENUE_STATUSES = new Set([
  'cancelled',
  'rejected_by_store',
  'returned_to_store',
]);

const MerchantDashboard = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [ord, str] = await Promise.all([
        MerchantService.getOrders(),
        MerchantService.getStores(),
      ]);
      setOrders(Array.isArray(ord) ? ord : []);
      setStores(Array.isArray(str) ? str : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const recentOrders = orders.slice(0, 5);
  const totalAmount = orders
    .filter((o) => !EXCLUDED_REVENUE_STATUSES.has(o.status))
    .reduce((s, o) => s + Number(o.total_amount || 0), 0);

  const stats = [
    { label: 'Tiendas', value: stores.length.toString(), trend: 'Sistema', isPositive: null as boolean | null },
    { label: 'Pedidos', value: orders.length.toString(), trend: 'En tiempo real', isPositive: true },
    { label: 'Total Ventas', value: `S/ ${totalAmount.toFixed(2)}`, trend: 'Calculado', isPositive: true },
  ];

  if (loading) {
    return <div className="dashboard-container animate-fade-in"><p className="page-subtitle">Cargando panel...</p></div>;
  }

  return (
    <div className="dashboard-container animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Panel General</h1>
          <p className="page-subtitle">Hola, Comerciante. Esto es lo que está pasando hoy.</p>
        </div>
        <button className="primary-btn glass" onClick={loadData}>Actualizar Datos</button>
      </div>

      <div className="stats-grid">
        {stats.map((stat, i) => (
          <div key={i} className="stat-card glass-card">
            <h3 className="stat-label">{stat.label}</h3>
            <div className="stat-content">
              <span className="stat-value">{stat.value}</span>
              <span className={`stat-trend ${stat.isPositive === true ? 'positive' : stat.isPositive === false ? 'negative' : 'neutral'}`}>
                {stat.trend}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="main-chart glass-card">
          <h3 className="card-title">Pedidos Recientes</h3>
          {recentOrders.length === 0 ? (
            <div className="chart-placeholder">
              <div className="placeholder-text">No hay pedidos aún</div>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cliente</th>
                  <th>Tienda</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="cell-id">{o.order_code}</td>
                    <td className="cell-main">{o.customer_name_snapshot || o.users_orders_customer_user_idTousers?.first_name}</td>
                    <td>{o.stores?.name}</td>
                    <td>S/ {Number(o.total_amount || 0).toFixed(2)}</td>
                    <td>
                      <span className={`status-badge ${ORDER_STATUS_BADGE_CLASS[o.status as OrderStatus] || ''}`}>
                        {ORDER_STATUS_LABELS[o.status as OrderStatus] || o.status}
                      </span>
                    </td>
                    <td className="cell-muted">{new Date(o.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="recent-activity glass-card">
          <h3 className="card-title">Actividad Reciente</h3>
          <ul className="activity-list">
            {recentOrders.length > 0 ? recentOrders.map((order: any, i) => (
              <li key={i} className="activity-item">
                <div className="activity-dot"></div>
                <div className="activity-details">
                  <p className="activity-text">Pedido {order.order_code} - S/ {Number(order.total_amount || 0).toFixed(2)}</p>
                  <span className="activity-time">{new Date(order.created_at).toLocaleString()}</span>
                </div>
              </li>
            )) : (
              <li className="activity-item">
                <span className="activity-time">No hay actividad reciente</span>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default MerchantDashboard;
