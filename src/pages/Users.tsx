import { useState, useEffect } from 'react';
import { UsersService } from '../services/api';
import { Search, MoreVertical, ShieldAlert, CheckCircle, Ban } from 'lucide-react';

const USER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  active: 'Activo',
  suspended: 'Suspendido',
  deleted: 'Eliminado',
};

const getRoleLabels = (user: any): string => {
  const roles = user.user_roles as Array<{ roles?: { code: string; name?: string } }> | undefined;
  if (!roles?.length) return '—';
  const names = roles.map((ur) => {
    const code = ur.roles?.code;
    if (code === 'admin') return 'Administrador';
    if (code === 'merchant') return 'Dueño de tienda';
    if (code === 'rider') return 'Repartidor';
    return ur.roles?.name || code || '—';
  });
  return [...new Set(names)].join(', ');
};

const Users = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await UsersService.getAll();
      setUsers(data);
    } catch (error) {
      console.error("Failed to fetch users", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await UsersService.updateStatus(id, newStatus);
      fetchUsers(); // refresh data after update
    } catch (error) {
      console.error("Failed to update status", error);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Gestión de Usuarios</h1>
          <p className="page-subtitle">Administra cuentas de clientes, repartidores y dueños de tienda.</p>
        </div>
        <div className="search-container" style={{ width: '250px' }}>
          <Search size={18} className="search-icon" />
          <input type="text" placeholder="Buscar por email..." className="search-input" />
        </div>
      </div>
      
      <div className="glass-card table-container">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando usuarios...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID Usuario</th>
                <th>Email</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Fecha Ingreso</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td className="cell-id">{user.id.substring(0,8)}...</td>
                  <td className="cell-main">{user.email}</td>
                  <td>
                    <span className="role-badge">
                      {getRoleLabels(user)}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${user.status}`}>
                      {user.status === 'active' && <CheckCircle size={14}/>}
                      {user.status === 'suspended' && <ShieldAlert size={14}/>}
                      {user.status === 'deleted' && <Ban size={14}/>}
                      <span style={{marginLeft: '0.25rem'}}>{USER_STATUS_LABELS[user.status] || user.status}</span>
                    </span>
                  </td>
                  <td className="cell-muted">{new Date(user.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="dropdown">
                      <button className="action-btn-small">
                        <MoreVertical size={16} />
                      </button>
                      <div className="dropdown-content glass-card">
                         <button onClick={() => handleStatusChange(user.id, 'active')}>Activar</button>
                         <button onClick={() => handleStatusChange(user.id, 'suspended')}>Suspender</button>
                         <button onClick={() => handleStatusChange(user.id, 'deleted')} className="text-danger">Eliminar (Ban)</button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)'}}>
                    No se encontraron usuarios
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
export default Users;
