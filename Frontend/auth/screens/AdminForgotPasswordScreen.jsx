import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, Text, StyleSheet, KeyboardAvoidingView, ScrollView, Alert, 
  Platform, TouchableWithoutFeedback, Keyboard, ActivityIndicator,
  Linking
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Recaptcha from 'react-native-recaptcha-that-works';
import AuthFormContainer from '../components/AuthFormContainer';
import AuthInput from '../components/AuthInput';
import AuthButton from '../components/AuthButton';
import AuthLink from '../components/AuthLink';
import AdminAuthService from '../../services/AdminAuthService';

const RECAPTCHA_SITE_KEY = "6LfRQacrAAAAAEk5cygDEMnCB4FvBGDXSxVgB2VE"; // Test key for development

const AdminForgotPasswordScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const recaptchaRef = useRef(null);
  
  const [email, setEmail] = useState(route.params?.email || '');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [recaptchaStatus, setRecaptchaStatus] = useState('Not verified');
  
  const COOLDOWN_DURATION = 60;
  const OTP_VALIDITY_MINUTES = 15;

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown(prev => prev > 0 ? prev - 1 : 0);
      }, 1000);
    }
    return () => timer && clearInterval(timer);
  }, [cooldown]);

  const validateInputs = useCallback(() => {
    if (!email.trim()) {
      setError('Admin email is required');
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid admin email');
      return false;
    }
    return true;
  }, [email]);

  const handleSubmit = useCallback(async () => {
    if (cooldown > 0 || !validateInputs()) return;

    try {
      // Open reCAPTCHA challenge
      recaptchaRef.current?.open();
    } catch (err) {
      setError('Failed to load security verification. Please try again.');
      console.error('reCAPTCHA open error:', err);
    }
  }, [cooldown, validateInputs]);

  const handleRecaptchaVerify = useCallback(async (token) => {
    setRecaptchaToken(token);
    setRecaptchaStatus('Verifying...');
    setIsLoading(true);

    try {
      const response = await AdminAuthService.requestAdminPasswordReset({
        email,
        recaptchaToken: token
      });

      if (!response?.otp) {
        throw new Error('Verification code not received');
      }

      setCooldown(COOLDOWN_DURATION);
      setRecaptchaStatus('Verified');
      
      navigation.navigate('AdminOTPVerification', {
        email,
        otp: response.otp,
        flowType: 'admin_password_reset',
        expiryTime: Date.now() + OTP_VALIDITY_MINUTES * 60 * 1000
      });
      
    } catch (err) {
      console.error('Admin password reset error:', err);
      setRecaptchaStatus(`Failed: ${err.message}`);
      Alert.alert(
        'Error', 
        err.message || 'Failed to send verification code',
        [
          { 
            text: 'Try Again', 
            onPress: () => setRecaptchaToken('') 
          },
          {
            text: 'Contact Support',
            onPress: () => Linking.openURL('mailto:admin-support@example.com')
          }
        ]
      );
    } finally {
      setIsLoading(false);
    }
  }, [email, navigation]);

  const getBaseUrl = () => {
    // Use same base URL logic as in your services
    if (__DEV__) {
      return Platform.OS === 'android' 
        ? 'http://10.0.2.2:5000' 
        : 'http://localhost:5000';
    }
    return 'https://your-production-api.com';
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <AuthFormContainer
            title="Admin Password Recovery"
            subtitle="Enter your admin email to receive a reset code"
            containerStyle={styles.formContainer}
          >
            <AuthInput
              label="Admin Email"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error) setError('');
              }}
              placeholder="admin@example.com"
              icon="email"
              keyboardType="email-address"
              autoCapitalize="none"
              error={error}
              editable={!isLoading}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Recaptcha
              ref={recaptchaRef}
              siteKey={RECAPTCHA_SITE_KEY}
              baseUrl={getBaseUrl()} // Critical for local development
              onVerify={handleRecaptchaVerify}
              onExpire={() => {
                setRecaptchaStatus('Expired');
                setRecaptchaToken('');
                setError('Security check timed out. Please try again.');
              }}
              onError={(error) => {
                setRecaptchaStatus(`Error: ${error?.message || 'Unknown error'}`);
                setRecaptchaToken('');
                setError('Security verification failed. Please try again.');
              }}
              size="normal"
              theme="light"
              loadingComponent={
                <View style={styles.recaptchaLoading}>
                  <ActivityIndicator size="large" color="#003366" />
                  <Text style={styles.loadingText}>Loading security verification...</Text>
                </View>
              }
            />

            <AuthButton
              title={
                cooldown > 0 
                  ? `Resend in ${cooldown}s` 
                  : `Send Verification Code`
              }
              onPress={handleSubmit}
              loading={isLoading}
              disabled={isLoading || cooldown > 0}
              buttonStyle={[
                styles.button, 
                (cooldown > 0 || isLoading) && styles.disabledButton
              ]}
            />

            <View style={styles.securityTips}>
              <Text style={styles.tipTitle}>Admin Security Notes:</Text>
              <Text style={styles.tip}>• Verification codes are sent only to registered admin emails</Text>
              <Text style={styles.tip}>• Check your email spam folder if you don't see the code</Text>
              <Text style={styles.tip}>• Code expires in {OTP_VALIDITY_MINUTES} minutes</Text>
              <Text style={styles.tip}>• Contact system administrator for assistance</Text>
            </View>

            <AuthLink
              text="Remember your password?"
              linkText="Back to Admin Login"
              onPress={() => navigation.navigate('AdminLogin')}
              containerStyle={styles.loginLink}
            />
          </AuthFormContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 20,
  },
  formContainer: {
    padding: 25,
    margin: 20,
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3
  },
  button: {
    backgroundColor: '#003366',
    borderRadius: 8,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  disabledButton: {
    backgroundColor: '#cccccc',
  },
  securityTips: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#f0f8ff',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#003366',
  },
  tipTitle: {
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#003366',
    fontSize: 16,
  },
  tip: {
    color: '#555',
    marginLeft: 10,
    marginBottom: 3,
    fontSize: 14,
  },
  loginLink: {
    marginTop: 20,
  },
  errorText: {
    color: '#ff4444',
    marginTop: 5,
    fontSize: 12,
    marginBottom: 10,
  },
  recaptchaLoading: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#003366',
  }
});

export default AdminForgotPasswordScreen;