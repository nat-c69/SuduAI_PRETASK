import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authApi } from '../api/authApi.js';
import { setAuthToken, setOnUnauthorized } from '../api/httpClient.js';

const TOKEN_STORAGE_KEY = 'pod_auth_token';
const USER_STORAGE_KEY = 'pod_auth_user';

function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistSession(tokenValue, userValue) {
  try {
    if (tokenValue) {
      localStorage.setItem(TOKEN_STORAGE_KEY, tokenValue);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userValue));
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(readStoredToken());
  const user = ref(readStoredUser());
  const submitting = ref(false);
  const sessionMessage = ref('');

  setAuthToken(token.value);

  const isAuthenticated = computed(() => Boolean(token.value));

  function applySession(session) {
    token.value = session.token;
    user.value = session.user;
    sessionMessage.value = '';
    setAuthToken(session.token);
    persistSession(session.token, session.user);
  }

  function logout(message = '') {
    token.value = '';
    user.value = null;
    sessionMessage.value = message;
    setAuthToken('');
    persistSession('', null);
  }

  setOnUnauthorized(() => {
    logout('Your session expired. Please sign in again.');
  });

  async function login(credentials) {
    submitting.value = true;
    try {
      const session = await authApi.login(credentials);
      applySession(session);
      return session;
    } finally {
      submitting.value = false;
    }
  }

  async function register(credentials) {
    submitting.value = true;
    try {
      const session = await authApi.register(credentials);
      applySession(session);
      return session;
    } finally {
      submitting.value = false;
    }
  }

  return {
    token,
    user,
    submitting,
    sessionMessage,
    isAuthenticated,
    login,
    register,
    logout,
  };
});
