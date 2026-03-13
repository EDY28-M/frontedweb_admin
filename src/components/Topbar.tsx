import { Bell, Search, User, Settings } from 'lucide-react';
import './Topbar.css';

const Topbar = () => {
  return (
    <header className="topbar glass">
      <div className="search-container">
        <Search size={20} className="search-icon" />
        <input 
          type="text" 
          placeholder="Buscar en cualquier lugar..." 
          className="search-input"
        />
      </div>

      <div className="topbar-actions">
        <button className="action-btn">
          <Bell size={20} />
          <span className="notification-badge"></span>
        </button>
        <button className="action-btn">
          <Settings size={20} />
        </button>
        
        <div className="user-profile">
          <div className="avatar">
            <User size={20} />
          </div>
          <div className="user-info">
            <span className="user-name">Administrador</span>
            <span className="user-role">Súper Admin</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
