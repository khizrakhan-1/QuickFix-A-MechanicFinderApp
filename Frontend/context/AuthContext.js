import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI, generateDeviceId } from '../services/ApiService';
const API_BASE_URL = 'http://192.168.0.108:5000';
const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [authState, setAuthState] = useState({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
    resetPasswordData: null,
    loginResult: null,
    refreshTokenAttempts: 0, 
    lastRefreshAttempt: null,
  });

  const MAX_REFRESH_ATTEMPTS = 5; 
  const REFRESH_TIME_WINDOW = 5 * 60 * 1000; 

const storeAuthData = async (token, user) => {
  try {
    await AsyncStorage.setItem('@authToken', token);
    await AsyncStorage.setItem('@user', JSON.stringify(user));
    console.log('Auth data stored successfully');
    return true;
  } catch (error) {
    console.error('Error storing auth data:', error);
    return false;
  }
};
  // Load user session
  const loadUserSession = useCallback(async () => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));

      const token = await AsyncStorage.getItem('@authToken');
      const userData = await AsyncStorage.getItem('@user');
      
      if (token && userData) {
        const user = JSON.parse(userData);
        setAuthState({
          user,
          isAuthenticated: true,
          isLoading: false,
          error: null,
          resetPasswordData: null,
          loginResult: null,
          refreshTokenAttempts: 0,
          lastRefreshAttempt: null,
        });
      } else {
        setAuthState(prev => ({ ...prev, isLoading: false }));
      }
    } catch (error) {
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: error.message,
        resetPasswordData: null,
        loginResult: null,
        refreshTokenAttempts: 0,
        lastRefreshAttempt: null,
      });
    }
  }, []);

  useEffect(() => {
    loadUserSession();
  }, [loadUserSession]);

  // Check if refresh token is rate limited
  const isRefreshTokenLimited = () => {
    const { refreshTokenAttempts, lastRefreshAttempt } = authState;
    
    if (!lastRefreshAttempt) {
      return false;
    }
    
    const now = Date.now();
    const timeSinceLastAttempt = now - lastRefreshAttempt;
    
    // Reset counter if outside time window
    if (timeSinceLastAttempt > REFRESH_TIME_WINDOW) {
      setAuthState(prev => ({ ...prev, refreshTokenAttempts: 0, lastRefreshAttempt: null }));
      return false;
    }
    
    // Check if exceeded maximum attempts
    return refreshTokenAttempts >= MAX_REFRESH_ATTEMPTS;
  };

  // Increment refresh token attempts
  const incrementRefreshAttempts = () => {
    const now = Date.now();
    setAuthState(prev => ({
      ...prev,
      refreshTokenAttempts: prev.refreshTokenAttempts + 1,
      lastRefreshAttempt: now
    }));
  };

  // Reset refresh token attempts
  const resetRefreshAttempts = () => {
    setAuthState(prev => ({
      ...prev,
      refreshTokenAttempts: 0,
      lastRefreshAttempt: null
    }));
  };

  // Clear reset password data
  const clearResetPasswordData = () => {
    setAuthState(prev => ({ ...prev, resetPasswordData: null }));
  };

  // Request password reset
  const requestPasswordReset = async (email) => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const response = await authAPI.requestPasswordReset(email);
      
      setAuthState(prev => ({
        ...prev,
        isLoading: false,
        resetPasswordData: { email, step: 'otp_sent' }
      }));
      
      return response.data;
    } catch (error) {
      let errorMsg = 'Failed to request password reset';
      
      if (error.response?.data?.message?.includes('SUPER_ADMIN_APPROVAL_REQUIRED')) {
        errorMsg = 'SUPER_ADMIN_APPROVAL_REQUIRED: Please contact super administrator for password reset assistance.';
      } else if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      } else if (error.message) {
        errorMsg = error.message;
      }
      
      setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
      throw new Error(errorMsg);
    }
  };

  // Verify password reset OTP
  const verifyPasswordResetOtp = async (code) => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const { resetPasswordData } = authState;
      
      if (!resetPasswordData || !resetPasswordData.email) {
        throw new Error('Email not found in reset session');
      }
      
      const response = await authAPI.verifyPasswordResetOtp(resetPasswordData.email, code);
      
      if (response.data.success) {
        const resetToken = response.data.data?.resetToken;
        
        if (!resetToken) {
          throw new Error('Reset token not received from server');
        }
        
        setAuthState(prev => ({
          ...prev,
          isLoading: false,
          resetPasswordData: { 
            ...prev.resetPasswordData, 
            code,
            resetToken,
            step: 'otp_verified',
            verified: true
          }
        }));
        
        return response.data;
      } else {
        throw new Error(response.data.message || 'OTP verification failed');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'OTP verification failed';
      setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
      throw new Error(errorMsg);
    }
  };

  // Reset password with token
  const resetPasswordWithToken = async (resetToken, newPassword, confirmPassword) => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      if (newPassword.length < 6) {
        throw new Error('Password must be at least 6 characters long');
      }
      
      if (newPassword !== confirmPassword) {
        throw new Error('Passwords do not match');
      }
      
      const response = await authAPI.resetPasswordWithToken(resetToken, newPassword, confirmPassword);
      
      if (response.data.success) {
        setAuthState(prev => ({
          ...prev,
          isLoading: false,
          resetPasswordData: null
        }));
        
        return response.data;
      } else {
        throw new Error(response.data.message || 'Failed to reset password');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to reset password';
      setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
      throw new Error(errorMsg);
    }
  };

  // Complete reset password flow
  const completePasswordReset = async (newPassword, confirmPassword) => {
    try {
      const { resetPasswordData } = authState;
      
      if (!resetPasswordData || !resetPasswordData.resetToken) {
        throw new Error('Reset password session expired. Please start over.');
      }
      
      return await resetPasswordWithToken(
        resetPasswordData.resetToken,
        newPassword,
        confirmPassword
      );
    } catch (error) {
      throw error;
    }
  };

  // Resend OTP for password reset
  const resendPasswordResetOtp = async () => {
    try {
      const { resetPasswordData } = authState;
      
      if (!resetPasswordData || !resetPasswordData.email) {
        throw new Error('No reset password session found');
      }
      
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const response = await authAPI.requestPasswordReset(resetPasswordData.email);
      
      setAuthState(prev => ({ ...prev, isLoading: false }));
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to resend OTP';
      setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
      throw new Error(errorMsg);
    }
  };

  // Check if reset password is in progress
  const isResetPasswordInProgress = () => {
    return authState.resetPasswordData !== null;
  };

  // Get current reset password step
  const getResetPasswordStep = () => {
    return authState.resetPasswordData?.step || null;
  };

  //  login function
