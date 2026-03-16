import { Search, Store } from 'lucide-react';
import '../Topbar.css';

const MerchantTopbar = () => {
  const userStr = localStorage.getItem('merchant_user');
  const user = userStr ? JSON.parse(userStr) : null;
  const name = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email : 'Comerciante';

  return (
    <header className="topbar glass">
      <div className="search-container">
        <Search size={20} className="search-icon" />
        <input type="text" placeholder="Buscar en cualquier lugar..." className="search-input" />
      </div>
      <div className="topbar-actions">
        <div className="user-profile">
          <div className="avatar">
            <Store size={20} />
          </div>
          <div className="user-info">
            <span className="user-name">{name}</span>
            <span className="user-role">Dueño de Tienda</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default MerchantTopbar;
