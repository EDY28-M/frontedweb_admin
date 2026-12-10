import { useState, useEffect } from 'react';
import { StoresService, MerchantService } from '../services/api';
import { Search, Store as StoreIcon, Activity, Pencil, Upload, EyeOff, Trash2, Image as ImageIcon } from 'lucide-react';

const STATUS_LABEL: Record<string, string> = {
  active: 'Activa',
  draft: 'Borrador',
  paused: 'Pausada',
  suspended: 'Suspendida',
};

const STATUS_CLASS: Record<string, string> = {
  active: 'active',
  draft: 'pending',
  paused: 'pending',
  suspended: 'suspended',
};

const Stores = () => {
  const [stores, setStores] = useState<any[]>([]);
  const [merchants, setMerchants] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '', slug: '', description: '', merchant_id: '', business_category_id: '', service_mode: 'delivery', catalog_mode: 'retail'
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Sub-modal states
  const [showMerchantModal, setShowMerchantModal] = useState(false);
  const [merchantData, setMerchantData] = useState({ first_name: '', last_name: '', email: '', phone: '', business_name: '', legal_name: '', tax_id: '', password: '' });
  const [creatingMerchant, setCreatingMerchant] = useState(false);

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoryData, setCategoryData] = useState({ name: '' });
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStore, setEditingStore] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    name: '', slug: '', description: '', merchant_id: '', business_category_id: '', service_mode: 'delivery', catalog_mode: 'retail',
    logo_url: '', cover_image_url: ''
  });
  const [editOwnerData, setEditOwnerData] = useState({
    first_name: '', last_name: '', email: '', phone: '', business_name: '', legal_name: '', tax_id: '', password: ''
  });
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    try {
      const data = await StoresService.getAll();
      setStores(data);

      const [merchs, cats] = await Promise.all([
        StoresService.getMerchants(),
        StoresService.getCategories()
      ]);
      setMerchants(merchs);
      setCategories(cats);
    } catch (error) {
      console.error("Failed to fetch stores", error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      
      // Auto-generate slug if name is typed
      if (name === 'name') {
        newData.slug = value
          .toLowerCase()
          .replace(/[^\w\s-]/g, '') // remove weird chars
          .replace(/[\s_]+/g, '-')  // replace spaces with hyphens
          .replace(/^-+|-+$/g, ''); // remove leading/trailing hyphens
      }
      
      return newData;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    
    try {
      await StoresService.create(formData);
      setShowModal(false);
      setFormData({ name: '', slug: '', description: '', merchant_id: '', business_category_id: '', service_mode: 'delivery', catalog_mode: 'retail' });
      fetchStores(); // Refresh list
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error occurred while creating the store');
    } finally {
      setCreating(false);
    }
  };

  const handleMerchantChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMerchantData({ ...merchantData, [e.target.name]: e.target.value });
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCategoryData({ ...categoryData, [e.target.name]: e.target.value });
  };

  const handleCreateMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingMerchant(true);
    try {
      const newMerchant = await StoresService.createMerchant(merchantData);
      const updatedMerchants = await StoresService.getMerchants();
      setMerchants(updatedMerchants);
      setFormData({ ...formData, merchant_id: newMerchant.id });
      if (showEditModal) {
        setEditFormData(prev => ({ ...prev, merchant_id: newMerchant.id }));
        setEditOwnerData({
          first_name: merchantData.first_name,
          last_name: merchantData.last_name,
          email: merchantData.email,
          phone: merchantData.phone || '',
          business_name: merchantData.business_name,
          legal_name: merchantData.legal_name || '',
          tax_id: merchantData.tax_id || '',
          password: ''
        });
      }
      setShowMerchantModal(false);
      setMerchantData({ first_name: '', last_name: '', email: '', phone: '', business_name: '', legal_name: '', tax_id: '', password: '' });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error creating merchant');
    } finally {
      setCreatingMerchant(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCategory(true);
    try {
      const newCategory = await StoresService.createCategory(categoryData);
      const updatedCats = await StoresService.getCategories();
      setCategories(updatedCats);
      setFormData({ ...formData, business_category_id: newCategory.id });
      if (showEditModal) {
        setEditFormData(prev => ({ ...prev, business_category_id: newCategory.id }));
      }
      setShowCategoryModal(false);
      setCategoryData({ name: '' });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error creating category');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleTogglePublish = async (store: any) => {
    const nextStatus = store.status === 'active' ? 'draft' : 'active';
    setActionError('');
    setActionLoadingId(store.id);
    try {
      await StoresService.update(store.id, { status: nextStatus });
      await fetchStores();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'No se pudo actualizar el estado de la tienda');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (store: any) => {
    if (!window.confirm(`¿Eliminar "${store.name}"? Esta acción no se puede deshacer.`)) return;
    setActionError('');
    setActionLoadingId(store.id);
    try {
      await StoresService.remove(store.id);
      await fetchStores();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'No se pudo eliminar la tienda');
    } finally {
      setActionLoadingId(null);
    }
  };

  const openEditModal = (store: any) => {
    setEditingStore(store);
    setEditFormData({
      name: store.name || '',
      slug: store.slug || '',
      description: store.description || '',
      merchant_id: store.merchant_id || '',
      business_category_id: store.business_category_id || '',
      service_mode: store.service_mode || 'delivery',
      catalog_mode: store.catalog_mode || 'retail',
      logo_url: store.logo_url || '',
      cover_image_url: store.cover_image_url || ''
    });
    const mp = store.merchant_profiles;
    if (mp) {
      const u = mp.users;
      setEditOwnerData({
        first_name: u?.first_name || '',
        last_name: u?.last_name || '',
        email: u?.email || mp.billing_email || '',
        phone: mp.phone_e164 || u?.phone_e164 || '',
        business_name: mp.business_name || '',
        legal_name: mp.legal_name || '',
        tax_id: mp.tax_id || '',
        password: ''
      });
    } else {
      setEditOwnerData({ first_name: '', last_name: '', email: '', phone: '', business_name: '', legal_name: '', tax_id: '', password: '' });
    }
    setEditError('');
    setShowEditModal(true);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditFormData(prev => {
      const newData = { ...prev, [name]: value };
      if (name === 'name') {
        newData.slug = value.toLowerCase().replace(/[^\w\s-]/g, '').replace(/[\s_]+/g, '-').replace(/^-+|-+$/g, '');
      }
      return newData;
    });
  };

  const handleEditOwnerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditOwnerData({ ...editOwnerData, [e.target.name]: e.target.value });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingLogo(true);
    setEditError('');
    try {
      const url = await MerchantService.uploadImage(file);
      setEditFormData(prev => ({ ...prev, logo_url: url }));
    } catch (err: any) {
      setEditError(err.response?.data?.message || 'Error al subir el logo');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingCover(true);
    setEditError('');
    try {
      const url = await MerchantService.uploadImage(file);
      setEditFormData(prev => ({ ...prev, cover_image_url: url }));
    } catch (err: any) {
      setEditError(err.response?.data?.message || 'Error al subir la portada');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleUpdateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStore) return;
    setUpdating(true);
    setEditError('');
    try {
      await StoresService.update(editingStore.id, {
        name: editFormData.name,
        slug: editFormData.slug,
        description: editFormData.description || null,
        merchant_id: editFormData.merchant_id || undefined,
        business_category_id: editFormData.business_category_id || undefined,
        service_mode: editFormData.service_mode,
        catalog_mode: editFormData.catalog_mode,
        logo_url: editFormData.logo_url || null,
        cover_image_url: editFormData.cover_image_url || null
      });
      if (editFormData.merchant_id && editFormData.merchant_id === editingStore.merchant_id) {
        await StoresService.updateMerchant(editFormData.merchant_id, {
          first_name: editOwnerData.first_name,
          last_name: editOwnerData.last_name,
          email: editOwnerData.email,
          phone: editOwnerData.phone,
          business_name: editOwnerData.business_name,
          legal_name: editOwnerData.legal_name || null,
          tax_id: editOwnerData.tax_id || null,
          ...(editOwnerData.password ? { password: editOwnerData.password } : {})
        });
      }
      setShowEditModal(false);
      setEditingStore(null);
      fetchStores();
    } catch (err: any) {
      setEditError(err.response?.data?.message || 'Error al actualizar');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Gestión de Tiendas</h1>
          <p className="page-subtitle">Administra marcas, dueños y locaciones registradas.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="search-container" style={{ width: '250px' }}>
            <Search size={18} className="search-icon" />
            <input type="text" placeholder="Buscar comercio..." className="search-input" />
          </div>
          <button className="primary-btn glass" onClick={() => setShowModal(true)}>
            Agregar Tienda
          </button>
        </div>
      </div>
      
      {actionError && (
        <div className="error-message" style={{ marginBottom: '1rem' }}>{actionError}</div>
      )}

      <div className="glass-card table-container">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando tiendas...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID Tienda</th>
                <th>Marca</th>
                <th>Categoría</th>
                <th>Estado</th>
                <th>Teléfono Contacto</th>
                <th>Registrado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {stores.map(store => (
                <tr key={store.id}>
                  <td className="cell-id">{store.id.substring(0,8)}...</td>
                  <td className="cell-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <StoreIcon size={16} style={{ color: 'var(--primary)' }} />
                      {store.name}
                    </div>
                  </td>
                  <td>
                    {store.business_categories ? (
                       <span className="role-badge">{store.business_categories.name}</span>
                    ) : (
                       <span className="cell-muted">General</span>
                    )}
                  </td>
                  <td>
                    <span className={`status-badge ${STATUS_CLASS[store.status] || 'status-neutral'}`}>
                      {store.status === 'active' && <Activity size={14}/>}
                      <span style={{marginLeft: store.status === 'active' ? '0.25rem' : 0}}>{STATUS_LABEL[store.status] || store.status}</span>
                    </span>
                  </td>
                  <td className="cell-muted">{store.merchant_profiles?.phone_e164 || store.merchant_profiles?.users?.phone_e164 || 'N/A'}</td>
                  <td className="cell-muted">{new Date(store.created_at).toLocaleDateString()}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="action-btn-small" onClick={() => openEditModal(store)} title="Editar tienda">
                        <Pencil size={16} />
                      </button>
                      <button
                        className="action-btn-small"
                        onClick={() => handleTogglePublish(store)}
                        disabled={actionLoadingId === store.id}
                        title={store.status === 'active' ? 'Despublicar (ocultar de la app)' : 'Publicar (mostrar en la app)'}
                      >
                        {store.status === 'active' ? <EyeOff size={16} /> : <Upload size={16} />}
                      </button>
                      <button
                        className="action-btn-small action-btn-danger"
                        onClick={() => handleDelete(store)}
                        disabled={actionLoadingId === store.id}
                        title="Eliminar tienda"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {stores.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)'}}>
                    No hay tiendas registradas
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-white animate-slide-up" style={{ maxWidth: '500px', width: '100%', margin: '0 auto', maxHeight: '85vh', overflowY: 'auto' }}>
            <h2>Crear Nueva Tienda</h2>
            <p className="page-subtitle" style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>
              Se crea como borrador. Usa el botón <strong>Publicar</strong> en la lista para subirla a la app.
            </p>
            {error && <div className="error-message" style={{ marginBottom: '1rem' }}>{error}</div>}
            
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre del Comercio</label>
                <input required type="text" name="name" className="form-input" value={formData.name} onChange={handleChange} />
              </div>
              
              <div>
                <label className="form-label">URL Slug</label>
                <input required type="text" name="slug" className="form-input" value={formData.slug} onChange={handleChange} />
              </div>

              <div>
                <label className="form-label">Descripción</label>
                <textarea name="description" className="form-input" rows={2} value={formData.description} onChange={handleChange}></textarea>
              </div>

              <div>
                <label className="form-label">Dueño (Comerciante) 
                  <button type="button" onClick={() => setShowMerchantModal(true)} style={{marginLeft: '10px', fontSize: '0.8rem', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0}}>+ Nuevo Dueño</button>
                </label>
                <select required name="merchant_id" className="form-input" value={formData.merchant_id} onChange={handleChange}>
                  <option value="">Seleccionar Dueño...</option>
                  {merchants.map(m => (
                    <option key={m.id} value={m.id}>{m.business_name} ({m.users?.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Categoría de Negocio
                  <button type="button" onClick={() => setShowCategoryModal(true)} style={{marginLeft: '10px', fontSize: '0.8rem', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0}}>+ Nueva Categoría</button>
                </label>
                <select required name="business_category_id" className="form-input" value={formData.business_category_id} onChange={handleChange}>
                  <option value="">Seleccionar Categoría...</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Modo de Servicio</label>
                  <select required name="service_mode" className="form-input" value={formData.service_mode} onChange={handleChange}>
                    <option value="delivery">Solo Delivery</option>
                    <option value="pickup">Solo Recojo</option>
                    <option value="both">Ambos</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Modo de Catálogo</label>
                  <select required name="catalog_mode" className="form-input" value={formData.catalog_mode} onChange={handleChange}>
                    <option value="retail">Minorista/Retail</option>
                    <option value="food">Comida/Restaurante</option>
                    <option value="hybrid">Híbrido</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowModal(false)} disabled={creating}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creating}>
                  {creating ? 'Creando...' : 'Crear Tienda'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sub-modal para Crear Mercader */}
      {showMerchantModal && (
        <div className="modal-backdrop" style={{ zIndex: 9999, alignItems: 'flex-start', paddingTop: '10vh', backgroundColor: 'rgba(0,0,0,0.7)' }}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '400px', width: '100%', margin: '0 auto', boxShadow: 'var(--shadow-lg)' }}>
            <h3 style={{marginTop: 0, marginBottom: '1rem'}}>Crear Nuevo Dueño</h3>
            <form onSubmit={handleCreateMerchant} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <input required type="text" name="first_name" placeholder="Nombres" className="form-input" value={merchantData.first_name} onChange={handleMerchantChange} />
              <input required type="text" name="last_name" placeholder="Apellidos" className="form-input" value={merchantData.last_name} onChange={handleMerchantChange} />
              <input required type="email" name="email" placeholder="Correo Electrónico (Login)" className="form-input" value={merchantData.email} onChange={handleMerchantChange} />
              <input required type="password" name="password" placeholder="Contraseña Temporal" className="form-input" value={merchantData.password} onChange={handleMerchantChange} />
              <input required type="text" name="phone" placeholder="Celular Ej: +51999888777" className="form-input" value={merchantData.phone} onChange={handleMerchantChange} />
              <hr style={{border: 'none', borderTop: '1px solid var(--border-color)', margin: '0.5rem 0'}} />
              <input required type="text" name="business_name" placeholder="Nombre Comercial (de la empresa)" className="form-input" value={merchantData.business_name} onChange={handleMerchantChange} />
              <input type="text" name="legal_name" placeholder="Razón Social (Opcional)" className="form-input" value={merchantData.legal_name} onChange={handleMerchantChange} />
              <input type="text" name="tax_id" placeholder="RUC/NIT (Opcional)" className="form-input" value={merchantData.tax_id} onChange={handleMerchantChange} />
              
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowMerchantModal(false)} disabled={creatingMerchant}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creatingMerchant}>{creatingMerchant ? 'Guardando...' : 'Guardar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sub-modal para Crear Categoría de Negocio */}
      {showCategoryModal && (
        <div className="modal-backdrop" style={{ zIndex: 9999, alignItems: 'flex-start', paddingTop: '10vh', backgroundColor: 'rgba(0,0,0,0.7)' }}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '400px', width: '100%', margin: '0 auto', boxShadow: 'var(--shadow-lg)' }}>
            <h3 style={{marginTop: 0, marginBottom: '1rem'}}>Crear Categoría de Negocio</h3>
            <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <input required type="text" name="name" placeholder="Nombre de Categoría (ej: Pizzerías)" className="form-input" value={categoryData.name} onChange={handleCategoryChange} />
              
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowCategoryModal(false)} disabled={creatingCategory}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creatingCategory}>{creatingCategory ? 'Guardando...' : 'Guardar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar Tienda */}
      {showEditModal && editingStore && (
        <div className="modal-backdrop" onClick={() => !updating && setShowEditModal(false)}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '520px', width: '100%', margin: '0 auto', maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h2>Editar Tienda</h2>
            {editError && <div className="error-message" style={{ marginBottom: '1rem' }}>{editError}</div>}
            <form onSubmit={handleUpdateStore} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre del Comercio</label>
                <input required type="text" name="name" className="form-input" value={editFormData.name} onChange={handleEditChange} />
              </div>
              <div>
                <label className="form-label">URL Slug</label>
                <input required type="text" name="slug" className="form-input" value={editFormData.slug} onChange={handleEditChange} />
              </div>
              <div>
                <label className="form-label">Descripción</label>
                <textarea name="description" className="form-input" rows={2} value={editFormData.description} onChange={handleEditChange} />
              </div>
              <div>
                <label className="form-label">Logo (ícono de la tienda)</label>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{ width: 64, height: 64, borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--surface-hover)', flexShrink: 0 }}>
                    {editFormData.logo_url ? (
                      <img src={editFormData.logo_url} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ImageIcon size={20} style={{ color: 'var(--text-muted)' }} /></div>
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={handleLogoUpload} disabled={uploadingLogo} style={{ marginBottom: '0.5rem' }} />
                    {uploadingLogo && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Subiendo...</span>}
                  </div>
                </div>
              </div>
              <div>
                <label className="form-label">Portada (banner que se ve en la lista de tiendas)</label>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{ width: 96, height: 64, borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--surface-hover)', flexShrink: 0 }}>
                    {editFormData.cover_image_url ? (
                      <img src={editFormData.cover_image_url} alt="Portada" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ImageIcon size={20} style={{ color: 'var(--text-muted)' }} /></div>
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={handleCoverUpload} disabled={uploadingCover} style={{ marginBottom: '0.5rem' }} />
                    {uploadingCover && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Subiendo...</span>}
                  </div>
                </div>
              </div>
              <div>
                <label className="form-label">Dueño (Comerciante)
                  <button type="button" onClick={() => setShowMerchantModal(true)} style={{ marginLeft: '10px', fontSize: '0.8rem', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>+ Nuevo Dueño</button>
                </label>
                <select required name="merchant_id" className="form-input" value={editFormData.merchant_id} onChange={handleEditChange}>
                  <option value="">Seleccionar Dueño...</option>
                  {merchants.map(m => (
                    <option key={m.id} value={m.id}>{m.business_name} ({m.users?.email})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Categoría de Negocio
                  <button type="button" onClick={() => setShowCategoryModal(true)} style={{ marginLeft: '10px', fontSize: '0.8rem', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>+ Nueva Categoría</button>
                </label>
                <select required name="business_category_id" className="form-input" value={editFormData.business_category_id} onChange={handleEditChange}>
                  <option value="">Seleccionar Categoría...</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Modo de Servicio</label>
                  <select required name="service_mode" className="form-input" value={editFormData.service_mode} onChange={handleEditChange}>
                    <option value="delivery">Solo Delivery</option>
                    <option value="pickup">Solo Recojo</option>
                    <option value="both">Ambos</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Modo de Catálogo</label>
                  <select required name="catalog_mode" className="form-input" value={editFormData.catalog_mode} onChange={handleEditChange}>
                    <option value="retail">Minorista/Retail</option>
                    <option value="food">Comida/Restaurante</option>
                    <option value="hybrid">Híbrido</option>
                  </select>
                </div>
              </div>

              {editFormData.merchant_id && editFormData.merchant_id === editingStore.merchant_id && (
                <>
                  <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0.5rem 0' }} />
                  <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Credenciales del Dueño</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label className="form-label">Nombres</label>
                      <input type="text" name="first_name" className="form-input" value={editOwnerData.first_name} onChange={handleEditOwnerChange} />
                    </div>
                    <div>
                      <label className="form-label">Apellidos</label>
                      <input type="text" name="last_name" className="form-input" value={editOwnerData.last_name} onChange={handleEditOwnerChange} />
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Email (Login)</label>
                    <input type="email" name="email" className="form-input" value={editOwnerData.email} onChange={handleEditOwnerChange} required />
                  </div>
                  <div>
                    <label className="form-label">Teléfono</label>
                    <input type="text" name="phone" className="form-input" value={editOwnerData.phone} onChange={handleEditOwnerChange} placeholder="+51999888777" />
                  </div>
                  <div>
                    <label className="form-label">Nombre Comercial</label>
                    <input type="text" name="business_name" className="form-input" value={editOwnerData.business_name} onChange={handleEditOwnerChange} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label className="form-label">Razón Social</label>
                      <input type="text" name="legal_name" className="form-input" value={editOwnerData.legal_name} onChange={handleEditOwnerChange} />
                    </div>
                    <div>
                      <label className="form-label">RUC/NIT</label>
                      <input type="text" name="tax_id" className="form-input" value={editOwnerData.tax_id} onChange={handleEditOwnerChange} />
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Nueva Contraseña (dejar vacío para no cambiar)</label>
                    <input type="password" name="password" className="form-input" value={editOwnerData.password} onChange={handleEditOwnerChange} placeholder="••••••••" />
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowEditModal(false)} disabled={updating}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={updating}>{updating ? 'Guardando...' : 'Guardar Cambios'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default Stores;
