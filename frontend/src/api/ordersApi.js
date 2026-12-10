import { ApiError, request } from './httpClient.js';

export { ApiError };

const BASE_URL = '/api/orders';

export const ordersApi = {
  /**
   * @param {{ page?: number, limit?: number, status?: string }} [params]
   * @returns {Promise<{ data: Array<object>, meta: { page: number, limit: number, total: number, totalPages: number } }>}
   */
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

  /**
   * @param {{ productName: string, quantity: number, dueDate: string }} order
   */
  async create(order) {
    const payload = await request(BASE_URL, { method: 'POST', body: JSON.stringify(order) });
    return payload?.data;
  },

  /**
   * @param {number} id
   * @param {string} status
   */
  async updateStatus(id, status) {
    const payload = await request(`${BASE_URL}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return payload?.data;
  },

  /**
   * Reschedules the due date of a non-completed order.
   * @param {number} id
   * @param {string} dueDate YYYY-MM-DD (>= today)
   */
  async reschedule(id, dueDate) {
    const payload = await request(`${BASE_URL}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ dueDate }),
    });
    return payload?.data;
  },
};
