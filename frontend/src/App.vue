<script setup>
import { watch } from 'vue';
import LoginForm from './components/LoginForm.vue';
import OrderForm from './components/OrderForm.vue';
import OrderTable from './components/OrderTable.vue';
import StatusFilterBar from './components/StatusFilterBar.vue';
import { useAuthStore } from './stores/authStore.js';
import { useOrdersStore } from './stores/ordersStore.js';

const authStore = useAuthStore();
const ordersStore = useOrdersStore();

function handleSignOut() {
  authStore.logout();
}

// Load orders whenever the user becomes authenticated (sign in, account creation,
// or page reload with a saved token) and clear them whenever the session ends
// (manual sign out or an expired token).
watch(
  () => authStore.isAuthenticated,
  (isAuthenticated) => {
    if (isAuthenticated) {
      ordersStore.fetchOrders(1);
    } else {
      ordersStore.reset();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="min-h-screen">
    <header class="border-b border-slate-200 bg-white">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <div>
          <h1 class="text-xl font-semibold text-slate-900">Production Order Dashboard</h1>
          <p class="mt-1 text-sm text-slate-500">View, create, prioritize, and update production orders.</p>
        </div>

        <div v-if="authStore.isAuthenticated" class="flex items-center gap-3">
          <span class="text-sm text-slate-600">
            Signed in as <strong class="font-semibold text-slate-900">{{ authStore.user?.username }}</strong>
          </span>
          <button
            type="button"
            class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-100"
            @click="handleSignOut"
          >
            Sign Out
          </button>
        </div>
      </div>
    </header>

    <LoginForm v-if="!authStore.isAuthenticated" />

    <main v-else class="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-3 lg:px-8">
      <section class="h-fit rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 class="mb-4 text-base font-semibold text-slate-900">New Production Order</h2>
        <OrderForm />
      </section>

      <section class="rounded-lg border border-slate-200 bg-white shadow-sm lg:col-span-2">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 class="text-base font-semibold text-slate-900">Production Orders</h2>
          <div class="flex flex-wrap items-center gap-4">
            <StatusFilterBar
              :model-value="ordersStore.statusFilter"
              :disabled="ordersStore.loading"
              @update:model-value="ordersStore.setStatusFilter"
            />
            <button
              type="button"
              :disabled="ordersStore.loading"
              class="text-sm font-medium text-indigo-600 hover:text-indigo-500 disabled:opacity-60"
              @click="ordersStore.fetchOrders()"
            >
              {{ ordersStore.loading ? 'Refreshing…' : 'Refresh' }}
            </button>
          </div>
        </div>

        <div
          v-if="ordersStore.error"
          class="mx-5 mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {{ ordersStore.error }}
        </div>

        <OrderTable
          :orders="ordersStore.orders"
          :meta="ordersStore.meta"
          :loading="ordersStore.loading"
          :is-updating="ordersStore.isUpdating"
          @advance-status="ordersStore.advanceOrderStatus"
          @change-page="ordersStore.goToPage"
          @reschedule="({ id, dueDate }) => ordersStore.rescheduleOrder(id, dueDate)"
        />
      </section>
    </main>
  </div>
</template>
