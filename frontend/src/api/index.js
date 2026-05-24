import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
});

// ─── Request interceptor: attach JWT token ────────────────────────────────────
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecoshare_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor: auto-logout on 401/403 (token expired / banned) ───
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || '';

    if (
      status === 401 &&
      (message.includes('expired') || message.includes('invalid token') || message.includes('no token') || message.includes('stale'))
    ) {
      // Token is stale or invalid — clear and redirect to login
      localStorage.removeItem('ecoshare_token');
      window.location.href = '/login';
    }

    if (status === 403 && message.includes('suspended')) {
      // Account banned
      localStorage.removeItem('ecoshare_token');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const registerUser = (data) => API.post('/auth/register', data);
export const loginUser = (data) => API.post('/auth/login', data);
export const getMe = () => API.get('/auth/me');

// ─── Rides ────────────────────────────────────────────────────────────────────
export const getAllRides = (params) => API.get('/rides', { params });
export const getMyRides = (params) => API.get('/rides/my', { params });
export const getJoinedRides = () => API.get('/rides/joined');
export const getRideById = (id) => API.get(`/rides/${id}`);
export const createRide = (data) => API.post('/rides/create', data);
export const joinRide = (id) => API.post(`/rides/${id}/join`);
export const leaveRide = (id) => API.post(`/rides/${id}/leave`);
export const cancelRide = (id) => API.post(`/rides/${id}/cancel`);
export const completeRide = (id) => API.patch(`/rides/${id}/complete`);

// ─── Admin ────────────────────────────────────────────────────────────────────
export const adminGetUsers = (params) => API.get('/admin/users', { params });
export const adminGetRides = (params) => API.get('/admin/rides', { params });
export const adminGetStats = () => API.get('/admin/stats');
export const adminDeleteRide = (id) => API.delete(`/admin/rides/${id}`);
export const adminDeleteUser = (id) => API.delete(`/admin/users/${id}`);
export const adminBanUser = (id) => API.patch(`/admin/users/${id}/ban`);
export const adminChangeRole = (id, role) => API.patch(`/admin/users/${id}/role`, { role });

export default API;