const login = async (emailOrUsername, password, userType) => {
  try {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
    
    const deviceId = await generateDeviceId();
    
    const response = await authAPI.login({
      emailOrUsername,
      password,
      userType,
      deviceId
    });
    
    if (response.data.success) {
      const userData = response.data.data.user;
      await storeAuthData(response.data.token, userData);
      
      // Use the backend's response for eligibility status
      const requiresEligibility = response.data.requiresEligibility || false;
      const mechanicStatus = response.data.mechanicStatus || null;
      
      const loginResult = {
        requiresEligibility: requiresEligibility,
        mechanicStatus: mechanicStatus,
        accountStatus: userData.accountStatus || 'active',
        success: true,
        token: response.data.token,
        user: userData
      };
      
      setAuthState({
        user: userData,
        isAuthenticated: true,
        isLoading: false,
        error: null,
        resetPasswordData: null,
        loginResult: loginResult,
        refreshTokenAttempts: 0,
        lastRefreshAttempt: null,
      });
      
      return loginResult;
    } else {
      throw new Error(response.data.message || 'Login failed');
    }
  } catch (error) {
    let errorMsg = 'Login failed';
    
    if (error.code === 'NETWORK_ERROR') {
      errorMsg = 'Network error. Please check your connection.';
    } else if (error.response?.status === 401) {
      const backendMessage = error.response?.data?.message || '';
      
      if (backendMessage.includes('pending approval')) {
        // Handle pending approval case
        try {
          const userData = error.response?.data?.user;
          if (userData && error.response?.data?.token) {
            await storeAuthData(error.response.data.token, userData);
            
            setAuthState({
              user: userData,
              isAuthenticated: true,
              isLoading: false,
              error: null,
              resetPasswordData: null,
              loginResult: {
                requiresEligibility: false,
                mechanicStatus: 'pending',
                accountStatus: 'pending',
                success: true
              },
              refreshTokenAttempts: 0,
              lastRefreshAttempt: null,
            });
            
            throw new Error('PENDING_APPROVAL');
          }
        } catch (storeError) {
          console.error('Error storing pending user data:', storeError);
        }
        errorMsg = 'PENDING_APPROVAL';
      } else if (backendMessage.includes('suspended') || backendMessage.includes('rejected')) {
        errorMsg = 'ACCOUNT_SUSPENDED';
      } else if (backendMessage.includes('banned')) {
        errorMsg = 'ACCOUNT_BANNED';
      } else if (backendMessage.includes('not have admin privileges')) {
        errorMsg = 'ADMIN_ACCESS_DENIED';
      } else if (backendMessage.includes('Invalid credentials')) {
        errorMsg = 'Invalid email/username or password';
      } else {
        errorMsg = backendMessage || 'Invalid credentials';
      }
    } else if (error.response?.status === 500) {
      errorMsg = 'Server error. Please try again later.';
    } else if (error.response?.data?.message) {
      errorMsg = error.response.data.message;
    } else if (error.message) {
      errorMsg = error.message;
    }
    
    setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
    throw new Error(errorMsg);
  }
};
  // Register function
