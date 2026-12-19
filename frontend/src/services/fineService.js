import client from '../api/client.js';

export const fineService = {
  async list(params = {}) {
    const { data } = await client.get('/fines', { params });
    return data.data.fines;
  },
  async get(id) {
    const { data } = await client.get(`/fines/${id}`);
    return data.data.fine;
  },
  async history(id) {
    const { data } = await client.get(`/fines/${id}/history`);
    return data.data.history;
  },
  async process() {
    const { data } = await client.post('/fines/process');
    return data.data;
  },
  async reset() {
    const { data } = await client.post('/fines/reset');
    return data.data;
  },
  async confirmPayment(id, amount) {
    const { data } = await client.post(`/fines/${id}/confirm-payment`, { amount });
    return data.data;
  },
  async confirmMemberPayments(memberId) {
    const { data } = await client.post(`/fines/members/${memberId}/confirm-payment`);
    return data.data;
  },
  async reverse(id, reason) {
    const { data } = await client.post(`/fines/${id}/reverse`, { reason });
    return data.data.fine;
  },
  async reinstate(id, reason) {
    const { data } = await client.post(`/fines/${id}/reinstate`, { reason });
    return data.data.fine;
  },
};

export default fineService;
