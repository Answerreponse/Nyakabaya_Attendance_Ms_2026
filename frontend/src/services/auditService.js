import client from '../api/client.js';

export const auditService = {
  async list(params = {}) {
    const { data } = await client.get('/audit-logs', { params });
    return { logs: data.data.logs, actions: data.data.actions, meta: data.meta };
  },
};

export default auditService;
