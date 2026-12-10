<script setup>
import { computed } from 'vue';

const props = defineProps({
  status: { type: String, required: true },
});

const STYLES = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  'In Progress': 'bg-blue-50 text-blue-700 ring-blue-600/20',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

const classes = computed(() => STYLES[props.status] ?? 'bg-slate-50 text-slate-700 ring-slate-600/20');
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
    :class="classes"
  >
    {{ status }}
  </span>
</template>
