// config.js
import { Platform } from 'react-native';

// Base URL configuration
export const getBaseUrl = () => {
  if (__DEV__) {
    // For Android emulator
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:5000/api';
    }
    // For iOS simulator or physical device with debug server
    return 'http://localhost:5000/api';
  }
  return 'https://your-production-api.com/api';
};

export const BASE_URL = getBaseUrl();

// stripe Add the Publishable Key in React Native
// export const STRIPE_PUBLISHABLE_KEY="pk_test_51RwLBvRsBzuTfq8pOitWauJqjeyq4CerbvERkLL7XQx0mbR64fOeoOa4HZdlMhPlPn1b1nE1UpQhIPo7Cgqc2Lg400vmOJSLnF";
