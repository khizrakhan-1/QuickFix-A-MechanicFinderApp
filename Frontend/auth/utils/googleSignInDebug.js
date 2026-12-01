import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';

export const debugGoogleSignIn = async () => {
  try {
    console.log('=== GOOGLE SIGN-IN DEBUG ===');
    
    // Check current configuration
    const config = await GoogleSignin.getConstants();
    console.log('Google Sign-In constants:', config);
    
    // Check if user is already signed in
    const isSignedIn = await GoogleSignin.isSignedIn();
    console.log('Is already signed in:', isSignedIn);
    
    if (isSignedIn) {
      const currentUser = await GoogleSignin.getCurrentUser();
      console.log('Current user:', currentUser);
    }
    
    // Check Play Services availability (Android only)
    if (Platform.OS === 'android') {
      try {
        const hasPlayServices = await GoogleSignin.hasPlayServices();
        console.log('Google Play Services available:', hasPlayServices);
      } catch (playServicesError) {
        console.log('Google Play Services error:', playServicesError.message);
      }
    }
    
    console.log('Platform:', Platform.OS);
    console.log('=== DEBUG COMPLETE ===');
    
  } catch (error) {
    console.error('Google Sign-In debug error:', error);
  }
};

export const checkConfiguration = async () => {
  try {
    console.log('=== CONFIGURATION CHECK ===');
    
    // Try to get the current configuration
    const currentConfig = GoogleSignin.configure();
    console.log('Current configuration:', currentConfig);
    
    // Check if webClientId is set
    if (!currentConfig.webClientId) {
      console.error('❌ webClientId is not configured');
    } else {
      console.log('✅ webClientId is configured');
    }
    
    // Platform-specific checks
    if (Platform.OS === 'android' && !currentConfig.androidClientId) {
      console.error('❌ androidClientId is not configured');
    } else if (Platform.OS === 'android') {
      console.log('✅ androidClientId is configured');
    }
    
    if (Platform.OS === 'ios' && !currentConfig.iosClientId) {
      console.error('❌ iosClientId is not configured');
    } else if (Platform.OS === 'ios') {
      console.log('✅ iosClientId is configured');
    }
    
    console.log('=== CONFIGURATION CHECK COMPLETE ===');
    
  } catch (error) {
    console.error('Configuration check error:', error);
  }
};