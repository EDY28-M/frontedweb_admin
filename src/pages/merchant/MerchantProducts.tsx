import { useState, useEffect } from 'react';
import { MerchantService } from '../../services/api';
import { Search } from 'lucide-react';

const MerchantProducts = () => {
  const [stores, setStores] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string>('');

  useEffect(() => {
    MerchantService.getStores().then((s) => {
      setStores(Array.isArray(s) ? s : []);
      if (s?.length) setSelectedStore(s[0].id);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedStore) return;
    MerchantService.getCatalog(selectedStore)
      .then((c) => setProducts(Array.isArray(c) ? c : []))
      .catch(() => setProducts([]));
  }, [selectedStore]);

  if (loading) return <div className="animate-fade-in"><p className="page-subtitle">Cargando...</p></div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Productos</h1>
          <p className="page-subtitle">Productos de tu tienda</p>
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
        </div>
      </div>
      <div className="glass-card table-container">
        {products.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No hay productos. Agrégalos desde Catálogo.</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Precio</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="cell-main">{p.name}</td>
                  <td style={{ fontWeight: 600 }}>S/ {Number(p.base_price_amount ?? p.base_price ?? 0).toFixed(2)}</td>
                  <td><span className={`status-badge ${p.is_active ? 'active' : 'pending'}`}>{p.is_active ? 'Activo' : 'Inactivo'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default MerchantProducts;
