import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Alert, 
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform 
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext'; // Use AuthContext instead of direct API import

const OTPVerificationScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { email, purpose = 'verification' } = route.params || {};

  // Get methods from AuthContext
  const { 
    sendVerificationEmail, 
    verifyEmail, 
    isLoading, 
    error, 
    clearError 
  } = useAuth();

  // OTP state
  const [otp, setOtp] = useState('');
  const [otpExpiryTime, setOtpExpiryTime] = useState(null);
  const [resendAttempts, setResendAttempts] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isResendDisabled, setIsResendDisabled] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [localError, setLocalError] = useState('');
  
  // Constants
  const OTP_VALIDITY_MINUTES = 10;
  const MAX_RESEND_ATTEMPTS = 3;
  const RESEND_COOLDOWN_SECONDS = 60;
  
  const otpInputRef = useRef(null);

  // Handle errors from AuthContext
  useEffect(() => {
    if (error) {
      setLocalError(error);
      Alert.alert('Error', error);
      clearError();
    }
  }, [error]);

  // Initialize OTP verification
  useEffect(() => {
    if (email) {
      sendOtp();
    } else {
      Alert.alert('Error', 'Email is required for OTP verification');
      navigation.goBack();
    }
  }, [email]);

  // Countdown timer effect
  useEffect(() => {
    if (!otpExpiryTime) return;

    const timer = setInterval(() => {
      const now = new Date().getTime();
      const remaining = Math.max(0, otpExpiryTime - now);
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [otpExpiryTime]);

  // Format time as MM:SS
  const formatTime = (milliseconds) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Send OTP via AuthContext
  const sendOtp = async () => {
    if (!email) return;
    
    setLocalError('');
    setIsSending(true);
    
    try {
      // Use AuthContext method
      const response = await sendVerificationEmail(email);
      
      // Calculate expiry time
      const expiryTime = new Date().getTime() + OTP_VALIDITY_MINUTES * 60 * 1000;
      setOtpExpiryTime(expiryTime);
      
      // Reset OTP field and focus
      setOtp('');
      if (otpInputRef.current) {
        otpInputRef.current.focus();
      }
      
      Alert.alert('Success', 'OTP sent to your email address');
    } catch (error) {
      const errorMessage = error.message || 'Failed to send OTP. Please try again.';
      setLocalError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setIsSending(false);
    }
  };

  // Handle OTP verification
  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      setLocalError('Please enter a valid 6-digit OTP');
      return;
    }

    setIsVerifying(true);
    setLocalError('');

    try {
      // Use AuthContext method for verification
      const response = await verifyEmail(email, otp);
      
      if (response.success) {
        if (purpose === 'verification') {
          Alert.alert('Success', 'Email verified successfully');
          navigation.navigate('Login', { email, verified: true });
        } else if (purpose === 'passwordReset') {
          // Navigate to reset password screen
          navigation.navigate('ResetPassword', { 
            email, 
            code: otp
          });
        }
      }
      
    } catch (error) {
      const errorMessage = error.message || 'Invalid OTP. Please try again.';
      setLocalError(errorMessage);
    } finally {
      setIsVerifying(false);
    }
  };

  // Handle resend OTP
  const handleResendOtp = async () => {
    if (resendAttempts >= MAX_RESEND_ATTEMPTS) {
      Alert.alert('Limit Exceeded', 'You have reached the maximum number of OTP resends.');
      return;
    }

    if (isResendDisabled) return;

    setResendAttempts(prev => prev + 1);
    setLocalError('');
    
    // Disable resend button temporarily
    setIsResendDisabled(true);
    
    await sendOtp();
    
    setTimeout(() => {
      setIsResendDisabled(false);
    }, RESEND_COOLDOWN_SECONDS * 1000);
  };

  // Handle OTP input change with validation
  const handleOtpChange = (text) => {
    // Only allow numbers and limit to 6 digits
    const numericText = text.replace(/[^0-9]/g, '');
    if (numericText.length <= 6) {
      setOtp(numericText);
      setLocalError('');
      
      // Auto-submit when 6 digits are entered
      if (numericText.length === 6) {
        handleVerifyOtp();
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.content}>
        <Text style={styles.title}>OTP Verification</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to{'\n'}
          <Text style={styles.emailText}>{email}</Text>
        </Text>
        
        <TextInput
          ref={otpInputRef}
          style={[styles.otpInput, localError ? styles.inputError : null]}
          placeholder="Enter 6-digit OTP"
          placeholderTextColor="#999"
          value={otp}
          onChangeText={handleOtpChange}
          keyboardType="number-pad"
          maxLength={6}
          autoFocus
          editable={!isVerifying && !isSending}
        />
        
        {localError ? <Text style={styles.errorText}>{localError}</Text> : null}
        
        <View style={styles.timerContainer}>
          {timeRemaining > 0 ? (
            <Text style={styles.timerText}>
              OTP expires in: {formatTime(timeRemaining)}
            </Text>
          ) : (
            <Text style={styles.expiredText}>OTP expired</Text>
          )}
        </View>
        
        <TouchableOpacity 
          style={[
            styles.verifyButton, 
            (!otp || otp.length !== 6 || timeRemaining <= 0 || isVerifying || isSending) && styles.buttonDisabled
          ]} 
          onPress={handleVerifyOtp}
          disabled={!otp || otp.length !== 6 || timeRemaining <= 0 || isVerifying || isSending}
        >
          {isVerifying ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Verify OTP</Text>
          )}
        </TouchableOpacity>
        
        <View style={styles.resendContainer}>
          <Text style={styles.resendText}>
            Didn't receive the code? 
          </Text>
          <TouchableOpacity 
            onPress={handleResendOtp}
            disabled={isResendDisabled || resendAttempts >= MAX_RESEND_ATTEMPTS || isSending}
          >
            <Text style={[
              styles.resendButtonText,
              (isResendDisabled || resendAttempts >= MAX_RESEND_ATTEMPTS || isSending) && styles.disabledResend
            ]}>
              {isSending ? 'Sending...' : 'Resend'}
              {resendAttempts > 0 && ` (${MAX_RESEND_ATTEMPTS - resendAttempts} left)`}
            </Text>
          </TouchableOpacity>
        </View>
        
        {isResendDisabled && (
          <Text style={styles.cooldownText}>
            Resend available in {RESEND_COOLDOWN_SECONDS} seconds
          </Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
    lineHeight: 24,
  },
  emailText: {
    fontWeight: '600',
    color: '#2196F3',
  },
  otpInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 18,
    fontSize: 20,
    marginBottom: 15,
    textAlign: 'center',
    backgroundColor: '#fff',
    fontWeight: '600',
    letterSpacing: 8,
  },
  inputError: {
    borderColor: '#dc3545',
  },
  errorText: {
    color: '#dc3545',
    textAlign: 'center',
    marginBottom: 15,
    fontSize: 14,
  },
  timerContainer: {
    marginBottom: 25,
    alignItems: 'center',
  },
  timerText: {
    color: '#4CAF50',
    fontSize: 15,
    fontWeight: '500',
  },
  expiredText: {
    color: '#F44336',
    fontSize: 15,
    fontWeight: '500',
  },
  verifyButton: {
    backgroundColor: '#2196F3',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.7,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  resendText: {
    color: '#666',
    fontSize: 14,
  },
  resendButtonText: {
    color: '#2196F3',
    marginLeft: 5,
    fontSize: 14,
    fontWeight: '600',
  },
  disabledResend: {
    color: '#ccc',
  },
  cooldownText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 13,
  },
});

export default OTPVerificationScreen;