const register = async (userData) => {
  try {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
    
    const deviceId = await generateDeviceId();
    const enhancedUserData = {
      ...userData,
      deviceId
    };
    
    const response = await authAPI.register(enhancedUserData);
    
    if (response.data.success) {
      const userData = response.data.data.user;
      const token = response.data.token;
      
      const loginResult = {
        requiresEligibility: userData.userType === 'mechanic' && !userData.mechanicEligibilitySubmitted,
        mechanicStatus: userData.userType === 'mechanic' ? (userData.mechanicEligibilitySubmitted ? 'pending' : 'not_submitted') : null,
        accountStatus: userData.accountStatus || 'active',
        success: true,
        token: token,
        user: userData
      };
      
      // Store auth data for ALL users, including mechanics who need eligibility
      await storeAuthData(token, userData);
      
      setAuthState({
        user: userData,
        isAuthenticated: true,
        isLoading: false,
        error: null,
        resetPasswordData: null,
        loginResult: loginResult,
        refreshTokenAttempts: 0,
        lastRefreshAttempt: null,
      });
      
      return loginResult;
    } else {
      throw new Error(response.data.message || 'Registration failed');
    }
  } catch (error) {
    const errorMsg = error.response?.data?.message || error.message || 'Registration failed';
    setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
    throw new Error(errorMsg);
  }
};
  // Google Sign-In
  const googleSignIn = async (idToken, userType) => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const deviceId = await generateDeviceId();
      
      const response = await authAPI.googleSignIn(idToken, userType, deviceId);
      
      if (response.data.success) {
        const userData = response.data.data.user;
        await storeAuthData(response.data.token, userData);
        
        const loginResult = {
          requiresEligibility: response.data.requiresEligibility || false,
          mechanicStatus: response.data.mechanicStatus || userData.mechanicStatus || null
        };
        
        setAuthState({
          user: userData,
          isAuthenticated: true,
          isLoading: false,
          error: null,
          resetPasswordData: null,
          loginResult: loginResult,
          refreshTokenAttempts: 0,
          lastRefreshAttempt: null,
        });
        
        return loginResult;
      } else {
        throw new Error(response.data.message || 'Google sign-in failed');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Google sign-in failed';
      setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
      throw new Error(errorMsg);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true }));
      
      try {
        await authAPI.logout();
      } catch (error) {
        console.warn('Backend logout failed, but clearing local storage:', error.message);
      }
      
      await AsyncStorage.removeItem('@authToken');
      await AsyncStorage.removeItem('@user');
      
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
        resetPasswordData: null,
        loginResult: null,
        refreshTokenAttempts: 0,
        lastRefreshAttempt: null,
      });
    } catch (error) {
      const errorMsg = error.message || 'Logout failed';
      setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
    }
  };

  // Update user data
  const updateUser = async (updatedUser) => {
    try {
      await AsyncStorage.setItem('@user', JSON.stringify(updatedUser));
      setAuthState(prev => ({ ...prev, user: updatedUser }));
    } catch (error) {
      console.error('Failed to update user:', error);
    }
  };

  // Check username availability
  const checkUsernameAvailability = async (username) => {
    try {
      const response = await authAPI.checkUsername(username);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Username check failed';
      throw new Error(errorMsg);
    }
  };

  // Check email availability
  const checkEmailAvailability = async (email) => {
    try {
      const response = await authAPI.checkEmail(email);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Email check failed';
      throw new Error(errorMsg);
    }
  };

  // Send verification email
  const sendVerificationEmail = async (email, username) => {
    try {
      const response = await authAPI.sendVerificationEmail(email, username);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to send verification email';
      throw new Error(errorMsg);
    }
  };

  // Verify email with OTP
  const verifyEmail = async (email, code) => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const response = await authAPI.verifyEmail(email, code);
      
      if (response.data.success) {
        if (response.data.token && response.data.data?.user) {
          const userData = response.data.data.user;
          await storeAuthData(response.data.token, userData);
          
          setAuthState({
            user: userData,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } else {
          setAuthState(prev => ({ ...prev, isLoading: false }));
        }
        
        return response.data;
      } else {
        throw new Error(response.data.message || 'Email verification failed');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Email verification failed';
      setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
      throw new Error(errorMsg);
    }
  };

  // Submit mechanic eligibility 
const submitMechanicEligibility = async (formData) => {
  try {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
    
    // Validate Base64 images
    const validateBase64 = (base64String, fieldName) => {
      if (!base64String) {
        throw new Error(`${fieldName} is required`);
      }
      
      if (!base64String.startsWith('data:image/')) {
        throw new Error(`Invalid ${fieldName} format. Must start with data:image/`);
      }
    };
   
    validateBase64(formData.cnicFront, 'CNIC Front image');
    validateBase64(formData.cnicBack, 'CNIC Back image');
    
    console.log('Submitting mechanic eligibility with validated Base64 data...');
    
    // Get fresh token
    const currentToken = await AsyncStorage.getItem('@authToken');
    if (!currentToken) {
      throw new Error('SESSION_EXPIRED');
    }
    
    // Use a fresh axios instance to avoid interceptor issues
    const eligibilityApi = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentToken}`,
      },
      timeout: 60000,
    });
    
    const response = await eligibilityApi.post('/api/auth/mechanic/eligibility', formData);
    
    if (response.data.success) {
      // Update local user data
      const currentUser = JSON.parse(await AsyncStorage.getItem('@user') || '{}');
      const updatedUser = {
        ...currentUser,
        accountStatus: 'pending',
        mechanicStatus: 'pending',
        mechanicEligibilitySubmitted: true
      };
      
      await AsyncStorage.setItem('@user', JSON.stringify(updatedUser));
      
      setAuthState(prev => ({
        ...prev,
        user: updatedUser,
        isLoading: false,
        loginResult: {
          ...prev.loginResult,
          requiresEligibility: false,
          mechanicStatus: 'pending',
          accountStatus: 'pending'
        }
      }));
      
      return {
        ...response.data,
        shouldNavigate: true,
        navigationData: {
          screen: 'MechanicApp',
          params: {
            status: 'pending',
            message: 'Application submitted successfully! Waiting for approval.'
          }
        }
      };
    } else {
      throw new Error(response.data.message || 'Submission failed');
    }
  } catch (error) {
    console.error('Eligibility submission error:', error);
    
    let errorMsg = error.message || 'Submission failed';
      if (error.response?.data?.message) {
      errorMsg = error.response.data.message;
    } else if (error.response?.data?.error) {
      errorMsg = error.response.data.error;
    } else if (error.response?.status === 400) {
      errorMsg = 'Invalid request data. Please check your inputs.';
    }
    // Handle specific error cases with user-friendly messages
    if (error.message === 'SESSION_EXPIRED') {
      errorMsg = 'Your session has expired. Please log in again to continue.';
    } else if (error.message === 'RATE_LIMITED') {
      errorMsg = 'Too many attempts. Please wait a few minutes before trying again.';
    } else if (error.message === 'NETWORK_ERROR') {
      errorMsg = 'Network connection issue. Please check your internet and try again.';
    } else if (error.message === 'NETWORK_TIMEOUT') {
      errorMsg = 'Request timed out. Please check your connection and try again.';
    } else if (error.response?.status === 401) {
      errorMsg = 'Authentication failed. Please log in again.';
    } else if (error.code === 'NETWORK_ERROR') {
      errorMsg = 'Network error. Please check your connection and try again.';
    }
    
    setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
    throw new Error(errorMsg);
  }
};
const checkMechanicStatus = async () => {
  try {
    const response = await authAPI.checkMechanicStatus();
    return response.data;
  } catch (error) {
    console.error('Error checking mechanic status:', error);
    throw error;
  }
};

  // Get current user
  const getCurrentUser = async () => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const response = await authAPI.getCurrentUser();
      
      if (response.data.success) {
        await updateUser(response.data.data.user);
        
        setAuthState(prev => ({
          user: response.data.data.user,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        }));
        
        return response.data;
      } else {
        throw new Error(response.data.message || 'Failed to get user data');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to get user data';
      setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
      throw new Error(errorMsg);
    }
  };

// refreshToken function
const refreshToken = async () => {
  try {
    console.log('Refreshing token...');
    
    // Check if we're already in a rate-limited state
    if (isRefreshTokenLimited()) {
      console.log('Token refresh rate limited');
      throw new Error('RATE_LIMITED');
    }
    
    const currentToken = await AsyncStorage.getItem('@authToken');
    if (!currentToken) {
      throw new Error('NO_TOKEN_AVAILABLE');
    }

    // Increment attempt counter before making request
    incrementRefreshAttempts();

    // Create a custom axios instance for refresh token to avoid interceptor loops
    const refreshApi = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentToken}`
      },
      timeout: 15000 // Increased timeout
    });

    const response = await refreshApi.post('/api/auth/refresh-token');
    
    if (response.data.success) {
      const newToken = response.data.token;
      console.log('Token refreshed successfully');
      
      // Store the new token
      await AsyncStorage.setItem('@authToken', newToken);
      
      // Reset attempts on successful refresh
      resetRefreshAttempts();
      
      return { success: true, token: newToken };
    } else {
      throw new Error(response.data.message || 'Token refresh failed');
    }
  } catch (error) {
    console.error('Refresh token error:', error);
    if (error.message === 'NO_TOKEN_AVAILABLE') {
      // Clear auth state and redirect to login
      await AsyncStorage.multiRemove(['@authToken', '@user']);
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: 'Session expired. Please log in again.',
        resetPasswordData: null,
        loginResult: null,
        refreshTokenAttempts: 0,
        lastRefreshAttempt: null,
      });
      throw new Error('SESSION_EXPIRED');
    }
    
    // Handle specific error cases
    if (error.response?.status === 401) {
      console.log('Token refresh returned 401 - session expired');
      throw new Error('SESSION_EXPIRED');
    }
    
    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      console.log('Token refresh timed out');
      throw new Error('NETWORK_TIMEOUT');
    }
    
    if (error.code === 'NETWORK_ERROR' || error.message.includes('Network Error')) {
      console.log('Network error during refresh');
      throw new Error('NETWORK_ERROR');
    }
    
    if (error.message === 'RATE_LIMITED') {
      throw new Error('RATE_LIMITED');
    }
    
    const errorMsg = error.response?.data?.message || error.message || 'Token refresh failed';
    throw new Error(errorMsg);
  }
};

