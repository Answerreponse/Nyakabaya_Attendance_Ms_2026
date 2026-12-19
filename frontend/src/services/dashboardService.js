import client from '../api/client.js';

export const dashboardService = {
  async get(year) {
    const { data } = await client.get('/dashboard', {
      params: year ? { year } : undefined,
    });
    return data.data.dashboard;
  },
};

export default dashboardService;
