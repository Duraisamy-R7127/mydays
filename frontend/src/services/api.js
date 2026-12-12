import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const baseURL = rawApiUrl
  ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`)
  : '/api';

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mydays_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isPinVerify = err.config?.url?.includes('/auth/pin/verify');
    if (err.response?.status === 401 && !isPinVerify) {
      localStorage.removeItem('mydays_token');
      localStorage.removeItem('mydays_user');
      if (window.location.pathname !== '/unlock') {
        window.location.href = '/unlock';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
