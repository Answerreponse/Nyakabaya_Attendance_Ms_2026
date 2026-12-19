import client from '../api/client.js';

export const settingsService = {
  async get() {
    const { data } = await client.get('/settings');
    return data.data.settings;
  },
  async getPublic() {
    const { data } = await client.get('/settings/public');
    return data.data.settings;
  },
  async update(settings) {
    const { data } = await client.put('/settings', { settings });
    return data.data.settings;
  },
};

export default settingsService;
