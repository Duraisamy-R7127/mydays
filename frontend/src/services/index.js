import api from './api';

export const authService = {
  verifyPin: (pin) => api.post('/auth/pin/verify', { pin }),
  changePin: (data) => api.put('/auth/pin/change', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const taskService = {
  getAll: (params) => api.get('/tasks', { params }),
  getOne: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  updateStatus: (id, status) => api.patch(`/tasks/${id}/status`, { status }),
  delete: (id) => api.delete(`/tasks/${id}`),
};

export const projectService = {
  getAll: (params) => api.get('/projects', { params }),
  getOne: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  updateProgress: (id, progress) => api.patch(`/projects/${id}/progress`, { progress }),
  updateStatus: (id, status) => api.patch(`/projects/${id}/status`, { status }),
  delete: (id) => api.delete(`/projects/${id}`),
};

export const dashboardService = {
  get: () => api.get('/dashboard'),
};

export const calendarService = {
  get: (year, month) => api.get('/calendar', { params: { year, month } }),
};

export const reportService = {
  get: () => api.get('/reports'),
};

export const exportService = {
  exportTasksCSV: () => api.get('/export/tasks.csv', { responseType: 'blob' }),
  exportProjectsCSV: () => api.get('/export/projects.csv', { responseType: 'blob' }),
  exportBackup: () => api.get('/export/backup', { responseType: 'blob' }),
  importBackup: (data) => api.post('/export/import', data),
};

export const sampleService = {
  create: () => api.post('/sample'),
  delete: () => api.delete('/sample'),
};
