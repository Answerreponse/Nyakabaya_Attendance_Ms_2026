import client from '../api/client.js';

export const authService = {
  async login(identifier, password) {
    const { data } = await client.post('/auth/login', { identifier, password });
    return data.data;
  },
  async me() {
    const { data } = await client.get('/auth/me');
    return data.data.user;
  },
  async ping() {
    await client.get('/auth/ping');
  },
  async logout() {
    const { data } = await client.post('/auth/logout');
    return data;
  },
  async changePassword(payload) {
    const { data } = await client.post('/auth/change-password', payload);
    return data;
  },
  async updateProfile(payload) {
    const { data } = await client.put('/auth/profile', payload);
    return data.data.user;
  },
};

export default authService;
