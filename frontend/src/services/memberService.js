import client from '../api/client.js';

export const memberService = {
  async list(params = {}) {
    const { data } = await client.get('/members', { params });
    return { members: data.data.members, meta: data.meta };
  },
  async get(id) {
    const { data } = await client.get(`/members/${id}`);
    return data.data;
  },
  async options() {
    const { data } = await client.get('/members/options');
    return data.data.members;
  },
  async create(payload) {
    const { data } = await client.post('/members', payload);
    return data.data.member;
  },
  async update(id, payload) {
    const { data } = await client.put(`/members/${id}`, payload);
    return data.data.member;
  },
  async updateStatus(id, status) {
    const { data } = await client.patch(`/members/${id}/status`, { status });
    return data.data.member;
  },
  async remove(id) {
    const { data } = await client.delete(`/members/${id}`);
    return data.data.member;
  },
};

export default memberService;
