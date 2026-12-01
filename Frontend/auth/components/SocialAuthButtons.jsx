import React from 'react';
import { 
  View, 
  TouchableOpacity, 
  Text, 
  StyleSheet, 
  Image, 
  ActivityIndicator, 
  Platform,
  Alert
} from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import googleLogo from '../assets/google-logo.png';

// FIXED: Import the correct service - use authAPI from ApiService
import { authAPI, generateDeviceId } from '../../services/ApiService'; // Adjust path as needed

const SocialAuthButtons = ({ 
  onSuccess, 
  onError, 
  userType, 
  setLoading,
  disabled,
  navigation
}) => {
  // Configure Google Sign-In
  React.useEffect(() => {
    const configureGoogleSignIn = async () => {
      try {
        await GoogleSignin.configure({
          webClientId: '5553749622761-ogs73vapps.googleusercontent.com',
          offlineAccess: false,
          forceCodeForRefreshToken: false,
          scopes: ['email', 'profile'],
        });
        console.log('Google Sign-In configured successfully');
      } catch (error) {
        console.error('Google Sign-In configuration error:', error);
        onError(new Error('Google Sign-In configuration failed'));
      }
    };
    
    configureGoogleSignIn();
  }, []);

  const handleGoogleSignIn = async () => {
    if (disabled) return;
    
    try {
      setLoading(true);
      console.log('Starting Google Sign-In...');
      
      // Check Play Services for Android
      if (Platform.OS === 'android') {
        const hasPlayServices = await GoogleSignin.hasPlayServices({ 
          showPlayServicesUpdateDialog: true 
        });
        if (!hasPlayServices) {
          throw new Error('Google Play Services are not available');
        }
      }

      // Sign in with Google
      console.log('Calling GoogleSignin.signIn()...');
      const userInfo = await GoogleSignin.signIn();
      console.log('Google Sign-In user info received');
      
      // Get the ID token
      const { idToken } = await GoogleSignin.getTokens();
      
      if (!idToken) {
        throw new Error('No ID token received from Google');
      }

      console.log('ID token received, calling authAPI.googleSignIn...');
      
      // FIXED: Use authAPI.googleSignIn instead of authService.googleSignIn
      const deviceId = await generateDeviceId();
      const response = await authAPI.googleSignIn(idToken, userType, deviceId);
      
      console.log('Google login successful:', response.data);
      
      if (onSuccess) {
        onSuccess(response.data); // Pass response.data instead of response
      }
      
    } catch (error) {
      console.error('Google Sign-In Full Error:', error);
      
      let errorMessage = 'Google sign-in failed';
      
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        errorMessage = 'Sign in was cancelled';
      } else if (error.code === statusCodes.IN_PROGRESS) {
        errorMessage = 'Sign in is already in progress';
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        errorMessage = 'Google Play Services not available';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      console.error('Google Sign-In Error:', errorMessage);
      
      if (onError) {
        onError(new Error(errorMessage));
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={[
          styles.button, 
          styles.googleButton, 
          disabled && styles.disabledButton
        ]} 
        onPress={handleGoogleSignIn}
        activeOpacity={0.7}
        disabled={disabled}
      >
        {disabled ? (
          <ActivityIndicator size="small" color="#000" />
        ) : (
          <>
            <Image
              source={googleLogo}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.buttonText}>Continue with Google</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 15,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
  },
  googleButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  disabledButton: {
    opacity: 0.6,
  },
  logo: {
    width: 20,
    height: 20,
    marginRight: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000', 
  },
});

export default SocialAuthButtons;