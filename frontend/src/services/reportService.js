import client from '../api/client.js';

export const reportService = {
  async annual(year) {
    const { data } = await client.get(`/reports/annual/${year}`);
    return data.data.report;
  },
  async member(memberId, year) {
    const { data } = await client.get(`/reports/member/${memberId}/${year}`);
    return data.data.report;
  },
  async monthly(year, month) {
    const { data } = await client.get(`/reports/monthly/${year}/${month}`);
    return data.data.report;
  },
};

export default reportService;
