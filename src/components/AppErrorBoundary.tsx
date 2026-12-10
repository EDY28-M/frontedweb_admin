import { Component, type ReactNode } from 'react';

export default class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main role="alert" style={{ maxWidth: 440, margin: '15vh auto', padding: '1.5rem' }}>
      <h1>No pudimos abrir esta pantalla</h1>
      <p>Recarga FastGo. Tus pedidos guardados no se eliminan.</p>
      <button className="form-input" onClick={() => window.location.reload()}>Volver a cargar</button>
    </main>;
  }
}
