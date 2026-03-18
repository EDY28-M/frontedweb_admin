import { useEffect, useRef, useState } from 'react';
import { StoresService } from '../services/api';
import { Edit2, Plus, Tag, Trash2 } from 'lucide-react';

const ADMIN_API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');

const normalizeLogoUrlForStorage = (value: string) => {
  const raw = value.trim();
  if (!raw) return '';

  try {
    const parsed = new URL(raw);
    if (parsed.pathname.startsWith('/uploads/')) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    return raw;
  } catch {
    return raw;
  }
};

const normalizeBgColorForStorage = (value: string) => {
  const raw = value.trim();
  if (!raw) return '';
  return /^#[0-9A-Fa-f]{6}$/.test(raw) ? raw.toUpperCase() : '';
};

const resolveLogoUrlForPreview = (value: string) => {
  const raw = value.trim();
  if (!raw) return '';
  if (raw.startsWith('/uploads/')) {
    return `${ADMIN_API_BASE}${raw}`;
  }
  return raw;
};

const clearLogoButtonStyle: React.CSSProperties = {
  marginTop: '0.5rem',
  width: '100%',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.45rem',
  border: '1px solid rgba(220, 38, 38, 0.35)',
  background: 'rgba(220, 38, 38, 0.08)',
  color: '#b91c1c',
  borderRadius: '10px',
  fontWeight: 700,
  padding: '0.55rem 0.8rem',
  transition: 'all 0.2s ease',
};

