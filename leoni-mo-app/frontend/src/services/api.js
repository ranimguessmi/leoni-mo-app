import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

// ✅ Attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ✅ Handle errors (FIX IMPORTANT)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login');

    if (error.response?.status === 401 && !isLoginRequest) {
      console.log("⚠️ 401 Unauthorized (not login)");

      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

// ================= AUTH =================
export const authAPI = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  me: () =>
    api.get('/auth/me'),

  forgotPassword: (email) =>
    api.post('/auth/forgot-password', { email }),

  resetPassword: (email, otp, newPassword) =>
    api.post('/auth/reset-password', { email, otp, newPassword }),
};

// ================= MODE OPERATOIRE =================
export const moAPI = {
  getPostes: () => api.get('/mo/postes'),

  getReferences: () => api.get('/mo/references'),

  scanReference: (reference, poste) =>
    api.get('/mo/scan', { params: { reference, poste } }),

  getAll: (params) =>
    api.get('/mo', { params }),

  update: (id, data) =>
    api.put(`/mo/${id}`, data),

  importExcel: (formData) =>
    api.post('/mo/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  getMedia: (poste, operation) =>
    api.get('/mo/media', { params: { poste, operation } }),
};

// ================= RECLAMATIONS =================
export const reclamationAPI = {
  create: (data) => api.post('/reclamations', data),

  getAll: (params) => api.get('/reclamations', { params }),

  respond: (id, data) =>
    api.put(`/reclamations/${id}`, data),

  getStats: () =>
    api.get('/reclamations/stats'),
};

// ================= USERS =================
export const userAPI = {
  getAll: () => api.get('/users'),

  create: (data) => api.post('/users', data),

  update: (id, data) =>
    api.put(`/users/${id}`, data),

  delete: (id) =>
    api.delete(`/users/${id}`),

  getAuditLogs: (params) =>
    api.get('/audit-logs', { params }),
};

// ================= MEDIA =================
export const mediaAPI = {
  upload: (formData) =>
    api.post('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

export default api;