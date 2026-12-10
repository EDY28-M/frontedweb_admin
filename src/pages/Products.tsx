import { useState, useEffect } from 'react';
import { CatalogService, StoresService } from '../services/api';
import { Search, Tag, Package } from 'lucide-react';

const Products = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '', slug: '', description: '', store_id: '', category_id: '', item_type: 'retail_product', base_price_amount: ''
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Sub-modal states
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoryData, setCategoryData] = useState({ name: '' });
  const [creatingCategory, setCreatingCategory] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const data = await CatalogService.getAll();
      setProducts(data);
      
      const storesData = await StoresService.getAll();
      setStores(storesData);
    } catch (error) {
      console.error("Failed to fetch products", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStoreChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const storeId = e.target.value;
    setFormData({ ...formData, store_id: storeId, category_id: '' });
    if (storeId) {
      try {
        const cats = await CatalogService.getCategories(storeId);
        setCategories(cats);
      } catch (err) {
        console.error('Failed to fetch categories', err);
        setCategories([]);
      }
    } else {
      setCategories([]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      
      if (name === 'name') {
        newData.slug = value
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/[\s_]+/g, '-')
          .replace(/^-+|-+$/g, '');
      }
      
      return newData;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    
    try {
      const submitData: any = {
        ...formData,
        base_price_amount: parseFloat(formData.base_price_amount)
      };
      // If Category ID is empty, set it to undefined/null instead of passing empty string
      if (!submitData.category_id) { submitData.category_id = undefined; }
      
      await CatalogService.create(submitData);
      setShowModal(false);
      setFormData({ name: '', slug: '', description: '', store_id: '', category_id: '', item_type: 'retail_product', base_price_amount: '' });
      fetchProducts(); // Refresh list
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error occurred while creating the product');
    } finally {
      setCreating(false);
    }
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCategoryData({ ...categoryData, [e.target.name]: e.target.value });
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.store_id) {
      alert('Debes seleccionar una tienda primero.');
      return;
    }
    setCreatingCategory(true);
    try {
      const dataToSubmit = {
        ...categoryData,
        store_id: formData.store_id
      };
      const newCategory = await CatalogService.createCategory(dataToSubmit);
      const updatedCats = await CatalogService.getCategories(formData.store_id);
      setCategories(updatedCats);
      setFormData({ ...formData, category_id: newCategory.id });
      setShowCategoryModal(false);
      setCategoryData({ name: '' });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error creating category');
    } finally {
      setCreatingCategory(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Catálogo de Productos</h1>
          <p className="page-subtitle">Repositorio global para todos los artículos de las tiendas.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="search-container" style={{ width: '250px' }}>
            <Search size={18} className="search-icon" />
            <input type="text" placeholder="Buscar productos..." className="search-input" />
          </div>
          <button className="primary-btn glass" onClick={() => setShowModal(true)}>
            Agregar Producto
          </button>
        </div>
      </div>
      
      <div className="glass-card table-container">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando catálogo...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID Artículo</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Tienda</th>
                <th>Precio</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {products.map(item => (
                <tr key={item.id}>
                  <td className="cell-id">{item.id.substring(0,8)}...</td>
                  <td className="cell-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Package size={16} className="text-primary" />
                      {item.name}
                    </div>
                  </td>
                  <td>
                    {item.catalog_categories ? (
                       <span className="role-badge" style={{display: 'flex', alignItems: 'center', gap: '4px'}}>
                         <Tag size={12}/> {item.catalog_categories.name}
                       </span>
                    ) : (
                       <span className="cell-muted">Uncategorized</span>
                    )}
                  </td>
                  <td>
                    {item.stores ? (
                       <span style={{fontWeight: 500}}>{item.stores.name}</span>
                    ) : (
                       <span className="cell-muted">-</span>
                    )}
                  </td>
                  <td style={{fontWeight: 600}}>S/ {Number(item.base_price_amount ?? 0).toFixed(2)}</td>
                  <td>
                    <span className={`status-badge ${item.is_active ? 'active' : 'pending'}`}>
                       {item.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)'}}>
                    No products found in the database.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-white animate-slide-up" style={{ maxWidth: '500px', width: '100%', margin: '0 auto' }}>
            <h2>Crear Nuevo Producto</h2>
            {error && <div className="error-message" style={{ marginBottom: '1rem' }}>{error}</div>}
            
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Nombre del Producto</label>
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Precio Base</label>
                  <input required type="number" step="0.01" min="0" name="base_price_amount" className="form-input" value={formData.base_price_amount} onChange={handleChange} />
                </div>
                <div>
                  <label className="form-label">Tipo de Artículo</label>
                  <select required name="item_type" className="form-input" value={formData.item_type} onChange={handleChange}>
                    <option value="retail_product">Producto Retail</option>
                    <option value="food_item">Comida/Platillo</option>
                    <option value="combo">Combo/Promoción</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Tienda</label>
                <select required name="store_id" className="form-input" value={formData.store_id} onChange={handleStoreChange}>
                  <option value="">Selecciona Tienda...</option>
                  {stores.map(s => (
                    <option key={s.id} value={s.id}>{s.name || s.id.substring(0,8)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Categoría de Catálogo
                  {formData.store_id && (
                    <button type="button" onClick={() => setShowCategoryModal(true)} style={{marginLeft: '10px', fontSize: '0.8rem', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0}}>+ Nueva Categoría</button>
                  )}
                </label>
                <select name="category_id" className="form-input" value={formData.category_id} onChange={handleChange} disabled={!formData.store_id || categories.length === 0}>
                  <option value="">Sin Categoría</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowModal(false)} disabled={creating}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creating}>
                  {creating ? 'Creando...' : 'Crear Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sub-modal para Crear Categoría de Catálogo */}
      {showCategoryModal && (
        <div className="modal-backdrop" style={{ zIndex: 1000 }}>
          <div className="modal-white animate-slide-up" style={{ maxWidth: '400px', width: '100%', margin: '0 auto', boxShadow: 'var(--shadow-lg)' }}>
            <h3 style={{marginTop: 0, marginBottom: '1rem'}}>Crear Categoría de Catálogo</h3>
            <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <input required type="text" name="name" placeholder="Nombre (ej: Bebidas)" className="form-input" value={categoryData.name} onChange={handleCategoryChange} />
              
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="action-btn" style={{ flex: 1 }} onClick={() => setShowCategoryModal(false)} disabled={creatingCategory}>Cancelar</button>
                <button type="submit" className="primary-btn" style={{ flex: 1 }} disabled={creatingCategory}>{creatingCategory ? 'Guardando...' : 'Guardar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default Products;
