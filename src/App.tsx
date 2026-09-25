import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Stores from './pages/Stores';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Riders from './pages/Riders';
import Offers from './pages/Offers';
import Categories from './pages/Categories';
import Login from './pages/Login';
import MerchantLayout from './components/merchant/MerchantLayout';
import MerchantLogin from './pages/merchant/MerchantLogin';
import MerchantDashboard from './pages/merchant/MerchantDashboard';
import MerchantOrders from './pages/merchant/MerchantOrders';
import MerchantCatalog from './pages/merchant/MerchantCatalog';
import MerchantProducts from './pages/merchant/MerchantProducts';
import MerchantCategories from './pages/merchant/MerchantCategories';
import RiderLogin from './pages/rider/RiderLogin';
import RiderDashboard from './pages/rider/RiderDashboard';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('admin_token');
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const MerchantProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('merchant_token');
  if (!token) return <Navigate to="/merchant/login" replace />;
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('admin_token');
  if (token) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

const MerchantPublicRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('merchant_token');
  if (token) return <Navigate to="/merchant/dashboard" replace />;
  return <>{children}</>;
};

const RiderProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('rider_token');
  if (!token) return <Navigate to="/rider/login" replace />;
  return <>{children}</>;
};

const RiderPublicRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('rider_token');
  if (token) return <Navigate to="/rider" replace />;
  return <>{children}</>;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        <Route path="/merchant/login" element={
          <MerchantPublicRoute>
            <MerchantLogin />
          </MerchantPublicRoute>
        } />
        <Route path="/rider/login" element={
          <RiderPublicRoute>
            <RiderLogin />
          </RiderPublicRoute>
        } />
        <Route path="/rider" element={
          <RiderProtectedRoute>
            <RiderDashboard />
          </RiderProtectedRoute>
        } />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="stores" element={<Stores />} />
          <Route path="products" element={<Products />} />
          <Route path="offers" element={<Offers />} />
          <Route path="categories" element={<Categories />} />
          <Route path="orders" element={<Orders />} />
          <Route path="riders" element={<Riders />} />
        </Route>
        <Route path="merchant" element={
          <MerchantProtectedRoute>
            <MerchantLayout />
          </MerchantProtectedRoute>
        }>
          <Route index element={<Navigate to="/merchant/dashboard" replace />} />
          <Route path="dashboard" element={<MerchantDashboard />} />
          <Route path="orders" element={<MerchantOrders />} />
          <Route path="catalog" element={<MerchantCatalog />} />
          <Route path="categories" element={<MerchantCategories />} />
          <Route path="products" element={<MerchantProducts />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App;
