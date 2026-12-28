import axios from 'axios';

// Token storage key
const TOKEN_KEY = 'agriconnect_access_token';

// Create a centralized API client
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,

  headers: {
    Accept: 'application/json',
  },
});

// ==========================================
// TOKEN MANAGEMENT
// ==========================================

// Save authentication token
export function saveToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token);
}

// Retrieve authentication token
export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

// Remove authentication token
export function removeToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}

// Check whether a token exists
export function hasToken() {
  return Boolean(getToken());
}

// ==========================================
// REQUEST INTERCEPTOR
// ==========================================

api.interceptors.request.use(
  (config) => {
    const token = getToken();

    const publicRoutes = [
      '/auth/login',
      '/auth/register',
      '/health',
    ];

    if (token && !publicRoutes.includes(config.url)) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  }
);

// ==========================================
// RESPONSE INTERCEPTOR
// ==========================================

api.interceptors.response.use(
  (response) => {
    return response;
  },

  (error) => {
    const token = getToken();

    const requestToken =
      error.config?.headers?.Authorization;

    // Handle invalid or expired sessions
    if (
      error.response?.status === 401 &&
      token &&
      requestToken === `Bearer ${token}`
    ) {
      removeToken();

      window.dispatchEvent(
        new Event('agriconnect:session-expired')
      );
    }

    return Promise.reject(error);
  }
);

// ==========================================
// AUTHENTICATION SERVICES
// ==========================================

// Register a new user
export async function registerUser(userData) {
  const response = await api.post(
    '/auth/register',
    userData
  );

  return response.data;
}

// Login an existing user
export async function loginUser(email, password) {
  const response = await api.post('/auth/login', {
    email: email.trim(),
    password,
  });

  const data = response.data;

  if (!data.accessToken || !data.user) {
    throw new Error('Invalid login response.');
  }

  saveToken(data.accessToken);

  return data;
}

// Get current user's profile
export async function getCurrentUser() {
  const response = await api.get('/users/me');

  return response.data;
}

// Logout user
export async function logoutUser() {
  try {
    if (getToken()) {
      const response = await api.post('/auth/logout');

      return response.data;
    }
  } finally {
    removeToken();
  }
}

// ==========================================
// SYSTEM HEALTH
// ==========================================

export async function getSystemHealth() {
  const response = await api.get('/health');

  return response.data;
}

// ==========================================
// ERROR HANDLING
// ==========================================

export function getErrorMessage(error) {
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please try again.';
  }

  const message = error.response?.data?.message;

  if (Array.isArray(message)) {
    return message.join(' ');
  }

  if (typeof message === 'string' && message.trim()) {
    return message;
  }

  if (error.response?.status >= 500) {
    return 'Server error. Please try again later.';
  }

  if (axios.isAxiosError(error) && !error.response) {
    return 'Unable to connect to the server. Please check your connection.';
  }

  return (
    error.message ||
    'Something went wrong. Please try again.'
  );
}

// Export API client for other modules
export default api;