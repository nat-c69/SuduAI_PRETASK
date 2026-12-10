<script setup>
import { ORDER_STATUSES } from '../utils/orderStatus.js';

defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['update:modelValue']);

const OPTIONS = [
  { label: 'All', value: '' },
  ...ORDER_STATUSES.map((status) => ({ label: status, value: status })),
];
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter orders by status">
    <span class="mr-1 text-xs font-medium text-slate-500">Status:</span>
    <button
      v-for="option in OPTIONS"
      :key="option.label"
      type="button"
      :disabled="disabled"
      :aria-pressed="modelValue === option.value"
      class="rounded-full px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
      :class="
        modelValue === option.value
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
      "
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