const Categories = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newLogoUrl, setNewLogoUrl] = useState('');
  const [newBgColor, setNewBgColor] = useState('');
  const [uploadingCreateLogo, setUploadingCreateLogo] = useState(false);
  const [editName, setEditName] = useState('');
  const [editLogoUrl, setEditLogoUrl] = useState('');
  const [editBgColor, setEditBgColor] = useState('');
  const [uploadingEditLogo, setUploadingEditLogo] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const newColorRafRef = useRef<number | null>(null);
  const editColorRafRef = useRef<number | null>(null);
  const pendingNewColorRef = useRef<string | null>(null);
  const pendingEditColorRef = useRef<string | null>(null);

  useEffect(() => {
    fetchCategories();
    return () => {
      if (newColorRafRef.current !== null) {
        cancelAnimationFrame(newColorRafRef.current);
      }
      if (editColorRafRef.current !== null) {
        cancelAnimationFrame(editColorRafRef.current);
      }
    };
  }, []);

  const scheduleNewBgColor = (value: string) => {
    pendingNewColorRef.current = value;
    if (newColorRafRef.current !== null) return;

    newColorRafRef.current = requestAnimationFrame(() => {
      if (pendingNewColorRef.current !== null) {
        setNewBgColor(pendingNewColorRef.current);
      }
      pendingNewColorRef.current = null;
      newColorRafRef.current = null;
    });
  };

  const scheduleEditBgColor = (value: string) => {
    pendingEditColorRef.current = value;
    if (editColorRafRef.current !== null) return;

    editColorRafRef.current = requestAnimationFrame(() => {
      if (pendingEditColorRef.current !== null) {
        setEditBgColor(pendingEditColorRef.current);
      }
      pendingEditColorRef.current = null;
      editColorRafRef.current = null;
    });
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await StoresService.getCategories();
      setCategories(data);
    } catch (error) {
      console.error('Failed to fetch categories', error);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setNewName('');
    setNewLogoUrl('');
    setNewBgColor('');
    setShowCreateModal(true);
  };

  const openEditModal = (category: any) => {
    setEditingCategory(category);
    setEditName(category.name || '');
    setEditLogoUrl(category.logo_url || '');
    setEditBgColor(category.bg_color || '');
    setShowEditModal(true);
  };

  const handleCreateLogoUpload = async (file?: File) => {
    if (!file) return;
    setUploadingCreateLogo(true);
    try {
      const url = await StoresService.uploadImage(file);
      setNewLogoUrl(normalizeLogoUrlForStorage(url));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error subiendo logo');
    } finally {
      setUploadingCreateLogo(false);
    }
  };

  const handleEditLogoUpload = async (file?: File) => {
    if (!file) return;
    setUploadingEditLogo(true);
    try {
      const url = await StoresService.uploadImage(file);
      setEditLogoUrl(normalizeLogoUrlForStorage(url));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error subiendo logo');
    } finally {
      setUploadingEditLogo(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const effectiveNewBgColor = pendingNewColorRef.current ?? newBgColor;

    setCreating(true);
    try {
      await StoresService.createCategory({
        name: newName.trim(),
        logo_url: normalizeLogoUrlForStorage(newLogoUrl) || null,
        bg_color: normalizeBgColorForStorage(effectiveNewBgColor) || null,
      });
      setShowCreateModal(false);
      await fetchCategories();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al crear categoría');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editName.trim()) return;

    const effectiveEditBgColor = pendingEditColorRef.current ?? editBgColor;

    setUpdating(true);
    try {
      await StoresService.updateCategory(editingCategory.id, {
        name: editName.trim(),
        logo_url: normalizeLogoUrlForStorage(editLogoUrl) || null,
        bg_color: normalizeBgColorForStorage(effectiveEditBgColor) || null,
      });
      setShowEditModal(false);
      setEditingCategory(null);
      await fetchCategories();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al editar categoría');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (category: any) => {
    const ok = window.confirm(
      `¿Eliminar la categoría "${category.name}"? Esta acción la desactivará del sistema.`,
    );
    if (!ok) return;

    setDeletingId(category.id);
    try {
      await StoresService.deleteCategory(category.id);
      await fetchCategories();
    } catch (err: any) {
      alert(
        err.response?.data?.message ||
          'No se pudo eliminar la categoría. Puede estar en uso por tiendas.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Categorías</h1>
          <p className="page-subtitle">Gestiona categorías de negocio: crear, editar y eliminar.</p>
        </div>
        <button className="primary-btn glass" onClick={openCreateModal}>
          <Plus size={16} style={{ marginRight: '0.4rem' }} /> Nueva Categoría
        </button>
      </div>

      <div className="glass-card table-container">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Cargando categorías...
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Logo</th>
                <th>Nombre</th>
                <th>Código</th>
                <th>Fondo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td className="cell-id">{String(category.id).substring(0, 8)}...</td>
                  <td>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        border: '1px solid var(--border-color)',
                        overflow: 'hidden',
                        background: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 4,
                      }}
                    >
                      {category.logo_url ? (
                        <img
                          src={resolveLogoUrlForPreview(category.logo_url)}
                          alt={category.name}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <Tag size={14} style={{ color: 'var(--text-muted)' }} />
                      )}
                    </div>
                  </td>
                  <td className="cell-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Tag size={16} style={{ color: 'var(--primary)' }} />
                      {category.name}
                    </div>
                  </td>
                  <td className="cell-muted">{category.code}</td>
                  <td>
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 999,
                        border: '1px solid var(--border-color)',
                        background: category.bg_color || '#f3f4f6',
                        margin: '0 auto',
                      }}
                      title={category.bg_color || 'Sin color personalizado'}
                    />
                  </td>
                  <td>
                    <span className="status-badge active">
                      <span style={{ marginLeft: '0.25rem' }}>Activa</span>
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="action-btn-small"
                        onClick={() => openEditModal(category)}
                        title="Editar categoría"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        className="action-btn-small"
                        onClick={() => handleDelete(category)}
                        title="Eliminar categoría"
                        disabled={deletingId === category.id}
                        style={{ color: '#dc2626' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No hay categorías registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => !creating && setShowCreateModal(false)}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '420px', width: '100%', margin: '0 auto' }} onClick={e => e.stopPropagation()}>
            <h2>Crear Categoría</h2>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre</label>
                <input
                  required
                  type="text"
                  className="form-input"
                  placeholder="Ej: Pizzerías"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Logo (opcional)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="form-input"
                  onChange={e => handleCreateLogoUpload(e.target.files?.[0])}
                />
                {uploadingCreateLogo && (
                  <div style={{ marginTop: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Subiendo logo...
                  </div>
                )}
                {newLogoUrl && (
                  <div
                    style={{
                      marginTop: '0.6rem',
                      width: 64,
                      height: 64,
                      borderRadius: 12,
                      border: '1px solid var(--border-color)',
                      background: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 6,
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={resolveLogoUrlForPreview(newLogoUrl)}
                      alt="Logo categoría"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </div>
                )}
                <div style={{ marginTop: '0.6rem' }}>
                  <label className="form-label">o URL del logo</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="https://... o /uploads/archivo.png (opcional)"
                    value={newLogoUrl}
                    onChange={e => setNewLogoUrl(e.target.value)}
                  />
                </div>
                {newLogoUrl && (
                  <button
                    type="button"
                    style={clearLogoButtonStyle}
                    onClick={() => setNewLogoUrl('')}
                    title="Eliminar logo seleccionado"
                  >
                    <Trash2 size={14} />
                    Quitar logo
                  </button>
                )}
              </div>
              <div>
                <label className="form-label">Color de fondo en app (opcional)</label>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                  <input
                    type="color"
                    className="form-input"
                    value={normalizeBgColorForStorage(newBgColor) || '#F59E0B'}
                    onInput={e => scheduleNewBgColor((e.target as HTMLInputElement).value)}
                    onChange={e => setNewBgColor((e.target as HTMLInputElement).value)}
                    style={{ width: 64, padding: '0.25rem' }}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="#F59E0B"
                    value={newBgColor}
                    onChange={e => setNewBgColor(e.target.value)}
                  />
                  <button type="button" className="action-btn" onClick={() => setNewBgColor('')}>
                    Sin color
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowCreateModal(false)} disabled={creating}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creating}>
                  {creating ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingCategory && (
        <div className="modal-backdrop" onClick={() => !updating && setShowEditModal(false)}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '420px', width: '100%', margin: '0 auto' }} onClick={e => e.stopPropagation()}>
            <h2>Editar Categoría</h2>
            <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre</label>
                <input
                  required
                  type="text"
                  className="form-input"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Logo (opcional)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="form-input"
                  onChange={e => handleEditLogoUpload(e.target.files?.[0])}
                />
                {uploadingEditLogo && (
                  <div style={{ marginTop: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Subiendo logo...
                  </div>
                )}
                {editLogoUrl && (
                  <div
                    style={{
                      marginTop: '0.6rem',
                      width: 64,
                      height: 64,
                      borderRadius: 12,
                      border: '1px solid var(--border-color)',
                      background: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 6,
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={resolveLogoUrlForPreview(editLogoUrl)}
                      alt="Logo categoría"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </div>
                )}
                <div style={{ marginTop: '0.6rem' }}>
                  <label className="form-label">o URL del logo</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="https://... o /uploads/archivo.png (opcional)"
                    value={editLogoUrl}
                    onChange={e => setEditLogoUrl(e.target.value)}
                  />
                </div>
                {editLogoUrl && (
                  <button
                    type="button"
                    style={clearLogoButtonStyle}
                    onClick={() => setEditLogoUrl('')}
                    title="Eliminar logo actual"
                  >
                    <Trash2 size={14} />
                    Quitar logo
                  </button>
                )}
              </div>
              <div>
                <label className="form-label">Color de fondo en app (opcional)</label>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                  <input
                    type="color"
                    className="form-input"
                    value={normalizeBgColorForStorage(editBgColor) || '#F59E0B'}
                    onInput={e => scheduleEditBgColor((e.target as HTMLInputElement).value)}
                    onChange={e => setEditBgColor((e.target as HTMLInputElement).value)}
                    style={{ width: 64, padding: '0.25rem' }}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="#F59E0B"
                    value={editBgColor}
                    onChange={e => setEditBgColor(e.target.value)}
                  />
                  <button type="button" className="action-btn" onClick={() => setEditBgColor('')}>
                    Sin color
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowEditModal(false)} disabled={updating}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={updating}>
                  {updating ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
