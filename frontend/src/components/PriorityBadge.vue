<script setup>
import { computed } from 'vue';

const props = defineProps({
  priority: {
    type: Object,
    required: true,
  },
});

const STYLES = {
  Critical: 'bg-rose-50 text-rose-700 ring-rose-600/25',
  High: 'bg-orange-50 text-orange-700 ring-orange-600/25',
  Medium: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  Low: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

const classes = computed(() => STYLES[props.priority?.label] ?? STYLES.Low);
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
    :class="classes"
    :title="priority.reason"
  >
    <span class="tabular-nums font-semibold">{{ priority.score }}</span>
    <span aria-hidden="true">·</span>
    <span>{{ priority.label }}</span>
  </span>
</template>
