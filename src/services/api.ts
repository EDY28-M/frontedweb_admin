import axios from 'axios';

// Base API instance for consuming the NestJS microservice Backendweb
const api = axios.create({
  timeout: 15000,
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Shared helper: which area of the app a given pathname belongs to, and
// which localStorage token key that area uses. Both the axios interceptors
// below and socketService import this so admin/merchant/rider sessions can
// never pick a different token for the same route.
export type AuthArea = 'admin' | 'merchant' | 'rider';

const AREA_TOKEN_KEYS: Record<AuthArea, string> = {
  admin: 'admin_token',
  merchant: 'merchant_token',
  rider: 'rider_token',
};

export const getAreaForPath = (pathname: string): AuthArea => {
  if (pathname === '/merchant' || pathname.startsWith('/merchant/')) return 'merchant';
  if (pathname === '/rider' || pathname.startsWith('/rider/')) return 'rider';
  return 'admin';
};

export const getTokenForPath = (pathname: string): string | null => {
  const area = getAreaForPath(pathname);
  return localStorage.getItem(AREA_TOKEN_KEYS[area]);
};

// Request interceptor: selecciona el token según el contexto de la ruta actual.
// Así admin, merchant y rider pueden tener sesiones simultáneas en el mismo navegador.
api.interceptors.request.use(
  (config) => {
    const token = getTokenForPath(window.location.pathname);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: solo limpiar el token del contexto actual en 401 (no borrar los demás)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('Unauthorized access. Redirecting...');
      const area = getAreaForPath(window.location.pathname);
      const loginPath = area === 'merchant' ? '/merchant/login' : area === 'rider' ? '/rider/login' : '/login';
      if (window.location.pathname !== loginPath) {
        if (area === 'merchant') {
          localStorage.removeItem('merchant_token');
          localStorage.removeItem('merchant_user');
        } else if (area === 'rider') {
          localStorage.removeItem('rider_token');
          localStorage.removeItem('rider_user');
        } else {
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin_user');
        }
        window.location.href = loginPath;
      }
    }
    return Promise.reject(error);
  }
);

export const AuthService = {
  login: (credentials: any) => api.post('/auth/admin/login', credentials).then(res => res.data),
  merchantLogin: (credentials: any) => api.post('/auth/merchant/login', credentials).then(res => res.data),
  riderLogin: (credentials: any) => api.post('/auth/rider/login', credentials).then(res => res.data),
};

export const UsersService = {
  getAll: () => api.get('/users').then(res => res.data),
  updateStatus: (id: string, status: string) => api.patch(`/users/${id}/status`, { status }).then(res => res.data)
};

export const StoresService = {
  getAll: () => api.get('/stores').then(res => res.data),
  getOne: (id: string) => api.get(`/stores/${id}`).then(res => res.data),
  create: (data: any) => api.post('/stores', data).then(res => res.data),
  update: (id: string, data: any) => api.patch(`/stores/${id}`, data).then(res => res.data),
  getMerchants: () => api.get('/stores/options/merchants').then(res => res.data),
  getCategories: () => api.get('/stores/options/categories').then(res => res.data),
  createMerchant: (data: any) => api.post('/stores/merchants', data).then(res => res.data),
  updateMerchant: (id: string, data: any) => api.patch(`/stores/merchants/${id}`, data).then(res => res.data),
  createCategory: (data: any) => api.post('/stores/categories', data).then(res => res.data),
  updateCategory: (id: string, data: any) => api.patch(`/stores/categories/${id}`, data).then(res => res.data),
  deleteCategory: (id: string) => api.delete(`/stores/categories/${id}`).then(res => res.data),
  remove: (id: string) => api.delete(`/stores/${id}`).then(res => res.data),
};

export const CatalogService = {
  getAll: () => api.get('/catalog').then(res => res.data),
  create: (data: any) => api.post('/catalog', data).then(res => res.data),
  update: (id: string, data: any) => api.patch(`/catalog/${id}`, data).then(res => res.data),
  getCategories: (storeId: string) => api.get(`/catalog/options/categories/${storeId}`).then(res => res.data),
  createCategory: (data: any) => api.post('/catalog/categories', data).then(res => res.data),
};

export const OrdersService = {
  getAll: () => api.get('/orders').then(res => res.data),
  getOne: (id: string) => api.get(`/orders/${id}`).then(res => res.data),
  confirmCash: (id: string, paymentId: string, receivedAmount: number) =>
    api.post(`/orders/${id}/payments/${paymentId}/confirm-cash`, { received_amount: receivedAmount }).then(res => res.data),
  updateStatus: (id: string, status: string, notes?: string) =>
    api.patch(`/orders/${id}/status`, { status, ...(notes ? { notes } : {}) }).then(res => res.data),
  assignRider: (id: string, riderUserId: string) =>
    api.patch(`/orders/${id}/assign-rider`, { rider_user_id: riderUserId }).then(res => res.data),
};

export const MerchantService = {
  getOrders: () => api.get('/merchant/orders').then(res => res.data),
  getStores: () => api.get('/merchant/stores').then(res => res.data),
  updateOrderStatus: (orderId: string, status: string, notes?: string) =>
    api.patch(`/merchant/orders/${orderId}/status`, { status, ...(notes ? { notes } : {}) }).then(res => res.data),
  getCatalog: (storeId: string) => api.get(`/merchant/catalog/${storeId}`).then(res => res.data),
  getCatalogCategories: (storeId: string) => api.get(`/merchant/catalog/options/categories/${storeId}`).then(res => res.data),
  createCatalogItem: (data: any) => api.post('/merchant/catalog', data).then(res => res.data),
  updateCatalogItem: (id: string, data: any) => api.patch(`/merchant/catalog/${id}`, data).then(res => res.data),
  deleteCatalogItem: (id: string) => api.delete(`/merchant/catalog/${id}`).then(res => res.data),
  createCatalogCategory: (data: any) => api.post('/merchant/catalog/categories', data).then(res => res.data),
  getCatalogCategoriesAll: (storeId: string) => api.get(`/merchant/catalog/categories/list/${storeId}`).then(res => res.data),
  updateCatalogCategory: (id: string, data: any) => api.patch(`/merchant/catalog/categories/${id}`, data).then(res => res.data),
  deleteCatalogCategory: (id: string) => api.delete(`/merchant/catalog/categories/${id}`).then(res => res.data),
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<{ url: string }>('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(res => res.data.url);
  },
};

export const RidersService = {
  getAll: () => api.get('/riders').then(res => res.data),
  create: (data: any) => api.post('/riders', data).then(res => res.data),
  updateStatus: (id: string, status: string) => api.post(`/riders/${id}/status`, { status }).then(res => res.data),
};

// Rider self-service portal (rider_token). Distinct from RidersService,
// which is the admin roster of riders.
export const RiderPortalService = {
  updateLocation: (data: { latitude: number; longitude: number; accuracy_meters?: number; heading?: number }) =>
    api.patch('/rider/location', data).then(res => res.data),
  updateAvailability: (state: 'offline' | 'available' | 'busy') =>
    api.patch('/rider/availability', { state }).then(res => res.data),
  getAvailableOrders: () => api.get('/rider/orders/available').then(res => res.data),
  getActiveOrders: () => api.get('/rider/orders/active').then(res => res.data),
  acceptOrder: (orderId: string) => api.post(`/rider/orders/${orderId}/accept`).then(res => res.data),
  rejectOrder: (orderId: string) => api.post(`/rider/orders/${orderId}/reject`).then(res => res.data),
  updateOrderStatus: (orderId: string, status: string) =>
    api.patch(`/rider/orders/${orderId}/status`, { status }).then(res => res.data),
};

export default api;
