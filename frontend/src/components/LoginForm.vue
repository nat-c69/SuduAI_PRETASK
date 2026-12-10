<script setup>
import { reactive, ref } from 'vue';
import { useAuthStore } from '../stores/authStore.js';

const authStore = useAuthStore();
const mode = ref('login'); // 'login' | 'register'
const form = reactive({ username: '', password: '' });
const fieldErrors = ref({});
const formError = ref('');

function switchMode(nextMode) {
  mode.value = nextMode;
  fieldErrors.value = {};
  formError.value = '';
}

function validate() {
  const errors = {};
  const trimmed = form.username.trim();
  if (!trimmed) {
    errors.username = 'Username is required.';
  } else if (!/^[A-Za-z0-9_.-]{3,64}$/.test(trimmed)) {
    errors.username = 'Username must be 3–64 characters (letters, numbers, _, ., -).';
  }

  if (!form.password) {
    errors.password = 'Password is required.';
  } else if (form.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  fieldErrors.value = errors;
  return Object.keys(errors).length === 0;
}

async function handleSubmit() {
  formError.value = '';
  if (!validate()) return;

  try {
    const credentials = {
      username: form.username.trim(),
      password: form.password,
    };
    if (mode.value === 'register') {
      await authStore.register(credentials);
    } else {
      await authStore.login(credentials);
    }
    // App.vue watches authStore.isAuthenticated and loads orders automatically.
    form.password = '';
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
  <div class="mx-auto mt-12 max-w-md px-4">
    <div class="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div class="mb-5 flex rounded-md bg-slate-100 p-1 text-sm font-medium">
        <button
          type="button"
          class="flex-1 rounded py-1.5 transition-colors"
          :class="mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
          @click="switchMode('login')"
        >
          Sign In
        </button>
        <button
          type="button"
          class="flex-1 rounded py-1.5 transition-colors"
          :class="mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
          @click="switchMode('register')"
        >
          Create Account
        </button>
      </div>

      <p v-if="authStore.sessionMessage" class="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
        {{ authStore.sessionMessage }}
      </p>

      <form class="space-y-4" novalidate @submit.prevent="handleSubmit">
        <div>
          <label for="auth-username" class="block text-sm font-medium text-slate-700">Username</label>
          <input
            id="auth-username"
            v-model="form.username"
            type="text"
            autocomplete="username"
            placeholder="manager"
            :class="inputClass('username')"
          />
          <p v-if="fieldErrors.username" class="mt-1 text-xs text-red-600">{{ fieldErrors.username }}</p>
        </div>

        <div>
          <label for="auth-password" class="block text-sm font-medium text-slate-700">Password</label>
          <input
            id="auth-password"
            v-model="form.password"
            type="password"
            :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
            placeholder="••••••••"
            :class="inputClass('password')"
          />
          <p v-if="fieldErrors.password" class="mt-1 text-xs text-red-600">{{ fieldErrors.password }}</p>
        </div>

        <p v-if="formError" class="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{{ formError }}</p>

        <button
          type="submit"
          :disabled="authStore.submitting"
          class="w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{
            authStore.submitting
              ? 'Please wait…'
              : mode === 'register'
                ? 'Create Account'
                : 'Sign In'
          }}
        </button>
      </form>

      <p v-if="mode === 'login'" class="mt-4 text-center text-xs text-slate-500">
        Default seeded account: <code class="font-mono text-slate-700">manager</code> /
        <code class="font-mono text-slate-700">manager123</code>
      </p>
    </div>
  </div>
</template>
