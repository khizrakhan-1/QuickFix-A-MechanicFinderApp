import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Create a properly configured axios instance
const createAdminApi = () => {
  const getBaseUrl = () => {
    if (__DEV__) {
      return Platform.OS === 'android' 
        ? 'http://10.0.2.2:5000/api'
        : 'http://localhost:5000/api';
    }
    return 'https://your-production-api.com/api/admin';
  };

  const instance = axios.create({
    baseURL: getBaseUrl(),
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Admin-Request': 'true'
    }
  });

  // Request interceptor
  instance.interceptors.request.use(async (config) => {
    try {
      const token = await AsyncStorage.getItem('@adminAuthToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn('Failed to get admin auth token:', error);
    }
    return config;
  });

  // Response interceptor
  instance.interceptors.response.use(
    response => response,
    error => {
      if (error.response) {
        switch (error.response.status) {
          case 401:
            AsyncStorage.removeItem('@adminAuthToken');
            break;
          case 403:
            error.message = 'Insufficient admin privileges';
            break;
          default:
            error.message = error.response.data?.message || error.message;
        }
      }
      return Promise.reject(error);
    }
  );

  return instance;
};

const adminApi = createAdminApi();

const AdminAuthService = {
  adminLogin: async (credentials) => {
    try {
      if (!credentials?.email || !credentials?.password) {
        throw new Error('Email and password are required');
      }

      const { data } = await adminApi.post('/login', {
        email: credentials.email.trim(),
        password: credentials.password.trim(),
        ...(credentials.twoFactorCode && { twoFactorCode: credentials.twoFactorCode }),
        ...(credentials.deviceId && { deviceId: credentials.deviceId })
      });

      if (data.token) {
        await AsyncStorage.setItem('@adminAuthToken', data.token);
      }
      
      return data;
    } catch (error) {
      throw new Error(error.message || 'Admin login failed');
    }
  },

  requestAdminPasswordReset: async (email) => {
    try {
      const { data } = await api.post('/admin/request-password-reset', { email });
      return data;
    } catch (error) {
      throw new Error(error.message || 'Failed to request admin password reset');
    }
  },

  resetAdminPassword: async (email, newPassword, otp) => {
    try {
      const { data } = await adminApi.post('/reset-password', {
        email,
        newPassword,
        otp
      });
      return data;
    } catch (error) {
      throw new Error(error.message || 'Failed to reset password');
    }
  },

  getAdminToken: async () => {
    try {
      return await AsyncStorage.getItem('@adminAuthToken');
    } catch (error) {
      console.error('Failed to get admin token:', error);
      return null;
    }
  },

  adminLogout: async () => {
    try {
      await adminApi.post('/logout');
      await AsyncStorage.removeItem('@adminAuthToken');
      return true;
    } catch (error) {
      console.error('Failed to logout admin:', error);
      return false;
    }
  },

  validateAdminSession: async () => {
    try {
      const { data } = await adminApi.get('/validate-session');
      return data;
    } catch (error) {
      throw new Error('Admin session validation failed');
    }
  }
};

export default AdminAuthService;