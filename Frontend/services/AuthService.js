// // services/AuthService.js
// import axios from 'axios';
// import { Platform } from 'react-native';
// import AsyncStorage from '@react-native-async-storage/async-storage';

// // Debug mode - set to false in production
// const DEBUG = true;

// // Base URL configuration - UPDATE THIS WITH YOUR ACTUAL BACKEND URL
// const getBaseUrl = () => {
//   if (__DEV__) {
//     // For Android emulator to connect to localhost on your machine:
//     // Use 'http://10.0.2.2:5000/api' for Android emulator
//     // Use 'http://localhost:5000/api' for iOS simulator or real device with network access
//     return Platform.OS === 'android' 
//       ? 'http://10.0.2.2:5000/api' 
//       : 'http://localhost:5000/api';
//   }
//   return 'https://your-production-api.com/api'; // Production URL
// };

// const BASE_URL = getBaseUrl();

// // Create axios instance with proper configuration
// const api = axios.create({
//   baseURL: BASE_URL,
//   headers: { 
//     'Content-Type': 'application/json',
//     'Accept': 'application/json'
//   },
//   timeout: 15000,
// });

// // Request interceptor for auth tokens
// api.interceptors.request.use(async (config) => {
//   try {
//     if (DEBUG) console.log('API Request:', config.method?.toUpperCase(), config.url);
    
//     // Get auth token
//     const token = await AsyncStorage.getItem('@authToken');
    
//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`;
//       if (DEBUG) console.log('Using token:', token.substring(0, 20) + '...');
//     }
//     return config;
//   } catch (error) {
//     if (DEBUG) console.error('Request interceptor error:', error);
//     return Promise.reject(error);
//   }
// }, (error) => Promise.reject(error));

// // Response interceptor for token refresh and errors
// api.interceptors.response.use(
//   (response) => {
//     if (DEBUG) console.log('API Response:', response.status, response.config.url);
//     return response;
//   },
//   async (error) => {
//     const originalRequest = error.config;
    
//     if (DEBUG) console.error('API Error:', error.response?.status, error.config?.url, error.message);

//     // Handle specific error cases
//     if (error.response?.status === 401) {
//       // Clear tokens on unauthorized
//       await AsyncStorage.multiRemove(['@authToken', '@refreshToken', '@user']);
//       throw new Error('Session expired. Please login again.');
//     }

//     // Custom error messages
//     const errorMap = {
//       400: error.response?.data?.message || 'Invalid request',
//       401: 'Unauthorized access',
//       403: 'You are not authorized',
//       404: 'Resource not found',
//       422: error.response?.data?.message || 'Validation failed',
//       429: 'Too many attempts. Please try again later.',
//       500: 'Server error'
//     };
    
//     throw new Error(errorMap[error.response?.status] || 
//                    (error.code === 'ECONNABORTED' ? 'Request timeout' : 'Network error'));
//   }
// );

// // Store auth data utility
// const storeAuthData = async (data) => {
//   try {
//     if (DEBUG) console.log('Storing auth data');
    
//     await AsyncStorage.multiSet([
//       ['@authToken', data.token],
//       ['@user', JSON.stringify(data.data.user)] // Fixed to match your backend response structure
//     ]);
    
//     if (DEBUG) console.log('Auth data stored successfully');
//   } catch (error) {
//     if (DEBUG) console.error('Failed to store auth data:', error);
//     throw error;
//   }
// };

// // Main AuthService export
// const AuthService = {
//   // ========================
//   // TESTING & DEBUG UTILITIES
//   // ========================
//   getBaseUrl: () => BASE_URL,
//   clearAllAuthData: async () => {
//     try {
//       await AsyncStorage.multiRemove(['@authToken', '@user']);
//       if (DEBUG) console.log('Cleared all auth data');
//       return true;
//     } catch (error) {
//       if (DEBUG) console.error('Failed to clear auth data:', error);
//       return false;
//     }
//   },
  
//   // ========================
//   // USER REGISTRATION & VERIFICATION
//   // ========================
//   checkUsername: async (username) => {
//     if (DEBUG) console.log('Checking username availability:', username);
//     const { data } = await api.get(`/auth/check-username?username=${encodeURIComponent(username)}`);
//     return data;
//   },

//   checkEmail: async (email) => {
//     if (DEBUG) console.log('Checking email availability:', email);
//     const { data } = await api.get(`/auth/check-email?email=${encodeURIComponent(email)}`);
//     return data;
//   },

//   sendVerificationEmail: async (email) => {
//     if (DEBUG) console.log('Sending verification email to:', email);
//     const { data } = await api.post('/auth/send-verification-email', { email });
//     return data;
//   },

