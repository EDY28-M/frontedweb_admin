import { useState, useEffect } from 'react';
import { CatalogService } from '../services/api';
import { Search, Package, Tag, X } from 'lucide-react';

const Offers = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'offers'>('offers');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const catalog = await CatalogService.getAll();
        setProducts(Array.isArray(catalog) ? catalog : []);
      } catch (_) {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleOffer = async (item: any) => {
    try {
      await CatalogService.update(item.id, {
        is_on_offer: !item.is_on_offer,
      });
      setProducts((prev) =>
        prev.map((p) =>
          p.id === item.id ? { ...p, is_on_offer: !p.is_on_offer } : p
        )
      );
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al actualizar');
    }
  };

  const filtered = filter === 'offers'
    ? products.filter((p) => p.is_on_offer)
    : products;

  if (loading) {
    return (
      <div className="animate-fade-in">
        <p className="page-subtitle">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Productos en Ofertas</h1>
          <p className="page-subtitle">
            Productos marcados como oferta aparecen en la app de clientes
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div className="search-container" style={{ width: '220px' }}>
            <Search size={18} className="search-icon" />
            <input type="text" placeholder="Buscar..." className="search-input" />
          </div>
          <select
            className="form-input"
            value={filter}
            onChange={(e) => setFilter(e.target.value as 'all' | 'offers')}
            style={{ width: '180px', padding: '0.5rem 1rem' }}
          >
            <option value="offers">Solo en oferta</option>
            <option value="all">Todos los productos</option>
          </select>
        </div>
      </div>
      <div className="glass-card table-container">
        {filtered.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            {filter === 'offers'
              ? 'No hay productos en oferta. Cambia a "Todos" y marca productos como oferta.'
              : 'No hay productos. Configúralos desde Productos o desde el portal del merchant.'}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Imagen</th>
                <th>Producto</th>
                <th>Tienda</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>En oferta</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.name}
                        style={{
                          width: 48,
                          height: 48,
                          objectFit: 'cover',
                          borderRadius: 'var(--radius-sm)',
                        }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          background: 'var(--surface-hover)',
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Package size={20} style={{ color: 'var(--text-muted)' }} />
                      </div>
                    )}
                  </td>
                  <td className="cell-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Package size={16} style={{ color: 'var(--primary)' }} />
                      {p.name}
                    </div>
                  </td>
                  <td>{p.stores?.name ?? '-'}</td>
                  <td style={{ fontWeight: 600 }}>
                    S/ {Number(p.base_price_amount ?? 0).toFixed(2)}
                  </td>
                  <td>
                    <span className={`status-badge ${p.is_active ? 'active' : 'pending'}`}>
                      {p.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => toggleOffer(p)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem 1rem',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        borderRadius: 'var(--radius-full)',
                        whiteSpace: 'nowrap',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        ...(p.is_on_offer
                          ? {
                              border: '1px solid var(--border-color)',
                              background: 'var(--surface-hover)',
                              color: 'var(--text-muted)',
                            }
                          : {
                              border: 'none',
                              background: 'var(--primary)',
                              color: 'white',
                            }),
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.transform = 'scale(1.02)';
                        e.currentTarget.style.boxShadow = p.is_on_offer
                          ? '0 2px 8px rgba(0, 0, 0, 0.08)'
                          : '0 2px 12px var(--primary-glow)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {p.is_on_offer ? (
                        <>
                          <X size={16} />
                          Quitar oferta
                        </>
                      ) : (
                        <>
                          <Tag size={16} />
                          Poner en oferta
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Offers;
