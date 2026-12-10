import { defineStore } from 'pinia';
import { ref } from 'vue';
import { ordersApi } from '../api/ordersApi.js';
import { getNextStatus } from '../utils/orderStatus.js';

const DEFAULT_PAGE_SIZE = 20;

export const useOrdersStore = defineStore('orders', () => {
  // --- State ---
  const orders = ref([]);
  const page = ref(1);
  const limit = ref(DEFAULT_PAGE_SIZE);
  const statusFilter = ref('');
  const meta = ref({ page: 1, limit: DEFAULT_PAGE_SIZE, total: 0, totalPages: 0 });
  const loading = ref(false);
  const submitting = ref(false);
  const error = ref(null);
  const updatingIds = ref(new Set());

  const isUpdating = (id) => updatingIds.value.has(id);
  async function fetchOrders(targetPage = page.value) {
    loading.value = true;
    error.value = null;
    try {
      const result = await ordersApi.list({
        page: targetPage,
        limit: limit.value,
        status: statusFilter.value,
      });

      // If filtering or moving an item left the current page empty while earlier pages exist, step back.
      if (result.data.length === 0 && result.meta.total > 0 && targetPage > result.meta.totalPages) {
        return await fetchOrders(result.meta.totalPages);
      }

      orders.value = result.data;
      page.value = result.meta.page;
      meta.value = result.meta;
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  async function goToPage(targetPage) {
    if (loading.value || targetPage < 1 || targetPage > meta.value.totalPages) return;
    await fetchOrders(targetPage);
  }

  async function setStatusFilter(nextStatus) {
    const normalized = nextStatus === 'All' ? '' : nextStatus;
    if (statusFilter.value === normalized && page.value === 1) return;
    statusFilter.value = normalized;
    page.value = 1;
    await fetchOrders(1);
  }

  /**
   * Creates an order, then reloads the current page so server-side sorting,
   * active filters, and total count stay accurate.
   */
  async function createOrder(payload) {
    submitting.value = true;
    try {
      const created = await ordersApi.create(payload);
      await fetchOrders(page.value);
      return created;
    } finally {
      submitting.value = false;
    }
  }

  /** Moves an order forward: Pending -> In Progress -> Completed. Completed is read-only. */
  async function advanceOrderStatus(order) {
    const nextStatus = getNextStatus(order.status);
    if (!nextStatus) return;
    return updateOrderStatus(order.id, nextStatus);
  }

  async function updateOrderStatus(id, status) {
    if (updatingIds.value.has(id)) return;
    updatingIds.value.add(id);
    error.value = null;
    try {
      const updated = await ordersApi.updateStatus(id, status);
      if (statusFilter.value) {
        await fetchOrders(page.value);
      } else {
        const index = orders.value.findIndex((o) => o.id === id);
        if (index !== -1) orders.value[index] = updated;
      }
    } catch (err) {
      error.value = err.message;
    } finally {
      updatingIds.value.delete(id);
    }
  }

  /**
   * Reschedules a non-completed order's due date (>= today) and reloads
   * the current page so due-date ordering and AI priority scores stay aligned.
   */
  async function rescheduleOrder(id, dueDate) {
    if (updatingIds.value.has(id)) return;
    updatingIds.value.add(id);
    error.value = null;
    try {
      await ordersApi.reschedule(id, dueDate);
      await fetchOrders(page.value);
    } catch (err) {
      error.value = err.message;
    } finally {
      updatingIds.value.delete(id);
    }
  }

  function reset() {
    orders.value = [];
    page.value = 1;
    statusFilter.value = '';
    meta.value = { page: 1, limit: DEFAULT_PAGE_SIZE, total: 0, totalPages: 0 };
    error.value = null;
  }

  return {
    orders,
    page,
    limit,
    statusFilter,
    meta,
    loading,
    submitting,
    error,
    isUpdating,
    fetchOrders,
    goToPage,
    setStatusFilter,
    createOrder,
    advanceOrderStatus,
    updateOrderStatus,
    rescheduleOrder,
    reset,
  };
});
