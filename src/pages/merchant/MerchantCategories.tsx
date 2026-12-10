import { useState, useEffect } from 'react';
import { MerchantService } from '../../services/api';
import { Search, Tag, Plus, Pencil, Trash2 } from 'lucide-react';

const MerchantCategories = () => {
  const [stores, setStores] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string>('');

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({ name: '', is_active: true });
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState('');

  const fetchCategories = () => {
    if (!selectedStore) return;
    MerchantService.getCatalogCategoriesAll(selectedStore)
      .then((c) => setCategories(Array.isArray(c) ? c : []))
      .catch(() => setCategories([]));
  };

  useEffect(() => {
    MerchantService.getStores()
      .then((s) => {
        setStores(Array.isArray(s) ? s : []);
        if (s?.length) setSelectedStore(s[0].id);
      })
      .catch(() => setStores([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedStore) return;
    fetchCategories();
  }, [selectedStore]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) return;
    setCreating(true);
    setError('');
    try {
      await MerchantService.createCatalogCategory({ name: formData.name, store_id: selectedStore });
      setShowModal(false);
      setFormData({ name: '' });
      fetchCategories();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al crear categoría');
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setEditFormData({ name: item.name || '', is_active: item.is_active ?? true });
    setEditError('');
    setShowEditModal(true);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({
      ...prev,
      [name]: name === 'is_active' ? value === 'true' : value,
    }));
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setUpdating(true);
    setEditError('');
    try {
      await MerchantService.updateCatalogCategory(editingItem.id, {
        name: editFormData.name,
        is_active: editFormData.is_active,
      });
      setShowEditModal(false);
      setEditingItem(null);
      fetchCategories();
    } catch (err: any) {
      setEditError(err.response?.data?.message || 'Error al actualizar');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (item: any) => {
    if (!window.confirm(`¿Eliminar categoría "${item.name}"? Los productos quedarán sin categoría.`)) return;
    try {
      await MerchantService.deleteCatalogCategory(item.id);
      fetchCategories();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al eliminar');
    }
  };

  if (loading) return <div className="animate-fade-in"><p className="page-subtitle">Cargando...</p></div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Categorías</h1>
          <p className="page-subtitle">Categorías de productos de tu tienda</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {stores.length > 0 && (
            <select
              className="form-input"
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
              style={{ width: '200px', padding: '0.5rem 1rem' }}
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}
          <div className="search-container" style={{ width: '220px' }}>
            <Search size={18} className="search-icon" />
            <input type="text" placeholder="Buscar..." className="search-input" />
          </div>
          {selectedStore && (
            <button className="primary-btn glass" onClick={() => setShowModal(true)}>
              <Plus size={18} style={{ marginRight: '0.5rem' }} />
              Agregar Categoría
            </button>
          )}
        </div>
      </div>
      <div className="glass-card table-container">
        {categories.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No hay categorías. Haz clic en &quot;Agregar Categoría&quot; para crear la primera.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Categoría</th>
                <th>Slug</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="cell-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Tag size={16} style={{ color: 'var(--primary)' }} />
                      {cat.name}
                    </div>
                  </td>
                  <td><span className="cell-muted">{cat.slug}</span></td>
                  <td><span className={`status-badge ${cat.is_active ? 'active' : 'pending'}`}>{cat.is_active ? 'Activo' : 'Inactivo'}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="action-btn-small" onClick={() => openEditModal(cat)} title="Editar"><Pencil size={16} /></button>
                      <button className="action-btn-small" onClick={() => handleDelete(cat)} title="Eliminar" style={{ color: 'var(--danger)' }}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && selectedStore && (
        <div className="modal-backdrop" onClick={() => !creating && setShowModal(false)}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }} onClick={e => e.stopPropagation()}>
            <h2>Nueva Categoría</h2>
            {error && <div className="error-message" style={{ marginBottom: '1rem' }}>{error}</div>}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre</label>
                <input required type="text" name="name" className="form-input" value={formData.name} onChange={handleChange} placeholder="Ej: Bebidas, Entradas" />
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowModal(false)} disabled={creating}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creating}>{creating ? 'Creando...' : 'Crear'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingItem && (
        <div className="modal-backdrop" onClick={() => !updating && setShowEditModal(false)}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }} onClick={e => e.stopPropagation()}>
            <h2>Editar Categoría</h2>
            {editError && <div className="error-message" style={{ marginBottom: '1rem' }}>{editError}</div>}
            <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre</label>
                <input required type="text" name="name" className="form-input" value={editFormData.name} onChange={handleEditChange} />
              </div>
              <div>
                <label className="form-label">Estado</label>
                <select name="is_active" className="form-input" value={String(editFormData.is_active)} onChange={handleEditChange}>
                  <option value="true">Activo</option>
                  <option value="false">Inactivo</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowEditModal(false)} disabled={updating}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={updating}>{updating ? 'Guardando...' : 'Guardar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MerchantCategories;
