import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('kaamdo_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Auth ──
export const registerUser = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');

// ── Tasks ──
export const createTask = (data) => {
  if (data instanceof FormData) {
    return api.post('/tasks', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }
  return api.post('/tasks', data);
};
export const getTasks = (params) => api.get('/tasks', { params });
export const getTask = (id) => api.get(`/tasks/${id}`);
export const updateTaskStatus = (id, status) =>
  api.patch(`/tasks/${id}/status`, { status });

// ── Bids ──
export const placeBid = (data) => api.post('/bids', data);
export const getTaskBids = (taskId) => api.get(`/tasks/${taskId}/bids`);
export const acceptBid = (bidId) => api.patch(`/bids/${bidId}/accept`);
export const getMyBids = () => api.get('/bids/my');

// ── AI ──
export const classifyTask = (description) =>
  api.post('/ai/classify', { description });
export const estimatePrice = (category, radius_km) =>
  api.post('/ai/estimate-price', { category, radius_km });
export const matchWorkers = (task_id) =>
  api.post('/ai/match-workers', { task_id });

// ── Ratings & Profiles ──
export const searchUsers = (params) => api.get('/users/search', { params });
export const getUserProfile = (userId) => api.get(`/users/${userId}`);
export const submitRating = (data) => api.post('/ratings', data);
export const getUserRatings = (userId) => api.get(`/users/${userId}/ratings`);

// ── Favorites ──
export const getFavoriteWorkers = () => api.get('/favorites');
export const getFavoriteWorkerIds = () => api.get('/favorites/ids');
export const addFavoriteWorker = (workerId) => api.post(`/favorites/${workerId}`);
export const removeFavoriteWorker = (workerId) => api.delete(`/favorites/${workerId}`);

// ── Chatroom ──
export const getChatRooms = () => api.get('/chat/rooms');
export const getRoomMessages = (roomId) => api.get(`/chat/rooms/${roomId}/messages`);
export const sendChatMessage = (data) => api.post('/chat/messages', data);

// ── Admin ──
export const getAdminStats = () => api.get('/admin/stats');
export const getAdminUsers = () => api.get('/admin/users');
export const updateAdminUserRole = (userId, role) =>
  api.patch(`/admin/users/${userId}/role`, { role });
export const deleteAdminUser = (userId) =>
  api.delete(`/admin/users/${userId}`);
export const getAdminTasks = () => api.get('/admin/tasks');
export const deleteAdminTask = (taskId) =>
  api.delete(`/admin/tasks/${taskId}`);

export default api;
