import { ApiError, request } from './httpClient.js';

export { ApiError };

const BASE_URL = '/api/orders';

export const ordersApi = {
  async list({ page = 1, limit = 20, status = '' } = {}) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status && status !== 'All') {
      params.set('status', status);
    }
    const payload = await request(`${BASE_URL}?${params}`);
    return {
      data: payload?.data ?? [],
      meta: payload?.meta ?? { page, limit, total: 0, totalPages: 0 },
    };
  },

  async create(order) {
    const payload = await request(BASE_URL, { method: 'POST', body: JSON.stringify(order) });
    return payload?.data;
  },

  async updateStatus(id, status) {
    const payload = await request(`${BASE_URL}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return payload?.data;
  },

  async reschedule(id, dueDate) {
    const payload = await request(`${BASE_URL}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ dueDate }),
    });
    return payload?.data;
  },
};
