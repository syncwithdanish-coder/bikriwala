import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const adminToken = localStorage.getItem('bw_admin_token');
    const customerToken = localStorage.getItem('bw_customer_token');
    const token = adminToken || customerToken;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('bw_customer_token');
      localStorage.removeItem('bw_customer');
    }
    return Promise.reject(error);
  }
);

export default api;

// ── Auth ──────────────────────────────────────────────────────────
export const registerCustomer = (data: any) => api.post('/auth/register', data);
export const loginCustomer = (data: any) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');
export const updateMe = (data: any) => api.patch('/auth/me', data);
export const getMyAddresses = () => api.get('/auth/me/addresses');
export const addAddress = (data: any) => api.post('/auth/me/addresses', data);
export const deleteAddress = (id: number) => api.delete(`/auth/me/addresses/${id}`);

// ── Products ──────────────────────────────────────────────────────
export const getProducts = (params?: any) => api.get('/products', { params });
export const getProduct = (slug: string) => api.get(`/products/${slug}`);
export const createProduct = (data: any) => api.post('/products', data);
export const updateProduct = (id: number, data: any) => api.patch(`/products/${id}`, data);
export const deleteProduct = (id: number) => api.delete(`/products/${id}`);

// ── Coupons ───────────────────────────────────────────────────────
export const applyCoupon = (data: any) => api.post('/coupons/apply', data);
export const getCoupons = () => api.get('/coupons');
export const createCoupon = (data: any) => api.post('/coupons', data);
export const updateCoupon = (id: number, data: any) => api.patch(`/coupons/${id}`, data);
export const deleteCoupon = (id: number) => api.delete(`/coupons/${id}`);

// ── Orders ────────────────────────────────────────────────────────
export const checkout = (data: any) => api.post('/orders/checkout', data);
export const verifyPayment = (data: any) => api.post('/orders/verify-payment', data);
export const getOrder = (orderNumber: string) => api.get(`/orders/${orderNumber}`);
export const trackOrder = (orderNumber: string) => api.get(`/orders/track/${orderNumber}`);
export const getMyOrders = () => api.get('/orders/my');
export const getAdminOrders = (params?: any) => api.get('/orders', { params });
export const updateOrderStatus = (orderNumber: string, data: any) => api.patch(`/orders/${orderNumber}/status`, data);

// ── Admin ─────────────────────────────────────────────────────────
export const adminLogin = (data: any) => api.post('/admin/login', data);
export const adminRegister = (data: any) => api.post('/admin/register', data);
export const getAnalytics = () => api.get('/admin/analytics');
export const getCustomers = (params?: any) => api.get('/admin/customers', { params });
