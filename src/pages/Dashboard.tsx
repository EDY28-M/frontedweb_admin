import { useState, useEffect } from 'react';
import { UsersService, StoresService, OrdersService } from '../services/api';
import './Dashboard.css';

const TERMINAL_ORDER_STATUSES = new Set([
  'delivered',
  'cancelled',
  'rejected_by_store',
  'returned_to_store',
  'failed_delivery',
]);

const EXCLUDED_REVENUE_STATUSES = new Set([
  'cancelled',
  'rejected_by_store',
  'returned_to_store',
]);

interface Stat {
  label: string;
  value: string;
  trend: string;
  isPositive: boolean | null;
}

const Dashboard = () => {
  const [stats, setStats] = useState<Stat[]>([
    { label: 'Ingresos Totales', value: 'S/ ...', trend: '0%', isPositive: null },
    { label: 'Pedidos Activos', value: '...', trend: '0%', isPositive: null },
    { label: 'Total Tiendas', value: '...', trend: '0%', isPositive: null },
    { label: 'Usuarios Activos', value: '...', trend: '0%', isPositive: null },
  ]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [users, stores, orders] = await Promise.all([
        UsersService.getAll().catch(() => []),
        StoresService.getAll().catch(() => []),
        OrdersService.getAll().catch(() => [])
      ]);

      const activeUsers = users.filter((u: any) => u.status === 'active').length;
      const activeOrders = orders.filter((o: any) => !TERMINAL_ORDER_STATUSES.has(o.status)).length;
      const totalRevenue = orders
        .filter((o: any) => !EXCLUDED_REVENUE_STATUSES.has(o.status))
        .reduce((sum: number, o: any) => sum + (Number(o.total_amount) || 0), 0);

      setStats([
        { label: 'Ingresos Totales', value: `S/ ${totalRevenue.toFixed(2)}`, trend: 'Calculado', isPositive: true },
        { label: 'Pedidos Activos', value: activeOrders.toString(), trend: 'En tiempo real', isPositive: true },
        { label: 'Total Tiendas', value: stores.length.toString(), trend: 'Sistema', isPositive: null },
        { label: 'Usuarios Activos', value: activeUsers.toString(), trend: 'Sistema', isPositive: true },
      ]);

      setRecentOrders(orders.slice(0, 5));
    } catch (err) {
      console.error("Error loading dashboard data", err);
    }
  };

  return (
    <div className="dashboard-container animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Panel General</h1>
          <p className="page-subtitle">Hola, Administrador. Esto es lo que está pasando hoy.</p>
        </div>
        <button className="primary-btn glass" onClick={loadData}>Actualizar Datos</button>
      </div>

      <div className="stats-grid">
        {stats.map((stat, i) => (
          <div key={i} className="stat-card glass-card">
            <h3 className="stat-label">{stat.label}</h3>
            <div className="stat-content">
              <span className="stat-value">{stat.value}</span>
              <span className={`stat-trend ${
                stat.isPositive === true ? 'positive' : 
                stat.isPositive === false ? 'negative' : 'neutral'
              }`}>
                {stat.trend}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="main-chart glass-card">
          <h3 className="card-title">Resumen de Ingresos</h3>
          <div className="chart-placeholder">
            <div className="placeholder-text">La visualización del gráfico va aquí</div>
          </div>
        </div>

        <div className="recent-activity glass-card">
          <h3 className="card-title">Actividad Reciente</h3>
          <ul className="activity-list">
            {recentOrders.length > 0 ? recentOrders.map((order: any, i) => (
              <li key={i} className="activity-item">
                <div className="activity-dot"></div>
                <div className="activity-details">
                  <p className="activity-text">
                    Nuevo pedido #{order.order_code || order.id.substring(0, 8)} de{' '}
                    {order.customer_name_snapshot ||
                      order.users_orders_customer_user_idTousers?.email ||
                      order.customer_user_id?.substring(0, 8) ||
                      'Cliente'}
                  </p>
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

export default Dashboard;
