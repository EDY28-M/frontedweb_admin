import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthService } from '../../services/api';
import '../Login.css';

const RiderLogin = () => {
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
      const res = await AuthService.riderLogin({ email, password });
      if (res?.access_token) {
        localStorage.setItem('rider_token', res.access_token);
        localStorage.setItem('rider_user', JSON.stringify(res.user));
        navigate('/rider');
      } else {
        setError('Respuesta inválida del servidor.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Credenciales incorrectas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="glass-card login-card animate-slide-up">
        <div className="login-header">
          <h1 className="login-title">Portal Repartidor</h1>
          <p className="login-subtitle">Acepta pedidos y actualiza su estado en tiempo real</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form className="login-form" onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label" htmlFor="rider-email">Correo Electrónico</label>
            <input
              id="rider-email"
              type="email"
              className="form-input"
              placeholder="rider@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              disabled={loading}
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rider-password">Contraseña</label>
            <input
              id="rider-password"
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
            <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none' }}>
              Ir a admin
            </Link>
            {' · '}
            <Link to="/merchant/login" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
              Ir a comerciante
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default RiderLogin;
