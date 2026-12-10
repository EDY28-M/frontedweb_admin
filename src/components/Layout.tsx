import { Outlet } from 'react-router-dom';
import { Suspense } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import './Layout.css';

const Layout = () => {
  return (
    <div className="layout-container">
      <Sidebar />
      <div className="layout-content">
        <Topbar />
        <main className="main-content">
          <Suspense fallback={<p role="status">Cargando pantalla…</p>}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  );
};

export default Layout;
