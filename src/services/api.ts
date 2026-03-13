import axios from 'axios';

// Base API instance for consuming the NestJS microservice Backendweb
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for attaching auth tokens if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for handling global errors (e.g. 401 Unauthorized)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('Unauthorized access. Redirecting...');
      localStorage.removeItem('admin_token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'; 
      }
    }
    return Promise.reject(error);
  }
);

export const AuthService = {
  login: (credentials: any) => api.post('/auth/admin/login', credentials).then(res => res.data)
};

export const UsersService = {
  getAll: () => api.get('/users').then(res => res.data),
  updateStatus: (id: string, status: string) => api.patch(`/users/${id}/status`, { status }).then(res => res.data)
};

export const StoresService = {
  getAll: () => api.get('/stores').then(res => res.data),
  create: (data: any) => api.post('/stores', data).then(res => res.data),
  getMerchants: () => api.get('/stores/options/merchants').then(res => res.data),
  getCategories: () => api.get('/stores/options/categories').then(res => res.data),
  createMerchant: (data: any) => api.post('/stores/merchants', data).then(res => res.data),
  createCategory: (data: any) => api.post('/stores/categories', data).then(res => res.data),
};

export const CatalogService = {
  getAll: () => api.get('/catalog').then(res => res.data),
  create: (data: any) => api.post('/catalog', data).then(res => res.data),
  getCategories: (storeId: string) => api.get(`/catalog/options/categories/${storeId}`).then(res => res.data),
  createCategory: (data: any) => api.post('/catalog/categories', data).then(res => res.data),
};

export const OrdersService = {
  getAll: () => api.get('/orders').then(res => res.data)
};

export default api;
