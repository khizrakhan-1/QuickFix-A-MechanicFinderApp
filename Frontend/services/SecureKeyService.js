// services/SecureKeyService.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import CryptoJS from 'crypto-js';

// Key definitions with namespace to avoid conflicts
const AUTH_TOKEN_KEY = '@QuickFix:auth_token';
const REFRESH_TOKEN_KEY = '@QuickFix:refresh_token';
const USER_DATA_KEY = '@QuickFix:user_data';
const SESSION_ID_KEY = '@QuickFix:session_id';
const ENCRYPTION_KEY = '@QuickFix:encryption_key';

// For production, consider using react-native-keychain for enhanced security
// import Keychain from 'react-native-keychain';

class SecureKeyService {
  constructor() {
    this.encryptionKey = null;
  }

  // Initialize encryption key
  async initEncryption() {
    try {
      // Try to get existing encryption key
      let key = await AsyncStorage.getItem(ENCRYPTION_KEY);
      
      if (!key) {
        // Generate new encryption key (32 bytes for AES-256)
        key = this.generateEncryptionKey();
        await AsyncStorage.setItem(ENCRYPTION_KEY, key);
      }
      
      this.encryptionKey = key;
      return true;
    } catch (error) {
      console.error('Failed to initialize encryption:', error);
      return false;
    }
  }

  generateEncryptionKey() {
    // Generate a random 32-byte key (64 hex characters)
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    let key = '';
    for (let i = 0; i < 64; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
  }

  // Encryption/Decryption methods
  encryptData(data) {
    if (!this.encryptionKey) return data;
    
    try {
      return CryptoJS.AES.encrypt(JSON.stringify(data), this.encryptionKey).toString();
    } catch (error) {
      console.error('Encryption failed:', error);
      return data;
    }
  }

  decryptData(encryptedData) {
    if (!this.encryptionKey) return encryptedData;
    
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
      return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
    } catch (error) {
      console.error('Decryption failed:', error);
      return encryptedData;
    }
  }

  // Store authentication token
  async setAuthToken(token, type = 'access') {
    try {
      const key = type === 'access' ? AUTH_TOKEN_KEY : REFRESH_TOKEN_KEY;
      
      if (Platform.OS === 'ios') {
        // For iOS, consider using Keychain for more secure storage
        // await Keychain.setGenericPassword('authToken', token);
        await AsyncStorage.setItem(key, token);
      } else {
        // For Android, AsyncStorage is generally secure enough when properly configured
        await AsyncStorage.setItem(key, token);
      }
      
      return true;
    } catch (error) {
      console.error('Error storing auth token:', error);
      return false;
    }
  }

  // Retrieve authentication token
  async getAuthToken(type = 'access') {
    try {
      const key = type === 'access' ? AUTH_TOKEN_KEY : REFRESH_TOKEN_KEY;
      
      if (Platform.OS === 'ios') {
        // const credentials = await Keychain.getGenericPassword();
        // return credentials ? credentials.password : null;
        return await AsyncStorage.getItem(key);
      } else {
        return await AsyncStorage.getItem(key);
      }
    } catch (error) {
      console.error('Error retrieving auth token:', error);
      return null;
    }
  }

  // Store user data (with optional encryption)
  async setUserData(userData, encrypt = true) {
    try {
      let dataToStore = userData;
      
      if (encrypt) {
        dataToStore = this.encryptData(userData);
      } else {
        dataToStore = JSON.stringify(userData);
      }
      
      await AsyncStorage.setItem(USER_DATA_KEY, dataToStore);
      return true;
    } catch (error) {
      console.error('Error storing user data:', error);
      return false;
    }
  }

  // Retrieve user data (with optional decryption)
  async getUserData(encrypted = true) {
    try {
      const userData = await AsyncStorage.getItem(USER_DATA_KEY);
      
      if (!userData) return null;
      
      if (encrypted) {
        return this.decryptData(userData);
      }
      
      return JSON.parse(userData);
    } catch (error) {
      console.error('Error retrieving user data:', error);
      return null;
    }
  }

  // Store session ID for tracking
  async setSessionId(sessionId) {
    try {
      await AsyncStorage.setItem(SESSION_ID_KEY, sessionId);
      return true;
    } catch (error) {
      console.error('Error storing session ID:', error);
      return false;
    }
  }

  // Retrieve session ID
  async getSessionId() {
    try {
      return await AsyncStorage.getItem(SESSION_ID_KEY);
    } catch (error) {
      console.error('Error retrieving session ID:', error);
      return null;
    }
  }

  // Clear all authentication data
  async clearAllAuthData() {
    try {
      const keys = [AUTH_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_DATA_KEY, SESSION_ID_KEY];
      await AsyncStorage.multiRemove(keys);
      
      // If using Keychain
      // if (Platform.OS === 'ios') {
      //   await Keychain.resetGenericPassword();
      // }
      
      return true;
    } catch (error) {
      console.error('Error clearing auth data:', error);
      return false;
    }
  }

  // Check if user is authenticated
  async isAuthenticated() {
    try {
      const token = await this.getAuthToken();
      return !!token; // Returns true if token exists
    } catch (error) {
      console.error('Error checking authentication:', error);
      return false;
    }
  }

  // Get all stored keys (for debugging)
  async getAllKeys() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      return keys.filter(key => key.startsWith('@QuickFix:'));
    } catch (error) {
      console.error('Error getting keys:', error);
      return [];
    }
  }

  // Migrate data from old keys to new keys
  async migrateFromOldKeys(oldKeys) {
    try {
      for (const [oldKey, newKey] of Object.entries(oldKeys)) {
        const value = await AsyncStorage.getItem(oldKey);
        if (value) {
          await AsyncStorage.setItem(newKey, value);
          await AsyncStorage.removeItem(oldKey);
        }
      }
      return true;
    } catch (error) {
      console.error('Migration failed:', error);
      return false;
    }
  }
}

// Export key constants for use throughout the app
export const KEY_CONSTANTS = {
  AUTH_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  USER_DATA_KEY,
  SESSION_ID_KEY,
  ENCRYPTION_KEY
};

// Create and export a singleton instance
const secureKeyService = new SecureKeyService();
export default secureKeyService;