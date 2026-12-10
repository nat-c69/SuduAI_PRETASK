<script setup>
import { computed, ref } from 'vue';
import PriorityBadge from './PriorityBadge.vue';
import StatusBadge from './StatusBadge.vue';
import { formatDate, formatOrderId, isCompletedLate, isOverdue, todayIso } from '../utils/formatters.js';
import { getStatusActionLabel, isReadOnlyStatus } from '../utils/orderStatus.js';

const props = defineProps({
  orders: { type: Array, required: true },
  meta: {
    type: Object,
    required: true,
  },
  loading: { type: Boolean, default: false },
  isUpdating: { type: Function, required: true },
});

const emit = defineEmits(['advance-status', 'change-page', 'reschedule']);

const editingOrderId = ref(null);
const draftDueDate = ref('');
const rescheduleError = ref('');

const minDueDate = computed(() => todayIso());

const rangeStart = computed(() =>
  props.meta.total === 0 ? 0 : (props.meta.page - 1) * props.meta.limit + 1,
);
const rangeEnd = computed(() => Math.min(props.meta.page * props.meta.limit, props.meta.total));

function canReschedule(order) {
  return !isReadOnlyStatus(order.status);
}

function startReschedule(order) {
  const today = todayIso();
  editingOrderId.value = order.id;
  draftDueDate.value = order.dueDate >= today ? order.dueDate : today;
  rescheduleError.value = '';
}

function cancelReschedule() {
  editingOrderId.value = null;
  draftDueDate.value = '';
  rescheduleError.value = '';
}

function saveReschedule(order) {
  if (!draftDueDate.value) {
    rescheduleError.value = 'Please select a due date.';
    return;
  }
  if (draftDueDate.value < todayIso()) {
    rescheduleError.value = 'Due date cannot be earlier than today.';
    return;
  }
  const nextDate = draftDueDate.value;
  cancelReschedule();
  emit('reschedule', { id: order.id, dueDate: nextDate });
}
</script>

<template>
  <div class="overflow-x-auto">
    <table class="min-w-full divide-y divide-slate-200 text-sm">
      <thead class="bg-slate-50">
        <tr class="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <th scope="col" class="px-4 py-3">Order ID</th>
          <th scope="col" class="px-4 py-3">Product Name</th>
          <th scope="col" class="px-4 py-3 text-right">Quantity</th>
          <th scope="col" class="px-4 py-3">AI Priority</th>
          <th scope="col" class="px-4 py-3">Status</th>
          <th scope="col" class="px-4 py-3">Due Date</th>
          <th scope="col" class="px-4 py-3 text-right">Actions</th>
        </tr>
      </thead>

      <tbody class="divide-y divide-slate-100 bg-white">
        <tr v-if="loading && orders.length === 0">
          <td colspan="7" class="px-4 py-10 text-center text-slate-500">Loading orders…</td>
        </tr>

        <tr v-else-if="orders.length === 0">
          <td colspan="7" class="px-4 py-10 text-center text-slate-500">
            No production orders found.
          </td>
        </tr>

        <tr v-for="order in orders" v-else :key="order.id" class="hover:bg-slate-50">
          <td class="whitespace-nowrap px-4 py-3 font-mono font-medium text-slate-900">
            {{ formatOrderId(order.id) }}
          </td>
          <td class="px-4 py-3 text-slate-700">{{ order.productName }}</td>
          <td class="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">
            {{ order.quantity.toLocaleString() }}
          </td>
          <td class="whitespace-nowrap px-4 py-3">
            <PriorityBadge v-if="order.priority" :priority="order.priority" />
            <span v-else class="text-xs text-slate-400">—</span>
          </td>
          <td class="whitespace-nowrap px-4 py-3">
            <StatusBadge :status="order.status" />
          </td>
          <td class="whitespace-nowrap px-4 py-3">
            <div v-if="editingOrderId === order.id" class="space-y-1">
              <div class="flex items-center gap-1.5">
                <input
                  v-model="draftDueDate"
                  type="date"
                  :min="minDueDate"
                  aria-label="New due date"
                  class="rounded border border-slate-300 px-2 py-1 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-200"
                />
                <button
                  type="button"
                  data-test="save-reschedule"
                  class="rounded bg-indigo-600 px-2 py-1 text-xs font-medium text-white hover:bg-indigo-500"
                  @click="saveReschedule(order)"
                >
                  Save
                </button>
                <button
                  type="button"
                  data-test="cancel-reschedule"
                  class="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  @click="cancelReschedule"
                >
                  Cancel
                </button>
              </div>
              <p v-if="rescheduleError" class="text-xs text-red-600">{{ rescheduleError }}</p>
            </div>
            <span
              v-else
              :class="isOverdue(order) ? 'font-medium text-red-600' : 'text-slate-700'"
              :title="
                isOverdue(order)
                  ? 'Overdue'
                  : isCompletedLate(order)
                    ? 'Completed after due date'
                    : undefined
              "
            >
              {{ formatDate(order.dueDate) }}
              <span
                v-if="isCompletedLate(order)"
                data-test="completed-late"
                class="ml-1 text-xs font-medium text-red-600"
              >
                (late)
              </span>
            </span>
          </td>
          <td class="whitespace-nowrap px-4 py-3 text-right">
            <div v-if="!isReadOnlyStatus(order.status)" class="inline-flex items-center gap-1.5">
              <button
                v-if="canReschedule(order) && editingOrderId !== order.id"
                type="button"
                data-test="open-reschedule"
                :disabled="isUpdating(order.id)"
                class="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
                @click="startReschedule(order)"
              >
                Reschedule
              </button>
              <button
                type="button"
                data-test="advance-status"
                :disabled="isUpdating(order.id)"
                class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
                @click="emit('advance-status', order)"
              >
                {{ isUpdating(order.id) ? 'Updating…' : getStatusActionLabel(order.status) }}
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
    <div
      v-if="meta.total > 0"
      class="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-xs text-slate-600"
    >
      <p>
        Showing <span class="font-medium text-slate-900">{{ rangeStart }}</span>–<span
          class="font-medium text-slate-900"
          >{{ rangeEnd }}</span
        >
        of <span class="font-medium text-slate-900">{{ meta.total.toLocaleString() }}</span> orders
      </p>

      <div class="flex items-center gap-2">
        <span class="mr-1">Page {{ meta.page }} of {{ meta.totalPages }}</span>
        <button
          type="button"
          data-test="prev-page"
          :disabled="loading || meta.page <= 1"
          class="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 shadow-sm hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          @click="emit('change-page', meta.page - 1)"
        >
          Previous
        </button>
        <button
          type="button"
          data-test="next-page"
          :disabled="loading || meta.page >= meta.totalPages"
          class="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 shadow-sm hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          @click="emit('change-page', meta.page + 1)"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>
