import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Store, LogOut, ChevronLeft, ChevronRight, Package, ShoppingCart } from 'lucide-react';
import './Sidebar.css';

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Panel', icon: LayoutDashboard },
    { path: '/users', label: 'Usuarios', icon: Users },
    { path: '/stores', label: 'Tiendas', icon: Store },
    { path: '/products', label: 'Productos', icon: Package },
    { path: '/orders', label: 'Pedidos', icon: ShoppingCart },
  ];

  return (
    <aside className={`sidebar glass ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        {!collapsed && <h1 className="logo-text animate-fade-in">AppMaestra<span className="logo-dot">.</span></h1>}
        <button 
          className="collapse-btn" 
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <item.icon size={22} className="nav-icon" />
              {!collapsed && <span className="nav-label animate-fade-in">{item.label}</span>}
              {isActive && !collapsed && <div className="active-indicator animate-slide-up" />}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button className="logout-btn">
          <LogOut size={22} className="nav-icon" />
          {!collapsed && <span className="nav-label animate-fade-in">Cerrar Sesión</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
