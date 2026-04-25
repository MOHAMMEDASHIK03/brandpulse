import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// ── Brands ───────────────────────────────────────────────
export const getBrands = () => API.get('/brands');
export const createBrand = (data) => API.post('/brands', data);
export const updateBrand = (id, data) => API.put(`/brands/${id}`, data);
export const deleteBrand = (id) => API.delete(`/brands/${id}`);

// ── Mentions ─────────────────────────────────────────────
export const getMentions = (params) => API.get('/mentions', { params });
export const getMention = (id) => API.get(`/mentions/${id}`);
export const createMention = (data) => API.post('/mentions', data);
export const updateMention = (id, data) => API.put(`/mentions/${id}`, data);
export const deleteMention = (id) => API.delete(`/mentions/${id}`);
export const bulkImport = (records) => API.post('/mentions/bulk', records);
export const exportMentions = (params) => {
  const qs = new URLSearchParams(params).toString();
  window.open(`/api/mentions/export?${qs}`, '_blank');
};

// ── Dashboard ────────────────────────────────────────────
export const getDashboard = (brandId) => API.get(`/dashboard/${brandId}`);

// ── Saved Views ──────────────────────────────────────────
export const getViews = (brandId) => API.get(`/views/${brandId}`);
export const createView = (data) => API.post('/views', data);
export const deleteView = (id) => API.delete(`/views/${id}`);

export default API;
