import { User } from 'lucide-react';
import './Topbar.css';

const Topbar = () => {
  let user: { first_name?: string; last_name?: string; email?: string } | null = null;
  try {
    const userStr = localStorage.getItem('admin_user');
    user = userStr ? JSON.parse(userStr) : null;
  } catch {
    user = null;
  }
  const displayName = user
    ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || 'Administrador'
    : 'Administrador';

  return (
    <header className="topbar glass">
      <strong>FastGo · Administración</strong>

      <div className="topbar-actions">
        
        <div className="user-profile">
          <div className="avatar">
            <User size={20} />
          </div>
          <div className="user-info">
            <span className="user-name">{displayName}</span>
            <span className="user-role">Súper Admin</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
