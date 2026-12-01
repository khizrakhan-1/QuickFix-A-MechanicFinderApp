import React, { createContext, useContext, useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as Keychain from 'react-native-keychain';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Constants
const ACCESS_TOKEN_KEY = 'adminAccessToken';
const REFRESH_TOKEN_KEY = 'adminRefreshToken';
const TOKEN_EXPIRY_KEY = 'adminTokenExpiry';
const BIOMETRIC_ENABLED_KEY = 'biometricEnabled';

const AdminAuthContext = createContext({
  adminLogin: async () => {},
  adminLogout: async () => {},
  getAccessToken: async () => null,
  isAuthenticated: async () => false,
  enableBiometrics: async () => {},
  biometricLogin: async () => {},
  refreshToken: async () => {},
  loading: true,
});

export const AdminAuthProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState({
    accessToken: null,
    refreshToken: null,
  });

  const getBaseUrl = () => {
    if (__DEV__) {
      return Platform.OS === 'android' 
        ? 'http://10.0.2.2:5000/api/admin'
        : 'http://localhost:5000/api/admin';
    }
    return 'https://your-production-api.com/api/admin';
  };

  // Initialize auth state on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const [accessToken, refreshToken] = await Promise.all([
          Keychain.getGenericPassword({ service: ACCESS_TOKEN_KEY }),
          Keychain.getGenericPassword({ service: REFRESH_TOKEN_KEY }),
        ]);
        
        if (accessToken && refreshToken) {
          setAuthState({
            accessToken: accessToken.password,
            refreshToken: refreshToken.password,
          });
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setLoading(false);
      }
    };
    
    initAuth();
  }, []);

  const storeTokens = async (accessToken, refreshToken, expiresIn) => {
    try {
      await Promise.all([
        Keychain.setGenericPassword('accessToken', accessToken, {
          service: ACCESS_TOKEN_KEY,
          accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        }),
        Keychain.setGenericPassword('refreshToken', refreshToken, {
          service: REFRESH_TOKEN_KEY,
          accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        }),
        AsyncStorage.setItem(TOKEN_EXPIRY_KEY, (Date.now() + expiresIn * 1000).toString()),
      ]);
      
      setAuthState({ accessToken, refreshToken });
    } catch (error) {
      console.error('Token storage error:', error);
      throw new Error('Failed to store authentication tokens');
    }
  };

  const adminLogin = useCallback(async (credentials) => {
    try {
      if (!credentials?.email || !credentials?.password) {
        throw new Error('Email and password are required');
      }

      const response = await fetch(`${getBaseUrl()}/login`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Admin-Request': 'true',
        },
        body: JSON.stringify({
          email: credentials.email.trim(),
          password: credentials.password,
          ...(credentials.twoFactorCode && { twoFactorCode: credentials.twoFactorCode }),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Admin login failed');
      }

      const { accessToken, refreshToken, expiresIn } = await response.json();
      if (!accessToken || !refreshToken) {
        throw new Error('Invalid authentication response');
      }

      await storeTokens(accessToken, refreshToken, expiresIn);
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Login Failed', error.message);
      throw error;
    }
  }, []);

  const refreshToken = useCallback(async () => {
    try {
      if (!authState.refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await fetch(`${getBaseUrl()}/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: authState.refreshToken }),
      });

      if (!response.ok) {
        throw new Error('Token refresh failed');
      }

      const { accessToken, refreshToken, expiresIn } = await response.json();
      await storeTokens(accessToken, refreshToken, expiresIn);
      return accessToken;
    } catch (error) {
      await adminLogout();
      throw error;
    }
  }, [authState.refreshToken]);

  const adminLogout = useCallback(async () => {
    try {
      await Promise.all([
        Keychain.resetGenericPassword({ service: ACCESS_TOKEN_KEY }),
        Keychain.resetGenericPassword({ service: REFRESH_TOKEN_KEY }),
        AsyncStorage.multiRemove([TOKEN_EXPIRY_KEY, BIOMETRIC_ENABLED_KEY]),
      ]);
      setAuthState({ accessToken: null, refreshToken: null });
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, []);

  const getAccessToken = useCallback(async () => {
    try {
      const expiry = await AsyncStorage.getItem(TOKEN_EXPIRY_KEY);
      if (authState.accessToken && expiry && Date.now() < parseInt(expiry)) {
        return authState.accessToken;
      }
      return await refreshToken();
    } catch (error) {
      return null;
    }
  }, [authState.accessToken, refreshToken]);

  const isAuthenticated = useCallback(async () => {
    try {
      const token = await getAccessToken();
      return !!token;
    } catch (error) {
      return false;
    }
  }, [getAccessToken]);

  const enableBiometrics = useCallback(async (email) => {
    try {
      await Keychain.setGenericPassword(email, '', {
        service: BIOMETRIC_ENABLED_KEY,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY,
      });
      await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
    } catch (error) {
      console.error('Biometric enable failed:', error);
      throw error;
    }
  }, []);

  const biometricLogin = useCallback(async () => {
    try {
      const result = await Keychain.getGenericPassword({
        service: BIOMETRIC_ENABLED_KEY,
        authenticationPrompt: {
          title: 'Admin Authentication',
          subtitle: 'Verify your identity',
        },
      });
      return result?.username; // returns the stored email
    } catch (error) {
      console.error('Biometric login failed:', error);
      throw error;
    }
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        adminLogin,
        adminLogout,
        getAccessToken,
        isAuthenticated,
        enableBiometrics,
        biometricLogin,
        refreshToken,
        loading,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};
