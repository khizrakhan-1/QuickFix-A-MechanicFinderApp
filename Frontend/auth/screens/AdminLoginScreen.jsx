import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Dimensions,
  ScrollView,
  ActivityIndicator,
  BackHandler,
  TouchableOpacity,
  Text,
  Vibration
} from 'react-native';
import * as Keychain from 'react-native-keychain';
import AuthFormContainer from '../components/AuthFormContainer';
import AuthInput from '../components/AuthInput';
import AuthButton from '../components/AuthButton';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AuthLink from '../components/AuthLink';
import DeviceInfo from 'react-native-device-info';
import Icon from 'react-native-vector-icons/MaterialIcons';
import RateLimiter from '../utils/RateLimiter';

const { width } = Dimensions.get('window');

const loginRateLimiter = new RateLimiter({
  maxAttempts: 5,
  timeWindow: 300000, // 5 minutes
  lockoutDuration: 900000 // 15 minutes
});

const AdminLoginScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    twoFactorCode: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [requires2FA, setRequires2FA] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [remainingLockTime, setRemainingLockTime] = useState(0);
  const scrollViewRef = useRef(null);

  const { adminLogin, adminLogout } = useAdminAuth() || {};

  // Check for biometric credentials on app start
  useEffect(() => {
    const tryBiometricLogin = async () => {
      try {
        const credentials = await Keychain.getGenericPassword({
          authenticationPrompt: {
            title: 'Admin Login Required',
            subtitle: 'Authenticate to access the admin panel'
          }
        });
        
        if (credentials) {
          setIsLoading(true);
          const result = await adminLogin({
            email: credentials.username,
            password: credentials.password,
            deviceId
          });
          handleLoginResult(result);
        }
      } catch (error) {
        console.log('Biometric auth failed or not set up');
      }
    };

    const getDeviceId = async () => {
      try {
        const id = await DeviceInfo.getUniqueId();
        const fingerprint = await DeviceInfo.getFingerprint();
        setDeviceId(`${id}-${fingerprint}`);
      } catch {
        setDeviceId('unknown-device');
      }
    };

    getDeviceId();
    tryBiometricLogin();

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (requires2FA) {
          setRequires2FA(false);
          return true;
        }
        navigation.goBack();
        return true;
      }
    );
    return () => backHandler.remove();
  }, [requires2FA]);

  useEffect(() => {
    let timer;
    if (isLocked) {
      const endTime = Date.now() + 900000; // 15 minutes from now
      timer = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
        setRemainingLockTime(remaining);
        if (remaining <= 0) {
          setIsLocked(false);
          setLoginAttempts(0);
        }
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isLocked]);

  const handleLoginResult = (result) => {
    if (result?.requires2FA && !requires2FA) {
      setRequires2FA(true);
      Alert.alert('Verification Required', 'Please enter your 2FA code');
    } else {
      // Offer to save biometric credentials after successful login
      Alert.alert(
        'Enable Faster Login?',
        'Would you like to enable Face ID/Fingerprint for future logins?',
        [
          {
            text: 'Enable',
            onPress: () => saveBiometricCredentials(formData.email, formData.password)
          },
          { text: 'Not Now' }
        ]
      );
      navigation.navigate('AdminDashboard');
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.email.trim()) {
      newErrors.email = 'Admin email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
    }
    
    if (requires2FA && !formData.twoFactorCode.trim()) {
      newErrors.twoFactorCode = 'Verification code required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (isLocked) {
      Alert.alert('Account Locked', `Too many attempts. Please try again in ${remainingLockTime} seconds.`);
      return;
    }

    if (!validateForm()) return;
    if (!adminLogin) {
      Alert.alert('Error', 'Authentication system not available');
      return;
    }

    setIsLoading(true);
    try {
      const result = await adminLogin({
        email: formData.email,
        password: formData.password,
        twoFactorCode: requires2FA ? formData.twoFactorCode : undefined,
        deviceId
      });
      handleLoginResult(result);
    } catch (error) {
      const attempts = loginAttempts + 1;
      setLoginAttempts(attempts);
      
      if (attempts >= 3) {
        setIsLocked(true);
        setRemainingLockTime(900);
        Vibration.vibrate(500);
      }

      Alert.alert(
        'Login Failed', 
        error.message || 'Invalid credentials',
        [
          attempts >= 2 ? { 
            text: 'Reset Password', 
            onPress: () => navigation.navigate('AdminForgotPassword', { email: formData.email })
          } : null,
          { text: 'OK' }
        ].filter(Boolean)
      );
    } finally {
      setIsLoading(false);
    }
  };

  const saveBiometricCredentials = async (email, password) => {
    try {
      await Keychain.setGenericPassword(email, password, {
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY
      });
    } catch (error) {
      Alert.alert('Error', 'Could not enable biometric login');
    }
  };

  const handleForgotPassword = () => {
    navigation.navigate('AdminForgotPassword', { email: formData.email });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.mainContainer}>
          <AuthFormContainer
            title="Admin Portal"
            subtitle={requires2FA ? "Enter your verification code" : "Enter your credentials"}
            containerStyle={styles.formContainer}
          >
            {!requires2FA ? (
              <View style={styles.inputGroup}>
                <AuthInput
                  label="Admin Email"
                  value={formData.email}
                  onChangeText={(text) => setFormData({...formData, email: text})}
                  placeholder="admin@example.com"
                  icon="email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={errors.email}
                  editable={!isLoading && !isLocked}
                />

                <AuthInput
                  label="Password"
                  value={formData.password}
                  onChangeText={(text) => setFormData({...formData, password: text})}
                  placeholder="Enter your password"
                  icon="lock"
                  secureTextEntry={true}
                  error={errors.password}
                  editable={!isLoading && !isLocked}
                />
              </View>
            ) : (
              <AuthInput
                label="Two-Factor Code"
                value={formData.twoFactorCode}
                onChangeText={(text) => setFormData({...formData, twoFactorCode: text})}
                placeholder="Enter 6-digit code"
                icon="security"
                keyboardType="number-pad"
                maxLength={6}
                error={errors.twoFactorCode}
              />
            )}

            <AuthButton
              title={
                isLocked ? `Try Again in ${remainingLockTime}s` : 
                isLoading ? "Authenticating..." : 
                requires2FA ? "Verify Code" : "Login as Admin"
              }
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading || isLocked}
              leftIcon={isLoading ? null : requires2FA ? "check-circle" : "admin-panel-settings"}
              buttonStyle={[styles.loginButton, isLocked && styles.disabledButton]}
            />

            <AuthLink 
              text="Having trouble signing in?"
              linkText="Forgot Password"
              onPress={handleForgotPassword}
              textStyle={styles.authLinkText}
              linkStyle={styles.authLink}
              disabled={isLoading}
            />

            {isLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#FFFFFF" />
                {requires2FA && (
                  <Text style={styles.loadingText}>Verifying credentials...</Text>
                )}
              </View>
            )}

            {loginAttempts > 0 && (
              <View style={styles.attemptsContainer}>
                <Icon name="warning" size={16} color="#FF6B6B" />
                <Text style={styles.attemptsText}>
                  {5 - loginAttempts} attempts remaining
                </Text>
              </View>
            )}
          </AuthFormContainer>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// ... (keep your existing styles)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 20,
  },
  mainContainer: {
    flex: 1,
  },
  formContainer: {
    width: width * 0.9,
    maxWidth: 350,
    alignSelf: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    position: 'relative',
  },
  inputGroup: {
    marginBottom: 20,
  },
  biometricButton: {
    alignSelf: 'center',
    marginVertical: 15,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f0f4ff',
  },
  biometricText: {
    color: '#003366',
    fontWeight: '600',
  },
  loginButton: {
    marginTop: 10,
    backgroundColor: '#003366',
  },
  disabledButton: {
    backgroundColor: '#cccccc',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  loadingText: {
    color: 'white',
    marginTop: 10,
  },
  authLinkText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
  authLink: {
    color: '#003366',
    fontWeight: '600',
    fontSize: 14,
  },
  attemptsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
  },
  attemptsText: {
    color: '#FF6B6B',
    marginLeft: 5,
    fontSize: 12,
  },
});

export default AdminLoginScreen;