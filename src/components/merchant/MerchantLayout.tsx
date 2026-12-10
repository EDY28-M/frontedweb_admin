import { Outlet } from 'react-router-dom';
import { Suspense } from 'react';
import MerchantSidebar from './MerchantSidebar';
import MerchantTopbar from './MerchantTopbar';
import '../Layout.css';

const MerchantLayout = () => {
  return (
    <div className="layout-container">
      <MerchantSidebar />
      <div className="layout-content">
        <MerchantTopbar />
        <main className="main-content">
          <Suspense fallback={<p role="status">Cargando pantalla…</p>}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  );
};

export default MerchantLayout;
