import { Outlet } from 'react-router-dom';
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
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MerchantLayout;
