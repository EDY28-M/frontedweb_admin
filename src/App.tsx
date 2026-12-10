import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
import MerchantLayout from './components/merchant/MerchantLayout';
import './pages/Dashboard.css';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Users = lazy(() => import('./pages/Users'));
const Stores = lazy(() => import('./pages/Stores'));
const Products = lazy(() => import('./pages/Products'));
const Orders = lazy(() => import('./pages/Orders'));
const Riders = lazy(() => import('./pages/Riders'));
const Offers = lazy(() => import('./pages/Offers'));
const Categories = lazy(() => import('./pages/Categories'));
const Login = lazy(() => import('./pages/Login'));
const MerchantLogin = lazy(() => import('./pages/merchant/MerchantLogin'));
const MerchantDashboard = lazy(() => import('./pages/merchant/MerchantDashboard'));
const MerchantOrders = lazy(() => import('./pages/merchant/MerchantOrders'));
const MerchantCatalog = lazy(() => import('./pages/merchant/MerchantCatalog'));
const MerchantCategories = lazy(() => import('./pages/merchant/MerchantCategories'));
const RiderLogin = lazy(() => import('./pages/rider/RiderLogin'));
const RiderDashboard = lazy(() => import('./pages/rider/RiderDashboard'));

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
      <Suspense fallback={<main role="status" style={{ padding: '2rem' }}>Cargando FastGo…</main>}>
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
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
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
          <Route path="products" element={<Navigate to="/merchant/catalog" replace />} />
          <Route path="*" element={<Navigate to="/merchant/dashboard" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App;
