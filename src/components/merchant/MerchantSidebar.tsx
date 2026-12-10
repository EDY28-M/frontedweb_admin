import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, UtensilsCrossed, Tag, LogOut, ChevronLeft, ChevronRight } from 'lucide-react';
import { socketService } from '../../services/socketService';
import '../Sidebar.css';

const MerchantSidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    socketService.disconnect();
    localStorage.removeItem('merchant_token');
    localStorage.removeItem('merchant_user');
    navigate('/merchant/login', { replace: true });
  };

  const navItems = [
    { path: '/merchant/dashboard', label: 'Panel', icon: LayoutDashboard },
    { path: '/merchant/orders', label: 'Pedidos', icon: ShoppingCart },
    { path: '/merchant/catalog', label: 'Catálogo', icon: UtensilsCrossed },
    { path: '/merchant/categories', label: 'Categorías', icon: Tag },
  ];

  return (
    <aside className={`sidebar glass ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        {collapsed ? (
          <img src="/brand/fastgo_f_orange.png" alt="FastGo" className="sidebar-logo" />
        ) : (
          <h1 className="logo-text animate-fade-in">
            <img src="/brand/fastgo_f_orange.png" alt="" className="sidebar-logo" />
            AppMaestra<span className="logo-dot">.</span>
          </h1>
        )}
        <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <Link key={item.path} to={item.path} aria-label={item.label} title={item.label} aria-current={isActive ? 'page' : undefined} className={`nav-item ${isActive ? 'active' : ''}`}>
              <item.icon size={22} className="nav-icon" />
              {!collapsed && <span className="nav-label animate-fade-in">{item.label}</span>}
              {isActive && !collapsed && <div className="active-indicator animate-slide-up" />}
            </Link>
          );
        })}
      </nav>
      <div className="sidebar-footer">
        <button className="logout-btn" aria-label="Cerrar sesión" onClick={handleLogout}>
          <LogOut size={22} className="nav-icon" />
          {!collapsed && <span className="nav-label animate-fade-in">Cerrar Sesión</span>}
        </button>
      </div>
    </aside>
  );
};

export default MerchantSidebar;
