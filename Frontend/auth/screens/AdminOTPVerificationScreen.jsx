import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Alert,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import AuthFormContainer from '../components/AuthFormContainer';
import AuthInput from '../components/AuthInput';
import AuthButton from '../components/AuthButton';
import AuthLink from '../components/AuthLink';
import { AdminAuthService } from '../../services/AdminAuthService';

const AdminOTPVerificationScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { email, otp: expectedOtp, expiryTime } = route.params;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(Math.max(0, Math.floor((expiryTime - Date.now()) / 1000)));

  const otpInputs = Array(6).fill(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleOtpChange = (index, value) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      this[`otpInput${index + 1}`].focus();
    }
  };

  const validateOtp = useCallback(() => {
    if (otp.some(digit => !digit)) {
      setError('Please enter complete OTP code');
      return false;
    }
    
    if (timeLeft <= 0) {
      setError('OTP has expired. Please request a new one.');
      return false;
    }
    
    setError('');
    return true;
  }, [otp, timeLeft]);

  const handleVerify = useCallback(async () => {
    if (!validateOtp()) return;

    setIsLoading(true);
    try {
      const enteredOtp = otp.join('');
      if (enteredOtp !== expectedOtp) {
        throw new Error('Invalid verification code');
      }

      navigation.navigate('AdminResetPassword', { email });
    } catch (err) {
      Alert.alert(
        'Verification Failed', 
        err.message || 'The code you entered is incorrect'
      );
    } finally {
      setIsLoading(false);
    }
  }, [otp, expectedOtp, validateOtp, navigation, email]);

  const handleResend = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await AdminAuthService.requestAdminPasswordReset({ email });
      if (!response?.otp) {
        throw new Error('Failed to resend OTP');
      }
      
      setTimeLeft(300); // 5 minutes
      Alert.alert('Success', 'A new verification code has been sent');
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to resend OTP');
    } finally {
      setIsLoading(false);
    }
  }, [email]);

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
            title="Admin Verification"
            subtitle={`Enter 6-digit code sent to ${email}`}
            containerStyle={styles.formContainer}
          >
            <View style={styles.otpContainer}>
              {otpInputs.map((_, index) => (
                <AuthInput
                  key={index}
                  ref={ref => (this[`otpInput${index}`] = ref)}
                  value={otp[index]}
                  onChangeText={(value) => handleOtpChange(index, value)}
                  placeholder="•"
                  keyboardType="number-pad"
                  maxLength={1}
                  inputStyle={styles.otpInput}
                  error={error && index === 0 ? error : ''}
                  editable={!isLoading && timeLeft > 0}
                />
              ))}
            </View>

            <Text style={styles.timeText}>
              {timeLeft > 0 
                ? `Code expires in ${Math.floor(timeLeft / 60)}:${(timeLeft % 60).toString().padStart(2, '0')}`
                : 'Code has expired'}
            </Text>

            <AuthButton
              title={isLoading ? "Verifying..." : "Verify Code"}
              onPress={handleVerify}
              loading={isLoading}
              disabled={isLoading || timeLeft <= 0}
            />

            <TouchableOpacity 
              style={styles.resendButton} 
              onPress={handleResend}
              disabled={isLoading || timeLeft > 0}
            >
              <Text style={styles.resendText}>Didn't receive code? Resend</Text>
            </TouchableOpacity>

            <AuthLink
              text="Back to"
              linkText="Admin Login"
              onPress={() => navigation.navigate('AdminLogin')}
              containerStyle={styles.backLink}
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
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  otpInput: {
    width: 45,
    height: 60,
    textAlign: 'center',
    fontSize: 24,
  },
  timeText: {
    textAlign: 'center',
    color: '#666',
    marginBottom: 20,
  },
  resendButton: {
    alignSelf: 'center',
    marginTop: 15,
  },
  resendText: {
    color: '#003366',
    fontWeight: '500',
  },
  backLink: {
    marginTop: 25,
  },
});

export default AdminOTPVerificationScreen;