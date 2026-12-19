import client from '../api/client.js';

export const attendanceService = {
  async listSessions(params = {}) {
    const { data } = await client.get('/attendance/sessions', { params });
    return { sessions: data.data.sessions, meta: data.meta };
  },
  async createSession(payload) {
    const { data } = await client.post('/attendance/sessions', payload);
    return data.data.session;
  },
  async getSession(id) {
    const { data } = await client.get(`/attendance/sessions/${id}`);
    return data.data;
  },
  async updateSession(id, payload) {
    const { data } = await client.put(`/attendance/sessions/${id}`, payload);
    return data.data.session;
  },
  async saveRecords(id, records) {
    const { data } = await client.post(`/attendance/sessions/${id}/records`, { records });
    return data.data;
  },
  async updateRecord(recordId, payload) {
    const { data } = await client.put(`/attendance/records/${recordId}`, payload);
    return data.data;
  },
  async finalizeSession(id) {
    const { data } = await client.patch(`/attendance/sessions/${id}/finalize`);
    return data.data.session;
  },
  async reopenSession(id) {
    const { data } = await client.patch(`/attendance/sessions/${id}/reopen`);
    return data.data.session;
  },
};

export default attendanceService;
