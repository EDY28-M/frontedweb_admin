import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthService } from '../../services/api';
import { loginError } from '../../utils/loginError';
import '../Login.css';

const MerchantLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await AuthService.merchantLogin({ email, password });
      if (res?.access_token) {
        // Guardar token merchant sin tocar la sesión admin
        localStorage.setItem('merchant_token', res.access_token);
        if (res.user) {
          localStorage.setItem('merchant_user', JSON.stringify(res.user));
        }
        navigate('/merchant/dashboard');
      } else {
        setError('Respuesta inválida del servidor.');
      }
    } catch (err: unknown) {
      setError(loginError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-brand animate-fade-in">
        <img src="/brand/fastgo_f_white.png" alt="FastGo" />
      </div>
      <div className="glass-card login-card animate-slide-up">
        <div className="login-header">
          <h1 className="login-title">Portal Comerciante</h1>
          <p className="login-subtitle">Gestiona tu tienda, pedidos y catálogo</p>
        </div>
        {error && <div className="error-message">{error}</div>}
        <form className="login-form" onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label" htmlFor="merchant-email">Correo Electrónico</label>
            <input
              id="merchant-email"
              type="email"
              className="form-input"
              placeholder="tu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              disabled={loading}
              autoComplete="email"
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="merchant-password">Contraseña</label>
            <input
              id="merchant-password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              disabled={loading}
              autoComplete="current-password"
            />
          </div>
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Verificando...' : 'Iniciar Sesión'}
          </button>
          <p style={{ marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center' }}>
            <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none' }}>¿Eres administrador?</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default MerchantLogin;
