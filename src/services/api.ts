import axios from 'axios';

// Base API instance for consuming the NestJS microservice Backendweb
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: selecciona el token según el contexto de la ruta actual.
// Así admin y merchant pueden tener sesiones simultáneas en el mismo navegador.
api.interceptors.request.use(
  (config) => {
    const isRider = window.location.pathname.startsWith('/rider');
    const isMerchant = window.location.pathname.startsWith('/merchant');
    const token = isRider
      ? localStorage.getItem('rider_token')
      : isMerchant
      ? localStorage.getItem('merchant_token')
      : localStorage.getItem('admin_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: solo limpiar el token del contexto actual en 401 (no borrar ambos)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('Unauthorized access. Redirecting...');
      const isRider = window.location.pathname.startsWith('/rider');
      const isMerchant = window.location.pathname.startsWith('/merchant');
      if (isRider && window.location.pathname !== '/rider/login') {
        localStorage.removeItem('rider_token');
        localStorage.removeItem('rider_user');
        window.location.href = '/rider/login';
      } else if (isMerchant && window.location.pathname !== '/merchant/login') {
        localStorage.removeItem('merchant_token');
        localStorage.removeItem('merchant_user');
        window.location.href = '/merchant/login';
      } else if (!isMerchant && window.location.pathname !== '/login') {
        localStorage.removeItem('admin_token');
        window.location.href = '/login';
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
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<{ url: string }>('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(res => res.data.url);
  },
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
  update: (id: string, data: any) => api.patch(`/orders/${id}`, data).then(res => res.data),
};

export const MerchantService = {
  getOrders: () => api.get('/merchant/orders').then(res => res.data),
  getStores: () => api.get('/merchant/stores').then(res => res.data),
  updateOrderStatus: (orderId: string, status: string) => api.patch(`/merchant/orders/${orderId}/status`, { status }).then(res => res.data),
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

export const RiderPortalService = {
  getAvailableOrders: () => api.get('/riders/me/orders/available').then(res => res.data),
  getActiveOrders: () => api.get('/riders/me/orders/active').then(res => res.data),
  acceptOrder: (orderId: string) => api.post(`/riders/me/orders/${orderId}/accept`).then(res => res.data),
  rejectOrder: (orderId: string, reason?: string) =>
    api.post(`/riders/me/orders/${orderId}/reject`, { reason }).then(res => res.data),
  updateOrderStatus: (orderId: string, status: 'picked_up' | 'on_the_way' | 'delivered') =>
    api.post(`/riders/me/orders/${orderId}/status`, { status }).then(res => res.data),
};

export default api;
