import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('inkwell_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('inkwell_token');
      localStorage.removeItem('inkwell_user');
      window.location.href = '/auth';
    }
    return Promise.reject(err);
  }
);

export default api;

// ─── Auth ──────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.put(`/auth/reset-password/${token}`, { password }),
};

// ─── Posts ─────────────────────────────────────────────────────────────────
export const postsApi = {
  feed: (params) => api.get('/posts', { params }),
  trending: () => api.get('/posts/trending'),
  myPosts: () => api.get('/posts/my'),
  bookmarks: () => api.get('/posts/bookmarks'),
  get: (id) => api.get(`/posts/${id}`),
  create: (data) => api.post('/posts', data),
  update: (id, data) => api.put(`/posts/${id}`, data),
  delete: (id) => api.delete(`/posts/${id}`),
  like: (id, body) => api.post(`/posts/${id}/like`, body || {}),
  bookmark: (id) => api.post(`/posts/${id}/bookmark`),
  report: (id, reason) => api.post(`/posts/${id}/report`, { reason }),
};

// ─── Comments ──────────────────────────────────────────────────────────────
export const commentsApi = {
  list: (postId) => api.get(`/posts/${postId}/comments`),
  create: (postId, data) => api.post(`/posts/${postId}/comments`, data),
  delete: (postId, commentId) => api.delete(`/posts/${postId}/comments/${commentId}`),
  like: (postId, commentId) => api.post(`/posts/${postId}/comments/${commentId}/like`),
};

// ─── Users ─────────────────────────────────────────────────────────────────
export const usersApi = {
  get: (id) => api.get(`/users/${id}`),
  follow: (id) => api.post(`/users/${id}/follow`),
  applyWriter: (reason) => api.post('/users/apply-writer', { reason }),
  getApplicationStatus: () => api.get('/users/application-status'),
};

// ─── Upload ────────────────────────────────────────────────────────────────
export const uploadImage = async (file) => {
  const form = new FormData();
  form.append('image', file);
  const res = await api.post('/upload/image', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.url;
};

// ─── Admin ─────────────────────────────────────────────────────────────────
export const adminApi = {
  stats: () => api.get('/admin/stats'),
  users: () => api.get('/admin/users'),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  banUser: (id) => api.put(`/admin/users/${id}/ban`),
  posts: () => api.get('/admin/posts'),
  deletePost: (id) => api.delete(`/admin/posts/${id}`),
  applications: () => api.get('/admin/applications'),
  updateApplication: (id, status) => api.put(`/admin/applications/${id}`, { status }),
  reports: () => api.get('/admin/reports'),
  updateReport: (id, status) => api.put(`/admin/reports/${id}`, { status }),
};

// ─── Notifications ──────────────────────────────────────────────────────────
export const notificationsApi = {
  list: () => api.get('/notifications'),
  unreadCount: () => api.get('/notifications/unread-count'),
  markAllRead: () => api.put('/notifications/mark-read'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
};
