import { useState, useEffect } from 'react';
import { RidersService } from '../services/api';
import { Search, Bike, CheckCircle, Pause } from 'lucide-react';

const Riders = () => {
  const [riders, setRiders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    document_type: 'dni',
    document_number: '',
    vehicle_type: 'moto' as 'bici' | 'moto' | 'auto',
    vehicle_plate: '',
  });

  useEffect(() => {
    fetchRiders();
  }, []);

  const fetchRiders = async () => {
    try {
      const data = await RidersService.getAll();
      setRiders(data);
    } catch (err) {
      console.error('Failed to fetch riders', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      await RidersService.create(formData);
      setShowModal(false);
      setFormData({
        first_name: '', last_name: '', email: '', phone: '', password: '',
        document_type: 'dni', document_number: '', vehicle_type: 'moto', vehicle_plate: '',
      });
      fetchRiders();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al crear repartidor');
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await RidersService.updateStatus(id, status);
      fetchRiders();
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const statusLabels: Record<string, string> = {
    pending_review: 'Pendiente',
    active: 'Activo',
    paused: 'Pausado',
    suspended: 'Suspendido',
    rejected: 'Rechazado',
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Repartidores</h1>
          <p className="page-subtitle">Administra repartidores y asígnalos a pedidos o tiendas.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="search-container" style={{ width: '250px' }}>
            <Search size={18} className="search-icon" />
            <input type="text" placeholder="Buscar repartidor..." className="search-input" />
          </div>
          <button className="primary-btn glass" onClick={() => setShowModal(true)}>
            Agregar Repartidor
          </button>
        </div>
      </div>

      <div className="glass-card table-container">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Cargando repartidores...
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Repartidor</th>
                <th>Email / Teléfono</th>
                <th>Vehículo</th>
                <th>Estado</th>
                <th>Entregas</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {riders.map((r) => {
                const u = r.users;
                const fullName = (u && [u.first_name, u.last_name].filter(Boolean).join(' ')) || '-';
                return (
                  <tr key={r.id}>
                    <td className="cell-main">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Bike size={18} style={{ color: 'var(--accent-text)' }} />
                        {fullName}
                      </div>
                    </td>
                    <td>
                      <div>{u?.email || '—'}</div>
                      <div className="cell-muted" style={{ fontSize: '0.85rem' }}>{u?.phone_e164 || '—'}</div>
                    </td>
                    <td>
                      <span className="role-badge">{r.vehicle_type}</span>
                      {r.vehicle_plate && <span style={{ marginLeft: '0.25rem', fontSize: '0.85rem' }}>{r.vehicle_plate}</span>}
                    </td>
                    <td>
                      <span className={`status-badge ${r.status}`}>
                        {r.status === 'active' && <CheckCircle size={14} />}
                        {r.status === 'paused' && <Pause size={14} />}
                        <span style={{ marginLeft: '0.25rem' }}>{statusLabels[r.status] || r.status}</span>
                      </span>
                    </td>
                    <td className="cell-muted">{r.total_deliveries ?? 0}</td>
                    <td>
                      <div className="dropdown">
                        <button className="action-btn-small">⋮</button>
                        <div className="dropdown-content glass-card">
                          <button onClick={() => handleStatusChange(r.id, 'active')}>Activar</button>
                          <button onClick={() => handleStatusChange(r.id, 'paused')}>Pausar</button>
                          <button onClick={() => handleStatusChange(r.id, 'suspended')} className="text-danger">Suspender</button>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {riders.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No hay repartidores. Agrega uno para comenzar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => !creating && setShowModal(false)}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '500px', width: '100%', margin: '0 auto' }} onClick={e => e.stopPropagation()}>
            <h2>Crear Repartidor</h2>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Nombre *</label>
                  <input className="form-input" name="first_name" value={formData.first_name} onChange={handleChange} required />
                </div>
                <div>
                  <label className="form-label">Apellido</label>
                  <input className="form-input" name="last_name" value={formData.last_name} onChange={handleChange} />
                </div>
              </div>
              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Email *</label>
                  <input className="form-input" type="email" name="email" value={formData.email} onChange={handleChange} required />
                </div>
                <div>
                  <label className="form-label">Teléfono</label>
                  <input className="form-input" name="phone" value={formData.phone} onChange={handleChange} placeholder="+51..." />
                </div>
              </div>
              <div>
                <label className="form-label">Contraseña *</label>
                <input className="form-input" type="password" name="password" value={formData.password} onChange={handleChange} required minLength={6} />
              </div>
              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Tipo documento</label>
                  <select className="form-input" name="document_type" value={formData.document_type} onChange={handleChange}>
                    <option value="dni">DNI</option>
                    <option value="ce">CE</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Número documento *</label>
                  <input className="form-input" name="document_number" value={formData.document_number} onChange={handleChange} required />
                </div>
              </div>
              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Vehículo *</label>
                  <select className="form-input" name="vehicle_type" value={formData.vehicle_type} onChange={handleChange}>
                    <option value="bici">Bicicleta</option>
                    <option value="moto">Moto</option>
                    <option value="auto">Auto</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Placa</label>
                  <input className="form-input" name="vehicle_plate" value={formData.vehicle_plate} onChange={handleChange} placeholder="ABC-123" />
                </div>
              </div>
              {error && <div className="error-message" style={{ marginBottom: '1rem' }}>{error}</div>}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowModal(false)} disabled={creating}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creating}>{creating ? 'Creando...' : 'Crear Repartidor'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Riders;
