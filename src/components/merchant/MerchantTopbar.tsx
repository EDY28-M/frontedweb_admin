import { Store } from 'lucide-react';
import '../Topbar.css';

const MerchantTopbar = () => {
  let user: { first_name?: string; last_name?: string; email?: string } | null = null;
  try {
    const userStr = localStorage.getItem('merchant_user');
    user = userStr ? JSON.parse(userStr) : null;
  } catch {
    user = null;
  }
  const name = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || 'Comerciante' : 'Comerciante';

  return (
    <header className="topbar glass">
      <strong>FastGo · Mi tienda</strong>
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