//   verifyEmail: async (email, code) => {
//     if (DEBUG) console.log('Verifying email with OTP:', code.substring(0, 3) + '...');
//     const { data } = await api.post('/auth/verify-email', { email, code });
//     return data;
//   },

//   register: async (userData) => {
//     if (DEBUG) console.log('Registering new user:', userData.email);
//     const { data } = await api.post('/auth/register', userData);
    
//     if (data.token) {
//       await storeAuthData(data);
//     }
    
//     return data;
//   },

//   // ========================
//   // LOGIN & AUTHENTICATION
//   // ========================
//   login: async (emailOrUsername, password, userType, rememberMe = false) => {
//     if (DEBUG) console.log('Login attempt:', { emailOrUsername, userType });
    
//     const { data } = await api.post('/auth/login', {
//       emailOrUsername, 
//       password, 
//       userType,
//       rememberMe
//     });
    
//     await storeAuthData(data);
//     return data;
//   },

//   googleLogin: async (idToken, userType, deviceInfo = {}) => {
//     if (DEBUG) console.log('Google login attempt:', userType);
    
//     const { data } = await api.post('/auth/google-login', { 
//       token: idToken,
//       userType: userType || 'customer',
//       deviceInfo
//     });
    
//     await storeAuthData(data);
//     return data;
//   },

//   // ========================
//   // PASSWORD MANAGEMENT
//   // ========================
//   requestPasswordReset: async (email, recaptchaToken, method = 'email') => {
//     if (DEBUG) console.log('Requesting password reset for:', email);
//     const { data } = await api.post('/auth/request-password-reset', {
//       email, 
//       recaptchaToken, 
//       method
//     });
//     return data;
//   },

//   resetPassword: async (email, code, newPassword, recaptchaToken) => {
//     if (DEBUG) console.log('Resetting password for:', email);
//     const { data } = await api.post('/auth/reset-password', {
//       email,
//       code,
//       newPassword,
//       recaptchaToken
//     });
//     return data;
//   },

//   // ========================
//   // MECHANIC SERVICES
//   // ========================
//   submitMechanicEligibility: async (formData) => {
//     if (DEBUG) console.log('Submitting mechanic application');
//     const { data } = await api.post('/auth/submit-mechanic-eligibility', formData);
//     return data;
//   },

//   checkMechanicStatus: async () => {
//     if (DEBUG) console.log('Checking mechanic status');
//     const { data } = await api.get('/auth/check-mechanic-status');
//     return data;
//   },

//   // ========================
//   // ADMIN SERVICES
//   // ========================
//   adminLogin: async (username, password) => {
//     if (DEBUG) console.log('Admin login attempt:', username);
//     const { data } = await api.post('/auth/admin-login', { username, password });
    
//     if (data.token) {
//       await storeAuthData(data);
//     }
    
//     return data;
//   },

//   // ========================
//   // SESSION MANAGEMENT
//   // ========================
//   logout: async () => {
//     if (DEBUG) console.log('Logging out');
    
//     try {
//       await api.post('/auth/logout');
//     } catch (error) {
//       if (DEBUG) console.log('Backend logout failed, proceeding with local logout');
//     }
    
//     await AsyncStorage.multiRemove(['@authToken', '@user']);
//     return { success: true };
//   },

//   // ========================
//   // USER PROFILE
//   // ========================
//   getCurrentUser: async () => {
//     if (DEBUG) console.log('Getting current user');
//     const { data } = await api.get('/auth/me');
//     return data;
//   }
// };

// export default AuthService;

import { authAPI, storeAuthData, getStoredAuthData, logout, createMechanicFormData } from './ApiService';

// Debug mode
const DEBUG = true;

class AuthService {
  // ========================
  // USER AUTHENTICATION
  // ========================