// Enhanced callApiWithRefresh function
const callApiWithRefresh = async (apiCall) => {
  try {
    return await apiCall();
  } catch (error) {
    // Only handle auth errors
    if (error.response?.status === 401) {
      try {
        console.log('Authentication failed, attempting token refresh...');
        await refreshToken();
        console.log('Token refreshed, retrying API call...');
        return await apiCall();
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError.message);
        
        if (refreshError.message === 'SESSION_EXPIRED') {
          await AsyncStorage.multiRemove(['@authToken', '@user']);
          setAuthState({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
            resetPasswordData: null,
            loginResult: null,
            refreshTokenAttempts: 0,
            lastRefreshAttempt: null,
          });
        }
        
        throw refreshError;
      }
    }
    
    // Re-throw non-auth errors
    throw error;
  }
};
 // Admin functions
  const getAdminUsers = async () => {
    try {
      const response = await authAPI.getAdminUsers();
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to get admin users';
      throw new Error(errorMsg);
    }
  };

  const getAdminUserById = async (id) => {
    try {
      const response = await authAPI.getAdminUserById(id);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to get user';
      throw new Error(errorMsg);
    }
  };

  const updateUserStatus = async (id, status) => {
    try {
      const response = await authAPI.updateUserStatus(id, status);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update user status';
      throw new Error(errorMsg);
    }
  };

  // Get all mechanic applications
  const getAdminMechanics = async (status, page = 1, limit = 10) => {
    try {
      const response = await authAPI.getAdminMechanics(status, page, limit);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to get mechanic applications';
      throw new Error(errorMsg);
    }
  };

  // Get specific mechanic application
  const getAdminMechanicById = async (id) => {
    try {
      const response = await authAPI.getAdminMechanicById(id);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to get mechanic application';
      throw new Error(errorMsg);
    }
  };

  // Update mechanic status
  const updateMechanicStatus = async (id, status, message = '') => {
    try {
      const response = await authAPI.updateMechanicStatus(id, status, message);
      
      if (response.data.success) {
        return response.data;
      } else {
        throw new Error(response.data.message || 'Failed to update mechanic status');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update mechanic status';
      throw new Error(errorMsg);
    }
  };

  const getAdminDashboard = async () => {
    try {
      const response = await authAPI.getAdminDashboard();
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to get dashboard';
      throw new Error(errorMsg);
    }
  };

  const fixAdminAccounts = async () => {
    try {
      const response = await authAPI.fixAdminAccounts();
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fix admin accounts';
      throw new Error(errorMsg);
    }
  };

//  deleteAccount function
const deleteAccount = async (password) => {
  try {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
    
    const response = await authAPI.deleteAccount(password);
    
    if (response.data.success) {
      // Clear all local storage
      await AsyncStorage.multiRemove(['@authToken', '@user', '@deviceId']);
      
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
        resetPasswordData: null,
        loginResult: null,
        refreshTokenAttempts: 0,
        lastRefreshAttempt: null,
      });
      
      return response.data;
    } else {
      throw new Error(response.data.message || 'Failed to delete account');
    }
  } catch (error) {
    // Enhanced error handling
    let errorMsg = 'Failed to delete account';
    
    if (error.response?.status === 401) {
      errorMsg = 'Authentication failed. Please log in again.';
    } else if (error.response?.data?.message) {
      errorMsg = error.response.data.message;
    } else if (error.message) {
      errorMsg = error.message;
    }
    
    setAuthState(prev => ({ ...prev, isLoading: false, error: errorMsg }));
    throw new Error(errorMsg);
  }
};// Clear error
  const clearError = () => {
    setAuthState(prev => ({ ...prev, error: null }));
  };

  const value = {
    ...authState,
    login,
    register,
    googleSignIn,
    logout,
    deleteAccount,
    updateUser,
    checkUsernameAvailability,
    checkEmailAvailability,
    sendVerificationEmail,
    verifyEmail,
    storeAuthData,
    requestPasswordReset,
    verifyPasswordResetOtp,
    resetPasswordWithToken,
    completePasswordReset,
    resendPasswordResetOtp,
    clearResetPasswordData,
    isResetPasswordInProgress,
    getResetPasswordStep,
    submitMechanicEligibility,
    checkMechanicStatus,
    getCurrentUser,
    refreshToken,
    callApiWithRefresh,
    // Admin functions
    getAdminUsers,
    getAdminUserById,
    updateUserStatus,
    getAdminDashboard,
    fixAdminAccounts,
    getAdminMechanics,
    getAdminMechanicById,
    updateMechanicStatus,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthProvider;