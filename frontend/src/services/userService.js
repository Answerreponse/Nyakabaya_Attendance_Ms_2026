import client from '../api/client.js';

export const userService = {
  async list(params = {}) {
    const { data } = await client.get('/users', { params });
    return { users: data.data.users, meta: data.meta };
  },
  async roles() {
    const { data } = await client.get('/users/roles');
    return data.data.roles;
  },
  async permissions() {
    const { data } = await client.get('/users/permissions');
    return data.data.permissions;
  },
  async create(payload) {
    const isFormData = payload instanceof FormData;
    const { data } = await client.post('/users', payload, isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined);
    return data.data.user;
  },
  async update(id, payload) {
    const isFormData = payload instanceof FormData;
    const { data } = await client.put(`/users/${id}`, payload, isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined);
    return data.data.user;
  },
  async remove(id) {
    const { data } = await client.delete(`/users/${id}`);
    return data;
  },
};

export default userService;
