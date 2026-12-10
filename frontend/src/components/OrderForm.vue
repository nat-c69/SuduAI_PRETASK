<script setup>
import { computed, reactive, ref } from 'vue';
import { useOrdersStore } from '../stores/ordersStore.js';
import { todayIso } from '../utils/formatters.js';

const store = useOrdersStore();
const minDueDate = computed(() => todayIso());

const emptyForm = () => ({ productName: '', quantity: null, dueDate: '' });

const form = reactive(emptyForm());
const fieldErrors = ref({});
const formError = ref('');
const successMessage = ref('');

/** Client-side validation mirroring the API rules. */
function validate() {
  const errors = {};
  if (!form.productName.trim()) errors.productName = 'Product name is required.';
  else if (form.productName.trim().length > 255) errors.productName = 'Product name must be at most 255 characters.';

  if (!Number.isInteger(form.quantity) || form.quantity < 1) {
    errors.quantity = 'Quantity must be a whole number greater than 0.';
  }

  if (!form.dueDate) {
    errors.dueDate = 'Due date is required.';
  } else if (form.dueDate < todayIso()) {
    errors.dueDate = 'Due date cannot be earlier than today.';
  }

  fieldErrors.value = errors;
  return Object.keys(errors).length === 0;
}

async function handleSubmit() {
  formError.value = '';
  successMessage.value = '';
  if (!validate()) return;

  try {
    const created = await store.createOrder({
      productName: form.productName.trim(),
      quantity: form.quantity,
      dueDate: form.dueDate,
    });
    Object.assign(form, emptyForm());
    fieldErrors.value = {};
    successMessage.value = `Order for "${created.productName}" created.`;
  } catch (err) {
    fieldErrors.value = err.details ?? {};
    formError.value = err.message;
  }
}

const inputClass = (field) => [
  'mt-1 block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2',
  fieldErrors.value[field]
    ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200',
];
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="handleSubmit">
    <div>
      <label for="productName" class="block text-sm font-medium text-slate-700">Product Name</label>
      <input
        id="productName"
        v-model="form.productName"
        type="text"
        maxlength="255"
        placeholder="e.g. Steel Mounting Bracket"
        :class="inputClass('productName')"
      />
      <p v-if="fieldErrors.productName" class="mt-1 text-xs text-red-600">{{ fieldErrors.productName }}</p>
    </div>

    <div>
      <label for="quantity" class="block text-sm font-medium text-slate-700">Quantity</label>
      <input
        id="quantity"
        v-model.number="form.quantity"
        type="number"
        min="1"
        step="1"
        placeholder="e.g. 100"
        :class="inputClass('quantity')"
      />
      <p v-if="fieldErrors.quantity" class="mt-1 text-xs text-red-600">{{ fieldErrors.quantity }}</p>
    </div>

    <div>
      <label for="dueDate" class="block text-sm font-medium text-slate-700">Due Date</label>
      <input
        id="dueDate"
        v-model="form.dueDate"
        type="date"
        :min="minDueDate"
        :class="inputClass('dueDate')"
      />
      <p v-if="fieldErrors.dueDate" class="mt-1 text-xs text-red-600">{{ fieldErrors.dueDate }}</p>
    </div>

    <p v-if="formError" class="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{{ formError }}</p>
    <p v-if="successMessage" class="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
      {{ successMessage }}
    </p>

    <button
      type="submit"
      :disabled="store.submitting"
      class="w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {{ store.submitting ? 'Creating…' : 'Create Order' }}
    </button>
  </form>
</template>
