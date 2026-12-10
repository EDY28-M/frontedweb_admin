import { useState, useEffect } from 'react';
import { MerchantService } from '../../services/api';
import { Search, Package, Tag, Plus, Pencil, Trash2, Image, Percent } from 'lucide-react';

const STORE_KEY = 'merchant_catalog_selected_store';

const MerchantCatalog = () => {
  const [stores, setStores] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [storesError, setStoresError] = useState(false);
  const [selectedStore, setSelectedStoreState] = useState<string>(() => sessionStorage.getItem(STORE_KEY) || '');

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '', slug: '', description: '', category_id: '', item_type: 'food_item' as 'retail_product' | 'food_item' | 'combo', base_price_amount: '', image_url: '', is_on_offer: false, offer_price_amount: ''
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoryData, setCategoryData] = useState({ name: '' });
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    name: '', slug: '', description: '', category_id: '', item_type: 'food_item' as 'retail_product' | 'food_item' | 'combo', base_price_amount: '', image_url: '', is_on_offer: false, offer_price_amount: ''
  });
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState('');
  const [editImagePreview, setEditImagePreview] = useState<string | null>(null);
  const [uploadingEditImage, setUploadingEditImage] = useState(false);

  const setSelectedStore = (id: string) => {
    setSelectedStoreState(id);
    sessionStorage.setItem(STORE_KEY, id);
  };

  const fetchCatalog = () => {
    if (!selectedStore) return;
    setCatalogLoading(true);
    MerchantService.getCatalog(selectedStore)
      .then((c) => setCatalog(Array.isArray(c) ? c : []))
      .catch(() => setCatalog([]))
      .finally(() => setCatalogLoading(false));
  };

  const fetchCategories = () => {
    if (!selectedStore) return;
    MerchantService.getCatalogCategories(selectedStore)
      .then((c) => setCategories(Array.isArray(c) ? c : []))
      .catch(() => setCategories([]));
  };

  const loadStores = () => {
    setLoading(true);
    setStoresError(false);
    MerchantService.getStores()
      .then((s) => {
        const list = Array.isArray(s) ? s : [];
        setStores(list);
        setStoresError(false);
        if (list.length > 0) {
          const saved = sessionStorage.getItem(STORE_KEY);
          const valid = saved && list.some((st: any) => st.id === saved);
          const toSelect = valid ? saved! : list[0].id;
          setSelectedStoreState(toSelect);
          sessionStorage.setItem(STORE_KEY, toSelect);
        }
      })
      .catch(() => {
        setStores([]);
        setStoresError(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStores();
  }, []);

  useEffect(() => {
    if (!selectedStore || stores.length === 0) return;
    if (!stores.some((s: any) => s.id === selectedStore)) return;
    fetchCatalog();
    fetchCategories();
  }, [selectedStore, stores]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => {
      const newData = { ...prev, [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value };
      if (name === 'name') {
        newData.slug = String(value).toLowerCase().replace(/[^\w\s-]/g, '').replace(/[\s_]+/g, '-').replace(/^-+|-+$/g, '');
      }
      return newData;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) return;
    setCreating(true);
    setError('');
    try {
      await MerchantService.createCatalogItem({
        ...formData,
        store_id: selectedStore,
        base_price_amount: parseFloat(formData.base_price_amount) || 0,
        category_id: formData.category_id || undefined,
        image_url: formData.image_url || undefined,
        is_on_offer: formData.is_on_offer,
        offer_price_amount: formData.is_on_offer && formData.offer_price_amount ? parseFloat(formData.offer_price_amount) : undefined
      });
      setShowModal(false);
      setFormData({ name: '', slug: '', description: '', category_id: '', item_type: 'food_item', base_price_amount: '', image_url: '', is_on_offer: false, offer_price_amount: '' });
      setImagePreview(null);
      fetchCatalog();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al crear producto');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) {
      alert('Selecciona una tienda primero.');
      return;
    }
    setCreatingCategory(true);
    try {
      await MerchantService.createCatalogCategory({ name: categoryData.name, store_id: selectedStore });
      fetchCategories();
      setShowCategoryModal(false);
      setCategoryData({ name: '' });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al crear categoría');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingImage(true);
    try {
      const url = await MerchantService.uploadImage(file);
      setFormData(prev => ({ ...prev, image_url: url }));
      setImagePreview(url);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al subir imagen');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleEditImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingEditImage(true);
    setEditError('');
    try {
      const url = await MerchantService.uploadImage(file);
      setEditFormData(prev => ({ ...prev, image_url: url }));
      setEditImagePreview(url);
    } catch (err: any) {
      setEditError(err.response?.data?.message || 'Error al subir imagen');
    } finally {
      setUploadingEditImage(false);
      e.target.value = '';
    }
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setEditImagePreview(item.image_url || null);
    setEditFormData({
      name: item.name || '',
      slug: item.slug || '',
      description: item.description || '',
      category_id: item.category_id || '',
      item_type: (item.item_type || 'food_item') as any,
      base_price_amount: String(Number(item.base_price_amount || 0)),
      image_url: item.image_url || '',
      is_on_offer: Boolean(item.is_on_offer),
      offer_price_amount: item.offer_price_amount != null ? String(Number(item.offer_price_amount)) : ''
    });
    setEditError('');
    setShowEditModal(true);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setEditFormData(prev => {
      const newData = { ...prev, [name]: (type as string) === 'checkbox' ? (e.target as HTMLInputElement).checked : value };
      if (name === 'name') newData.slug = String(value).toLowerCase().replace(/[^\w\s-]/g, '').replace(/[\s_]+/g, '-').replace(/^-+|-+$/g, '');
      return newData;
    });
  };

  const handleUpdateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setUpdating(true);
    setEditError('');
    try {
      await MerchantService.updateCatalogItem(editingItem.id, {
        name: editFormData.name,
        slug: editFormData.slug,
        description: editFormData.description || null,
        category_id: editFormData.category_id || null,
        item_type: editFormData.item_type,
        base_price_amount: parseFloat(editFormData.base_price_amount) || 0,
        image_url: editFormData.image_url || null,
        is_on_offer: editFormData.is_on_offer,
        offer_price_amount: editFormData.is_on_offer && editFormData.offer_price_amount ? parseFloat(editFormData.offer_price_amount) : null
      });
      setShowEditModal(false);
      setEditingItem(null);
      setEditImagePreview(null);
      fetchCatalog();
    } catch (err: any) {
      setEditError(err.response?.data?.message || 'Error al actualizar');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteItem = async (item: any) => {
    if (!window.confirm(`¿Eliminar "${item.name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await MerchantService.deleteCatalogItem(item.id);
      fetchCatalog();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al eliminar');
    }
  };

  const offers = catalog.filter((item) => item.is_on_offer);

  if (loading) return <div className="animate-fade-in"><p className="page-subtitle">Cargando tiendas...</p></div>;

  if (stores.length === 0 && !loading) {
    return (
      <div className="animate-fade-in">
        <div className="page-header">
          <h1 className="page-title">Catálogo</h1>
          <p className="page-subtitle">Productos de comida y categorías de tu tienda</p>
        </div>
        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <Package size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
          {storesError ? (
            <>
              <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Error al cargar las tiendas</p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>Verifica tu conexión e intenta de nuevo.</p>
              <button className="primary-btn" onClick={loadStores}>Reintentar</button>
            </>
          ) : (
            <>
              <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>No tienes tiendas asignadas</p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Contacta al administrador para que te asigne una tienda.</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Catálogo</h1>
          <p className="page-subtitle">Productos de comida y categorías de tu tienda</p>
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
              Agregar Producto
            </button>
          )}
        </div>
      </div>

      {/* Sección Productos en Oferta */}
      {offers.length > 0 && (
        <div className="glass-card" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Percent size={20} style={{ color: 'var(--primary)' }} />
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>Productos en oferta</h2>
          </div>
          <p style={{ margin: '0 0 1rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Estos productos aparecen en la sección de ofertas de la app de clientes.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {offers.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  gap: '1rem',
                  padding: '1rem',
                  background: 'var(--surface-hover)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  alignItems: 'center',
                }}
              >
                <div style={{ width: 64, height: 64, borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--surface-color)', flexShrink: 0 }}>
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Image size={24} style={{ color: 'var(--text-muted)' }} /></div>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{item.name}</div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {item.offer_price_amount != null && Number(item.offer_price_amount) > 0 ? (
                      <>
                        <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through', fontSize: '0.9rem' }}>S/ {Number(item.base_price_amount || 0).toFixed(2)}</span>
                        <span style={{ color: 'var(--primary)', fontWeight: 700 }}>S/ {Number(item.offer_price_amount).toFixed(2)}</span>
                      </>
                    ) : (
                      <span style={{ fontWeight: 600 }}>S/ {Number(item.base_price_amount || 0).toFixed(2)}</span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="action-btn-small" onClick={() => openEditModal(item)} title="Editar"><Pencil size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass-card table-container">
        {catalogLoading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <div className="animate-fade-in">Cargando productos...</div>
          </div>
        ) : catalog.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No hay ítems en el catálogo. Haz clic en &quot;Agregar Producto&quot; para crear tu primer producto.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Imagen</th>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {catalog.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-sm)', overflow: 'hidden', position: 'relative', background: 'var(--surface-hover)' }}>
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Image size={20} style={{ color: 'var(--text-muted)' }} />
                      </div>
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 1 }}
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                      )}
                    </div>
                  </td>
                  <td className="cell-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Package size={16} style={{ color: 'var(--primary)' }} />
                      {item.name}
                    </div>
                  </td>
                  <td>
                    {item.catalog_categories ? (
                      <span className="role-badge"><Tag size={12} style={{ marginRight: '4px' }} />{item.catalog_categories.name}</span>
                    ) : (
                      <span className="cell-muted">Sin categoría</span>
                    )}
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    {item.is_on_offer && item.offer_price_amount != null ? (
                      <span><span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', marginRight: '0.5rem' }}>S/ {Number(item.base_price_amount || 0).toFixed(2)}</span>S/ {Number(item.offer_price_amount).toFixed(2)}</span>
                    ) : (
                      <>S/ {Number(item.base_price_amount || 0).toFixed(2)}</>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <span className={`status-badge ${item.is_active ? 'active' : 'pending'}`}>{item.is_active ? 'Activo' : 'Inactivo'}</span>
                      {item.is_on_offer && <span className="role-badge" style={{ background: 'var(--primary)', color: 'white', fontSize: '0.7rem' }}><Percent size={10} style={{ marginRight: '2px' }} />Oferta</span>}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="action-btn-small" onClick={() => openEditModal(item)} title="Editar"><Pencil size={16} /></button>
                      <button className="action-btn-small" onClick={() => handleDeleteItem(item)} title="Eliminar" style={{ color: 'var(--danger)' }}><Trash2 size={16} /></button>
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
          <div className="modal-white animate-slide-up" style={{ maxWidth: '500px', width: '100%', margin: '0 auto' }} onClick={e => e.stopPropagation()}>
            <h2>Crear Producto</h2>
            {error && <div className="error-message" style={{ marginBottom: '1rem' }}>{error}</div>}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre del Producto</label>
                <input required type="text" name="name" className="form-input" value={formData.name} onChange={handleChange} />
              </div>
              <div>
                <label className="form-label">URL Slug</label>
                <input type="text" name="slug" className="form-input" value={formData.slug} onChange={handleChange} placeholder="auto-generado" />
              </div>
              <div>
                <label className="form-label">Descripción</label>
                <textarea name="description" className="form-input" rows={2} value={formData.description} onChange={handleChange} />
              </div>
              <div>
                <label className="form-label">Imagen del producto</label>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{ width: 80, height: 80, borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--surface-hover)', flexShrink: 0 }}>
                    {(imagePreview || formData.image_url) ? (
                      <img src={imagePreview || formData.image_url} alt="Vista previa" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Image size={24} style={{ color: 'var(--text-muted)' }} /></div>
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={handleImageUpload} disabled={uploadingImage} style={{ marginBottom: '0.5rem' }} />
                    {uploadingImage && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Subiendo...</span>}
                    <input type="url" name="image_url" className="form-input" value={formData.image_url} onChange={handleChange} placeholder="O pega una URL" style={{ marginTop: '0.5rem', fontSize: '0.9rem' }} />
                  </div>
                </div>
              </div>
              <div>
                <label className="form-label">Categoría
                  <button type="button" onClick={() => setShowCategoryModal(true)} style={{ marginLeft: '10px', fontSize: '0.8rem', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>+ Nueva Categoría</button>
                </label>
                <select name="category_id" className="form-input" value={formData.category_id} onChange={handleChange}>
                  <option value="">Sin categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Tipo</label>
                  <select name="item_type" className="form-input" value={formData.item_type} onChange={handleChange}>
                    <option value="food_item">Comida</option>
                    <option value="retail_product">Retail</option>
                    <option value="combo">Combo</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Precio (S/)</label>
                  <input required type="number" step="0.01" min="0" name="base_price_amount" className="form-input" value={formData.base_price_amount} onChange={handleChange} placeholder="0.00" />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="create_is_on_offer" name="is_on_offer" checked={formData.is_on_offer} onChange={handleChange} />
                <label htmlFor="create_is_on_offer" className="form-label" style={{ margin: 0 }}>Poner en oferta</label>
              </div>
              {formData.is_on_offer && (
                <div>
                  <label className="form-label">Precio oferta (S/)</label>
                  <input type="number" step="0.01" min="0" name="offer_price_amount" className="form-input" value={formData.offer_price_amount} onChange={handleChange} placeholder="Opcional" />
                </div>
              )}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowModal(false)} disabled={creating}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creating}>{creating ? 'Creando...' : 'Crear Producto'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingItem && (
        <div className="modal-backdrop" onClick={() => !updating && setShowEditModal(false)}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '500px', width: '100%', margin: '0 auto', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h2>Editar Producto</h2>
            {editError && <div className="error-message" style={{ marginBottom: '1rem' }}>{editError}</div>}
            <form onSubmit={handleUpdateItem} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre</label>
                <input required type="text" name="name" className="form-input" value={editFormData.name} onChange={handleEditChange} />
              </div>
              <div>
                <label className="form-label">URL Slug</label>
                <input type="text" name="slug" className="form-input" value={editFormData.slug} onChange={handleEditChange} />
              </div>
              <div>
                <label className="form-label">Descripción</label>
                <textarea name="description" className="form-input" rows={2} value={editFormData.description} onChange={handleEditChange} />
              </div>
              <div>
                <label className="form-label">Imagen del producto</label>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{ width: 80, height: 80, borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--surface-hover)', flexShrink: 0 }}>
                    {(editImagePreview || editFormData.image_url) ? (
                      <img src={editImagePreview || editFormData.image_url} alt="Vista previa" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Image size={24} style={{ color: 'var(--text-muted)' }} /></div>
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={handleEditImageUpload} disabled={uploadingEditImage} style={{ marginBottom: '0.5rem' }} />
                    {uploadingEditImage && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Subiendo...</span>}
                    <input type="url" name="image_url" className="form-input" value={editFormData.image_url} onChange={handleEditChange} placeholder="O pega una URL" style={{ marginTop: '0.5rem', fontSize: '0.9rem' }} />
                  </div>
                </div>
              </div>
              <div>
                <label className="form-label">Categoría</label>
                <select name="category_id" className="form-input" value={editFormData.category_id} onChange={handleEditChange}>
                  <option value="">Sin categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Tipo</label>
                  <select name="item_type" className="form-input" value={editFormData.item_type} onChange={handleEditChange}>
                    <option value="food_item">Comida</option>
                    <option value="retail_product">Retail</option>
                    <option value="combo">Combo</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Precio (S/)</label>
                  <input required type="number" step="0.01" min="0" name="base_price_amount" className="form-input" value={editFormData.base_price_amount} onChange={handleEditChange} />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="edit_is_on_offer" name="is_on_offer" checked={editFormData.is_on_offer} onChange={handleEditChange} />
                <label htmlFor="edit_is_on_offer" className="form-label" style={{ margin: 0 }}>Poner en oferta</label>
              </div>
              {editFormData.is_on_offer && (
                <div>
                  <label className="form-label">Precio oferta (S/)</label>
                  <input type="number" step="0.01" min="0" name="offer_price_amount" className="form-input" value={editFormData.offer_price_amount} onChange={handleEditChange} placeholder="Opcional" />
                </div>
              )}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowEditModal(false)} disabled={updating}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={updating}>{updating ? 'Guardando...' : 'Guardar Cambios'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCategoryModal && (
        <div className="modal-backdrop" style={{ zIndex: 1001 }} onClick={() => !creatingCategory && setShowCategoryModal(false)}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Nueva Categoría</h3>
            <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <input required type="text" name="name" placeholder="Nombre (ej: Bebidas, Entradas)" className="form-input" value={categoryData.name} onChange={(e) => setCategoryData({ name: e.target.value })} />
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowCategoryModal(false)} disabled={creatingCategory}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creatingCategory}>{creatingCategory ? 'Creando...' : 'Crear'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MerchantCatalog;
