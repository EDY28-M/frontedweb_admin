import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthService } from '../services/api';
import './Login.css';

const Login = () => {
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
      const response = await AuthService.login({ email, password });
      
      // Guardar token admin sin tocar la sesión merchant
      if (response && response.access_token) {
         localStorage.setItem('admin_token', response.access_token);
         navigate('/dashboard');
      } else {
         setError('Respuesta del servidor no válida.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al iniciar sesión. Verifica tus credenciales.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="glass-card login-card animate-slide-up">
        <div className="login-header">
          <h1 className="login-title">Admin Panel</h1>
          <p className="login-subtitle">Ingresa tus credenciales para continuar</p>
        </div>
        
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <form className="login-form" onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Correo Electrónico</label>
            <input 
              id="email"
              type="email" 
              className="form-input" 
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
              autoComplete="email"
            />
          </div>
          
          <div className="form-group">
            <label className="form-label" htmlFor="password">Contraseña</label>
            <input 
              id="password"
              type="password" 
              className="form-input" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          <button 
            type="submit" 
            className="login-button"
            disabled={loading}
          >
            {loading ? 'Verificando...' : 'Iniciar Sesión'}
          </button>
          <p style={{ marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center' }}>
            <Link to="/merchant/login" style={{ color: 'var(--accent)', textDecoration: 'none' }}>¿Eres comerciante? Entra aquí</Link>
            {' · '}
            <Link to="/rider/login" style={{ color: 'var(--primary)', textDecoration: 'none' }}>¿Eres repartidor?</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
