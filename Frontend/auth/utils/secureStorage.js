// src/utils/secureStorage.js
import { Platform } from 'react-native';
import Keychain from 'react-native-keychain';

export const secureStorage = {
  setItem: async (key, value) => {
    await Keychain.setGenericPassword(key, JSON.stringify(value), {
      service: key,
      accessible: Platform.OS === 'ios' ? 
        Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY :
        Keychain.ACCESSIBLE.WHEN_UNLOCKED
    });
  },
  
  getItem: async (key) => {
    try {
      const creds = await Keychain.getGenericPassword({ service: key });
      return creds ? JSON.parse(creds.password) : null;
    } catch (error) {
      console.error('Keychain error:', error);
      return null;
    }
  }
};