import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

// Attach admin token to every request if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('admin_token');
      if (window.location.pathname.startsWith('/admin') && !window.location.pathname.endsWith('/login')) {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(error);
  }
);

// Public endpoints
export const getReports = (filter) =>
  api.get('/reports', { params: filter !== 'all' ? { filter } : {} });

export const getStats = () => api.get('/stats');

export const submitReport = (data) => api.post('/report', data);

// Admin endpoints
export const adminLogin = (credentials) => api.post('/admin/login', credentials);

export const adminGetStats = () => api.get('/admin/stats');

export const adminGetReports = (params) => api.get('/admin/reports', { params });

export const adminDeleteReport = (id) => api.delete(`/admin/report/${id}`);

export const adminGetAnalytics = (hours) => api.get('/admin/analytics', { params: { hours } });

export const adminGetBlockedIPs = () => api.get('/admin/blocked-ips');

export const adminBlockIP = (data) => api.post('/admin/block-ip', data);

export const adminUnblockIP = (ip) => api.delete(`/admin/unblock-ip/${encodeURIComponent(ip)}`);

export const adminGetSettings = () => api.get('/admin/settings');

export const adminUpdateSettings = (settings) => api.put('/admin/settings', { settings });

export default api;
