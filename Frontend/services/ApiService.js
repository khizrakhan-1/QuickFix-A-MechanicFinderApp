import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import customerAPI from './CustomerService';

const API_BASE_URL = 'http://192.168.0.108:5000';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});
api.interceptors.request.use(
  async (config) => {
    try {
      console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);

      // Skip token for certain endpoints
      const noAuthEndpoints = [
        '/api/auth/login',
        '/api/auth/register',
        '/api/auth/refresh-token',
        '/api/auth/google',
        '/api/auth/request-password-reset',
        '/api/auth/verify-password-reset-otp',
        '/api/auth/reset-password'
      ];

      if (noAuthEndpoints.some(endpoint => config.url?.includes(endpoint))) {
        return config;
      }

      // Get fresh token for every request
      const token = await AsyncStorage.getItem('@authToken');

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('Token attached to request');
      }

      const deviceId = await AsyncStorage.getItem('@deviceId');
      if (deviceId) {
        config.headers['Device-Id'] = deviceId;
      }

      // For admin endpoints, ensure we're sending proper headers
      if (config.url?.includes('/admin/')) {
        console.log('Admin endpoint detected - ensuring proper auth');
        // You might want to add additional admin-specific headers here if needed
      }

      return config;
    } catch (error) {
      console.error('Request interceptor error:', error);
      return config;
    }
  },
  (error) => {
    console.error('Request interceptor failed:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Skip refresh for these endpoints
    const noRefreshEndpoints = [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/refresh-token',
      '/api/auth/google',
      '/api/auth/request-password-reset',
      '/api/auth/verify-password-reset-otp',
      '/api/auth/reset-password'
    ];

    const shouldSkipRefresh = noRefreshEndpoints.some(endpoint =>
      originalRequest.url?.includes(endpoint)
    );

    // Check if this is an auth error and we haven't already tried to refresh
    if (error.response?.status === 401 && !originalRequest._retry && !shouldSkipRefresh) {
      originalRequest._retry = true;

      try {
        console.log('Token expired, attempting refresh...');

        const currentToken = await AsyncStorage.getItem('@authToken');
        if (!currentToken) {
          console.log('No token available for refresh');
          throw new Error('SESSION_EXPIRED');
        }

        // Use a SEPARATE axios instance for refresh to avoid interceptor loops
        const refreshApi = axios.create({
          baseURL: API_BASE_URL,
          timeout: 10000,
        });

        const refreshResponse = await refreshApi.post('/api/auth/refresh-token', {}, {
          headers: {
            'Authorization': `Bearer ${currentToken}`
          }
        });

        if (refreshResponse.data.success && refreshResponse.data.token) {
          console.log('Token refresh successful, storing new token...');

          const newToken = refreshResponse.data.token;

          // CRITICAL: Store the new token IMMEDIATELY
          await AsyncStorage.setItem('@authToken', newToken);

          // Update the original request with the new token
          originalRequest.headers.Authorization = `Bearer ${newToken}`;

          console.log('Retrying original request with new token...');

          // IMPORTANT: Use the original api instance (not a new one) to preserve interceptors
          // This ensures the admin auth middleware gets the proper token
          return api(originalRequest);
        } else {
          throw new Error('Token refresh failed - no token in response');
        }
      } catch (refreshError) {
        console.error('Refresh token failed:', refreshError);
        await AsyncStorage.multiRemove(['@authToken', '@user']);
        throw new Error('SESSION_EXPIRED');
      }
    }

    return Promise.reject(error);
  }
);
const validateToken = async () => {
  try {
    const token = await AsyncStorage.getItem('@authToken');
    if (!token) return false;

    // Simple check - you could add JWT decoding here for more validation
    return true;
  } catch (error) {
    console.error('Token validation error:', error);
    return false;
  }
};
// Generate device ID
const generateDeviceId = async () => {
  try {
    let deviceId = await AsyncStorage.getItem('@deviceId');
    if (!deviceId) {
      deviceId = `${Platform.OS}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      await AsyncStorage.setItem('@deviceId', deviceId);
      console.log(' Generated new device ID:', deviceId);
    }
    return deviceId;
  } catch (error) {
    console.error(' Error generating device ID:', error);
    return `fallback-${Date.now()}`;
  }
};

// Connection testing functions
const testBackendConnection = async () => {
  try {
    console.log(' Testing connection to:', API_BASE_URL);

    const healthResponse = await healthAPI.checkHealth();
    console.log(' Health check successful:', healthResponse.data);

    const testResponse = await healthAPI.checkTest();
    console.log(' Test endpoint successful:', testResponse.data);

    return {
      success: true,
      message: 'Connection successful',
      health: healthResponse.data,
      test: testResponse.data,
      baseUrl: API_BASE_URL
    };
  } catch (error) {
    console.error(' Connection test failed:', error);
    return {
      success: false,
      message: error.message,
      error: error.response?.data,
      baseUrl: API_BASE_URL
    };
  }
};

// Health check API
const healthAPI = {
  checkHealth: () => api.get('/api/health'),
  checkTest: () => api.get('/api/test'),
};

// Auth API Service
const authAPI = {
  // Check username availability
  checkUsername: (username) =>
    api.get(`/api/auth/check-username?username=${encodeURIComponent(username)}`),

  // Check email availability
  checkEmail: (email) =>
    api.get(`/api/auth/check-email?email=${encodeURIComponent(email)}`),

  // Send verification email
  sendVerificationEmail: (email, username) =>
    api.post('/api/auth/send-verification', { email, username }),

  // Verify email with OTP
  verifyEmail: (email, code) =>
    api.post('/api/auth/verify-email', { email, code }),

  // Register user
  register: (userData) =>
    api.post('/api/auth/register', userData),

  // Login
  login: (credentials) =>
    api.post('/api/auth/login', credentials),


  // Google Sign-In
  googleSignIn: (idToken, userType, deviceId) =>
    api.post('/api/auth/google', { token: idToken, userType, deviceId }),

  // Submit mechanic eligibility

  submitMechanicEligibility: async (formData) => {
    try {
      const token = await AsyncStorage.getItem('@authToken');

      if (!token) {
        console.error('No auth token found for eligibility submission');
        throw new Error('SESSION_EXPIRED');
      }

      const config = {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        timeout: 120000,
      };

      // Make sure we're using the main api instance with updated headers
      return await api.post('/api/auth/mechanic/eligibility', formData, config);
    } catch (error) {
      console.error('Submit eligibility error:', error);

      if (error.message === 'SESSION_EXPIRED') {
        throw new Error('SESSION_EXPIRED');
      }

      if (error.code === 'ECONNABORTED') {
        throw new Error('Upload timeout. Please check your connection and try again.');
      }

      if (error.code === 'NETWORK_ERROR') {
        throw new Error('Network connection issue. Please check your internet and try again.');
      }

      throw error;
    }
  },
  requestPasswordReset: (email) =>
    api.post('/api/auth/request-password-reset', { email }),

  // Verify password reset OTP - FIXED to include email
  verifyPasswordResetOtp: (email, code) =>
    api.post('/api/auth/verify-password-reset-otp', { email, code }),

  // Reset password with token
  resetPasswordWithToken: (resetToken, newPassword, confirmPassword) =>
    api.post('/api/auth/reset-password', { resetToken, newPassword, confirmPassword }),

  // Check mechanic status
  checkMechanicStatus: () =>
    api.get('/api/auth/mechanic/status'),

  // Logout
  logout: () =>
    api.post('/api/auth/logout'),
  //deleteAccount
  deleteAccount: (password) =>
    api.delete('/api/auth/delete-account', {
      data: { password }
    }),

  // Refresh token
  //  refreshToken: () => 
  //   api.post('/api/auth/refresh-token'),
  refreshToken: async () => {
    try {
      console.log('Attempting token refresh...');

      const currentToken = await AsyncStorage.getItem('@authToken');
      if (!currentToken) {
        throw new Error('No token available for refresh');
      }

      // Use fresh axios instance
      const refreshApi = axios.create({
        baseURL: API_BASE_URL,
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const response = await refreshApi.post('/api/auth/refresh-token', {}, {
        headers: {
          'Authorization': `Bearer ${currentToken}`
        }
      });

      if (response.data.success && response.data.token) {
        console.log('Token refresh successful');
        return {
          success: true,
          token: response.data.token
        };
      } else {
        throw new Error(response.data.message || 'Token refresh failed');
      }
    } catch (error) {
      console.error('Refresh token error:', error);
      throw error;
    }
  },
  // Google status endpoints
  getGoogleStatus: () =>
    api.get('/api/auth/google-status'),

  getGoogleStatusDetailed: () =>
    api.get('/api/auth/google-status-detailed'),

  // Admin APIs
  getAdminUsers: () =>
    api.get('/api/auth/admin/users'),

  getAdminUserById: (id) =>
    api.get(`/api/auth/admin/users/${id}`),

  getAdminUserDevices: (id) =>
    api.get(`/api/auth/admin/users/${id}/devices`),

  updateUserStatus: (id, status) =>
    api.patch(`/api/auth/admin/users/${id}/status`, { status }),

  getAdminDashboard: () =>
    api.get('/api/auth/admin/dashboard'),

  fixAdminAccounts: () =>
    api.post('/api/auth/admin/fix-admin-accounts'),

  // Profile endpoints
  getCurrentUser: () => api.get('/api/auth/me'),

  // Update profile
  updateProfile: (profileData) =>
    api.put('/api/auth/profile', profileData).catch(error => {
      console.error('Profile update API error:', error);
      throw error;
    }),

  // Upload profile image (FIXED PATH)
  uploadProfileImage: async (formData) => {
    try {
      const token = await AsyncStorage.getItem('@authToken');
      const config = {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        timeout: 30000,
      };
      return api.post('/api/auth/profile/image', formData, config);
    } catch (error) {
      console.error('Error in uploadProfileImage:', error);
      throw error;
    }
  },
  getProfileImage: () => api.get('/api/auth/profile/image'),

  changePassword: (currentPassword, newPassword) =>
    api.post('/api/auth/change-password', { currentPassword, newPassword }),

  getAdminMechanics: (status, page = 1, limit = 10) => {
    let url = `/api/auth/admin/mechanics?page=${page}&limit=${limit}`;
    if (status) {
      url += `&status=${status}`;
    }
    return api.get(url);
  },

  getAdminCustomers: (status, page = 1, limit = 10, search = '') => {
    let url = `/api/auth/admin/customers?page=${page}&limit=${limit}&_=${Date.now()}`;
    if (status) url += `&status=${status}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    return api.get(url);
  },

  getAdminCustomerById: (id) =>
    api.get(`/api/auth/admin/customers/${id}`),

  updateCustomerStatus: (id, status) =>
    api.patch(`/api/auth/admin/customers/${id}/status`, { status }),

  getAdminCustomerStats: () =>
    api.get('/api/auth/admin/customers-stats'),
  getAdminMechanicById: (id) =>
    api.get(`/api/auth/admin/mechanics/${id}`),

  updateMechanicStatus: (id, status, message = '') =>
    api.patch(`/api/auth/admin/mechanics/${id}/status`, { status, message }),

  changePassword: (currentPassword, newPassword) =>
    api.post('/api/auth/change-password', { currentPassword, newPassword }),

  rescheduleRequest: (id, newDate) => api.put(`/api/requests/${id}/reschedule`, { newDate }),
  //Get admin reports
  getAdminReports: (page = 1, limit = 10, status, mechanicId) => {
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('limit', limit);
    if (status) params.append('status', status);
    if (mechanicId) params.append('mechanicId', mechanicId);

    // ✅ Correct endpoint for your route structure
    return api.get(`/api/reports/admin/reports?${params}`);
  },

  updateReportStatus: (id, statusData) =>
    // ✅ Correct endpoint for your route structure
    api.patch(`/api/reports/admin/reports/${id}/status`, statusData),
};

const mechanicAPI = {

  createStripeAccount: (mechanicId) => api.post(`/api/mechanics/${mechanicId}/create-stripe-account`),

  getMyServices: () => api.get('/api/services/mechanic/my'),

  // Add a new service
  addService: (serviceData) => api.post('/api/services/mechanic', serviceData),

  // Update a service
  updateService: (id, serviceData) => api.put(`/api/services/mechanic/${id}`, serviceData),

  // Delete a service
  deleteService: (id) => api.delete(`/api/services/mechanic/${id}`),

  // Get incoming requests
  getIncomingRequests: () => api.get('/api/service-requests/mechanic/incoming'),

  // Accept request - REMOVE type from body
  acceptRequest: (requestId, type) =>
    api.put(`/api/service-requests/mechanic/${requestId}/accept`, { type }),

  rejectRequest: (requestId, type, reason) =>
    api.put(`/api/service-requests/mechanic/${requestId}/reject`, { type, reason }),
  // Complete request
  completeRequest: (requestId) => api.put(`/api/service-requests/mechanic/${requestId}/complete`),

  // Cancel request - FIX PATH  
  cancelRequest: (requestId) => api.put(`/api/service-requests/mechanic/${requestId}/cancel`),

  // Get service history - FIX PATH
  getServiceHistory: () => api.get('/api/service-requests/mechanic/history'),

  // Get all mechanics with filtering
  getMechanics: (status, page = 1, limit = 10, search = '') => {
    let url = `/api/mechanics?page=${page}&limit=${limit}`;
    if (status) url += `&status=${status}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    return api.get(url);
  },

  // Get mechanic by ID
  getMechanicById: (id) => api.get(`/api/mechanics/${id}`),

  // Update mechanic status
  updateMechanicStatus: (id, status, reviewNotes = '') =>
    api.patch(`/api/mechanics/${id}/status`, { status, reviewNotes }),

  // Admin endpoints
  getAdminMechanics: (status, page = 1, limit = 10, search = '') => {
    let url = `/api/auth/admin/mechanics?page=${page}&limit=${limit}`;
    if (status) url += `&status=${status}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    return api.get(url);
  },
  getMyMechanicProfile: () => api.get('/api/auth/mechanics/my-profile'),
  getAdminMechanicById: (id) => api.get(`/api/auth/admin/mechanics/${id}`),

  // Reinstate suspended mechanic
  reinstateMechanic: (id) => api.put(`/api/auth/admin/mechanics/${id}/reinstate`),
  rejectRequest: (requestId, type, reason) =>
    api.put(`/api/requests/mechanic/${requestId}/reject`, { type, reason }),
};

export { mechanicAPI };

// Utility functions
const storeAuthData = async (token, user) => {
  try {
    await AsyncStorage.setItem('@authToken', token);
    await AsyncStorage.setItem('@user', JSON.stringify(user));
    console.log(' Auth data stored successfully');
  } catch (error) {
    console.error(' Error storing auth data:', error);
  }
};

const getStoredAuthData = async () => {
  try {
    const token = await AsyncStorage.getItem('@authToken');
    const user = await AsyncStorage.getItem('@user');
    return {
      token,
      user: user ? JSON.parse(user) : null,
    };
  } catch (error) {
    console.error(' Error retrieving auth data:', error);
    return { token: null, user: null };
  }
};

const isAuthenticated = async () => {
  try {
    const token = await AsyncStorage.getItem('@authToken');
    return !!token;
  } catch (error) {
    console.error(' Error checking authentication:', error);
    return false;
  }
};

const logout = async () => {
  try {
    await AsyncStorage.removeItem('@authToken');
    await AsyncStorage.removeItem('@user');
    console.log(' Local logout successful');
    return true;
  } catch (error) {
    console.error(' Error during logout:', error);
    return false;
  }
};

// Payment APIS
const paymentAPI = {

  // Create online payment intent
  createPaymentIntent: (data) => api.post("/api/payments/intent", data),

  // Record COD payment
  createCODPayment: (data) => api.post("/api/payments/cod", data),
  
   // Update payment status (successful/failed)
  updatePaymentStatus: (paymentId, status) => 
    api.patch(`/api/payments/${paymentId}/status`, { status }),
};

export { paymentAPI };


export {
  API_BASE_URL,
  generateDeviceId,
  testBackendConnection,
  customerAPI,
  healthAPI,
  validateToken,
  authAPI,
  storeAuthData,
  getStoredAuthData,
  isAuthenticated,
  logout
};

export default api;