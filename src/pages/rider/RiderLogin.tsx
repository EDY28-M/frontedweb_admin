import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthService } from '../../services/api';
import { loginError } from '../../utils/loginError';
import { Eye, EyeOff } from 'lucide-react';
import '../Login.css';

const RiderLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
            <div style={{ position: 'relative' }}>
              <input
                id="rider-password"
                type={showPassword ? "text" : "password"}
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                disabled={loading}
                autoComplete="current-password"
                style={{ paddingRight: '40px' }}
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Verificando...' : 'Iniciar Sesión'}
          </button>

          <p style={{ marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center' }}>
            <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none' }}>
              Ir a admin
            </Link>
            {' · '}
            <Link to="/merchant/login" style={{ color: 'var(--accent-text)', textDecoration: 'none' }}>
              Ir a comerciante
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default RiderLogin;