  async login(emailOrUsername, password, userType, rememberMe = false, deviceId = null) {
    try {
      if (DEBUG) console.log('Login attempt:', { emailOrUsername, userType });

      const response = await authAPI.login({
        emailOrUsername,
        password,
        userType,
        rememberMe,
        deviceId
      });
      
      if (response.data.success) {
        await storeAuthData(response.data.token, response.data.data.user);
        if (DEBUG) console.log('Login successful');
        return response.data;
      }
      
      throw new Error(response.data.message || 'Login failed');
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Login failed';
      if (DEBUG) console.error('Login error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  async register(userData) {
    try {
      if (DEBUG) console.log('Registration attempt:', userData.email);

      const response = await authAPI.register(userData);
      
      if (response.data.success) {
        await storeAuthData(response.data.token, response.data.data.user);
        if (DEBUG) console.log('Registration successful');
        return response.data;
      }
      
      throw new Error(response.data.message || 'Registration failed');
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Registration failed';
      if (DEBUG) console.error('Registration error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  async googleSignIn(googleToken, userType, deviceId = null) {
    try {
      if (DEBUG) console.log('Google sign-in attempt:', userType);

      const response = await authAPI.googleSignIn(googleToken, userType, deviceId);
      
      if (response.data.success) {
        await storeAuthData(response.data.token, response.data.data.user);
        if (DEBUG) console.log('Google sign-in successful');
        return response.data;
      }
      
      throw new Error(response.data.message || 'Google sign-in failed');
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Google sign-in failed';
      if (DEBUG) console.error('Google sign-in error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  // ========================
  // VERIFICATION & CHECKS
  // ========================

  async checkUsername(username) {
    try {
      if (DEBUG) console.log('Checking username:', username);
      
      const response = await authAPI.checkUsername(username);
      if (DEBUG) console.log('Username check result:', response.data);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Username check failed';
      if (DEBUG) console.error('Username check error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  async checkEmail(email) {
    try {
      if (DEBUG) console.log('Checking email:', email);
      
      const response = await authAPI.checkEmail(email);
      if (DEBUG) console.log('Email check result:', response.data);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Email check failed';
      if (DEBUG) console.error('Email check error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  async sendVerificationEmail(email) {
    try {
      if (DEBUG) console.log('Sending verification email to:', email);
      
      const response = await authAPI.sendVerificationEmail(email);
      if (DEBUG) console.log('Verification email sent');
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to send verification email';
      if (DEBUG) console.error('Verification email error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  async verifyEmail(email, code) {
    try {
      if (DEBUG) console.log('Verifying email with code:', code.substring(0, 3) + '...');
      
      const response = await authAPI.verifyEmail(email, code);
      
      if (response.data.success) {
        await storeAuthData(response.data.token, response.data.data.user);
        if (DEBUG) console.log('Email verification successful');
        return response.data;
      }
      
      throw new Error(response.data.message || 'Email verification failed');
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Email verification failed';
      if (DEBUG) console.error('Email verification error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  // ========================
  // PASSWORD MANAGEMENT
  // ========================

  async requestPasswordReset(email, recaptchaToken) {
    try {
      if (DEBUG) console.log('Requesting password reset for:', email);
      
      const response = await authAPI.requestPasswordReset(email, recaptchaToken);
      if (DEBUG) console.log('Password reset request sent');
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Password reset request failed';
      if (DEBUG) console.error('Password reset request error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  async resetPassword(email, code, newPassword, recaptchaToken) {
    try {
      if (DEBUG) console.log('Resetting password for:', email);
      
      const response = await authAPI.resetPassword(email, code, newPassword, recaptchaToken);
      if (DEBUG) console.log('Password reset successful');
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Password reset failed';
      if (DEBUG) console.error('Password reset error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  // ========================
  // MECHANIC SERVICES
  // ========================

  async submitMechanicApplication(applicationData, files) {
    try {
      if (DEBUG) console.log('Submitting mechanic application');
      
      const formData = createMechanicFormData(applicationData, files);
      const response = await authAPI.submitMechanicEligibility(formData);
      if (DEBUG) console.log('Mechanic application submitted');
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to submit application';
      if (DEBUG) console.error('Mechanic application error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  async checkMechanicStatus() {
    try {
      if (DEBUG) console.log('Checking mechanic status');
      
      const response = await authAPI.checkMechanicStatus();
      if (DEBUG) console.log('Mechanic status:', response.data);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to check mechanic status';
      if (DEBUG) console.error('Mechanic status check error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  // ========================
  // SESSION MANAGEMENT
  // ========================

  async getCurrentUser() {
    try {
      if (DEBUG) console.log('Getting current user');
      
      const response = await authAPI.getCurrentUser();
      if (DEBUG) console.log('Current user data retrieved');
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to get user data';
      if (DEBUG) console.error('Get user error:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  async logout() {
    try {
      if (DEBUG) console.log('Logging out');
      
      await logout();
      if (DEBUG) console.log('Logout successful');
      return { success: true };
    } catch (error) {
      if (DEBUG) console.error('Logout error:', error.message);
      throw error;
    }
  }

  async getAuthData() {
    try {
      const authData = await getStoredAuthData();
      if (DEBUG) console.log('Retrieved auth data');
      return authData;
    } catch (error) {
      if (DEBUG) console.error('Get auth data error:', error.message);
      throw error;
    }
  }

  async isAuthenticated() {
    try {
      const { token } = await getStoredAuthData();
      const authenticated = !!token;
      if (DEBUG) console.log('Authentication check:', authenticated);
      return authenticated;
    } catch (error) {
      if (DEBUG) console.error('Auth check error:', error.message);
      return false;
    }
  }
}

// Create singleton instance
export const authService = new AuthService();
export default authService;