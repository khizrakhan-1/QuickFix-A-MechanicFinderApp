import React, { useState, useEffect, useCallback } from 'react'; 
import { 
  View, Text, StyleSheet, KeyboardAvoidingView, ScrollView, Alert, 
  Platform, TouchableWithoutFeedback, Keyboard, ActivityIndicator,
  Linking, TextInput
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AuthFormContainer from '../components/AuthFormContainer';
import AuthInput from '../components/AuthInput';
import AuthButton from '../components/AuthButton';
import AuthLink from '../components/AuthLink';
import { useAuth } from '../../context/AuthContext';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';

const VERIFICATION_STATES = {
  NOT_STARTED: 'NOT_STARTED',
  CODE_SENT: 'CODE_SENT',
  VERIFIED: 'VERIFIED'
};

const ForgotPasswordScreen = () => {
  const navigation = useNavigation();
  
  const { 
    requestPasswordReset,
    verifyPasswordResetOtp,
    completePasswordReset, // Use this instead of resetPasswordWithToken
    isLoading, 
    error, 
    clearError,
    resendPasswordResetOtp,
    clearResetPasswordData,
    getResetPasswordStep,
    isResetPasswordInProgress,
    resetPasswordData // Get the reset data from context
  } = useAuth();
  
  const [email, setEmail] = useState('');
  const [localError, setLocalError] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationState, setVerificationState] = useState(VERIFICATION_STATES.NOT_STARTED);
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  
  const COOLDOWN_DURATION = 60;
  const OTP_VALIDITY_MINUTES = 15;

  // Check if there's an existing reset password session
  useEffect(() => {
    const checkExistingSession = async () => {
      if (isResetPasswordInProgress()) {
        const step = getResetPasswordStep();
        if (step === 'otp_sent') {
          setVerificationState(VERIFICATION_STATES.CODE_SENT);
        } else if (step === 'otp_verified') {
          setVerificationState(VERIFICATION_STATES.VERIFIED);
        }
      }
    };
    
    checkExistingSession();
  }, []);

  // Cooldown timer
  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Clear error when component unmounts
  useEffect(() => {
    return () => {
      clearError();
    };
  }, []);

  // Enhanced error handling
  useEffect(() => {
    if (error) {
      // Handle admin-specific errors gracefully
      if (error.includes('SUPER_ADMIN_APPROVAL_REQUIRED') || error.includes('super administrator')) {
        Alert.alert(
          'Admin Account', 
          'Please contact super administrator for password reset assistance.',
          [
            { text: 'OK' },
            {
              text: 'Contact Support',
              onPress: () => Linking.openURL('mailto:admin-support@example.com')
            }
          ]
        );
      } else if (error.includes('PERMISSION_DENIED') || error.includes('not available')) {
        Alert.alert(
          'Access Denied', 
          'Password reset not available for this account type.',
          [{ text: 'OK' }]
        );
      } else {
        // Generic error handling
        Alert.alert('Error', error || 'Failed to send reset code');
      }
      clearError();
    }
  }, [error]);

  const validateEmail = useCallback(() => {
    if (!email.trim()) {
      setLocalError('Email is required');
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setLocalError('Please enter a valid email');
      return false;
    }
    setLocalError('');
    return true;
  }, [email]);

  const validatePassword = useCallback(() => {
    const errors = {};
    
    if (!newPassword) {
      errors.newPassword = 'Password is required';
    } else if (newPassword.length < 6) {
      errors.newPassword = 'Minimum 6 characters';
    }
    
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm password';
    } else if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  }, [newPassword, confirmPassword]);

  const handlePasswordResetRequest = async () => {
    try {
      setIsSubmitting(true);
      
      // Use the requestPasswordReset method from AuthContext
      const result = await requestPasswordReset(email);
      
      if (result.success) {
        setCooldown(COOLDOWN_DURATION);
        setVerificationState(VERIFICATION_STATES.CODE_SENT);
        Alert.alert('Success', 'Verification code sent to your email');
      }
      return result;
    } catch (error) {
      console.log('Password reset error:', error);
      throw new Error(error.message || 'Password reset failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    try {
      setIsSubmitting(true);
      const result = await resendPasswordResetOtp();
      
      if (result.success) {
        setCooldown(COOLDOWN_DURATION);
        Alert.alert('Success', 'New verification code sent');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to resend code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode || verificationCode.length < 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit verification code');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await verifyPasswordResetOtp(verificationCode);
      
      if (result.success) {
        setVerificationState(VERIFICATION_STATES.VERIFIED);
        Alert.alert('Success', 'Email verified successfully');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Verification failed. Please check the code and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    if (!validatePassword()) return;

    try {
      setIsSubmitting(true);
      
      // Use the completePasswordReset method which handles the token internally
      const result = await completePasswordReset(newPassword, confirmPassword);
      
      if (result.success) {
        Alert.alert(
          'Success', 
          'Password reset successfully!',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
        // Clear the reset password data after successful reset
        clearResetPasswordData();
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to reset password');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = useCallback(async () => {
    if (cooldown > 0 || !validateEmail()) return;

    try {
      await handlePasswordResetRequest();
    } catch (err) {
      console.log('Password reset error:', err);
      setLocalError(err.message || 'Failed to send reset code');
    }
  }, [cooldown, validateEmail, email]);

  const renderEmailSection = () => (
    <>
      <AuthInput
        label="Email"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (localError) setLocalError('');
        }}
        placeholder="your@email.com"
        icon="email"
        keyboardType="email-address"
        autoCapitalize="none"
        error={localError}
        editable={!isSubmitting && verificationState === VERIFICATION_STATES.NOT_STARTED}
      />

      {localError ? <Text style={styles.errorText}>{localError}</Text> : null}

      <AuthButton
        title={
          cooldown > 0 
            ? `Resend in ${cooldown}s` 
            : `Send Verification Code`
        }
        onPress={handleSubmit}
        loading={isSubmitting || isLoading}
        disabled={isSubmitting || isLoading || cooldown > 0 || verificationState !== VERIFICATION_STATES.NOT_STARTED}
        buttonStyle={[
          styles.button, 
          (cooldown > 0 || isSubmitting || isLoading) && styles.disabledButton
        ]}
      />
    </>
  );

  const renderVerificationSection = () => (
    <>
      <View style={styles.otpContainer}>
        <Text style={styles.otpLabel}>Verification Code</Text>
        <TextInput
          style={styles.otpInput}
          placeholder="Enter 6-digit code"
          value={verificationCode}
          onChangeText={setVerificationCode}
          keyboardType="number-pad"
          maxLength={6}
          placeholderTextColor="#999"
          editable={!isSubmitting}
        />
        
        <View style={styles.buttonRow}>
          <AuthButton
            title="Resend Code"
            onPress={handleResendCode}
            loading={isSubmitting}
            disabled={isSubmitting || cooldown > 0}
            buttonStyle={[styles.secondaryButton, cooldown > 0 && styles.disabledButton]}
            textStyle={styles.secondaryButtonText}
          />
          
          <AuthButton
            title={isSubmitting ? "Verifying..." : "Verify Code"}
            onPress={handleVerifyCode}
            loading={isSubmitting}
            disabled={isSubmitting || verificationCode.length < 6}
            buttonStyle={styles.verifyButton}
          />
        </View>
      </View>

      {cooldown > 0 && (
        <Text style={styles.cooldownText}>
          Resend available in {cooldown} seconds
        </Text>
      )}
    </>
  );

  const renderPasswordSection = () => (
    <>
      <AuthInput
        label="New Password"
        value={newPassword}
        onChangeText={setNewPassword}
        placeholder="Enter new password"
        icon="lock"
        secureTextEntry={!showPassword}
        showPasswordToggle={true}
        onTogglePassword={() => setShowPassword(!showPassword)}
        error={passwordErrors.newPassword}
        editable={!isSubmitting}
      />

      {newPassword.length > 0 && (
        <PasswordStrengthMeter password={newPassword} />
      )}

      <AuthInput
        label="Confirm Password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder="Confirm new password"
        icon="lock"
        secureTextEntry={!showConfirmPassword}
        showPasswordToggle={true}
        onTogglePassword={() => setShowConfirmPassword(!showConfirmPassword)}
        error={passwordErrors.confirmPassword}
        editable={!isSubmitting}
      />

      <AuthButton
        title="Reset Password"
        onPress={handleResetPassword}
        loading={isSubmitting}
        disabled={isSubmitting}
        buttonStyle={styles.resetButton}
      />
    </>
  );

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
            title="Forgot Your Password"
            subtitle={
              verificationState === VERIFICATION_STATES.VERIFIED 
                ? "Set your new password" 
                : verificationState === VERIFICATION_STATES.CODE_SENT
                ? "Enter verification code"
                : "Enter your email to receive a reset code"
            }
            containerStyle={styles.formContainer}
          >
            {verificationState === VERIFICATION_STATES.NOT_STARTED && renderEmailSection()}
            
            {verificationState === VERIFICATION_STATES.CODE_SENT && renderVerificationSection()}
            
            {verificationState === VERIFICATION_STATES.VERIFIED && renderPasswordSection()}

            <View style={styles.securityTips}>
              <Text style={styles.tipTitle}>Security Tips:</Text>
              <Text style={styles.tip}>• Check your spam/junk folder</Text>
              <Text style={styles.tip}>• Codes expire in {OTP_VALIDITY_MINUTES} minutes</Text>
              <Text style={styles.tip}>• Never share your verification code</Text>
            </View>

            <AuthLink
              text="Remember your password?"
              linkText="Log In"
              onPress={() => navigation.navigate('Login')}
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
  resetButton: {
    backgroundColor: '#003366',
    borderRadius: 8,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  verifyButton: {
    backgroundColor: '#003366',
    borderRadius: 8,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    flex: 1,
    marginLeft: 5,
  },
  secondaryButton: {
    backgroundColor: '#6c757d',
    borderRadius: 8,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    flex: 1,
    marginRight: 5,
  },
  secondaryButtonText: {
    color: '#fff',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  otpContainer: {
    marginBottom: 25,
  },
  otpLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
    color: '#333',
  },
  otpInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    textAlign: 'center',
  },
  cooldownText: {
    textAlign: 'center',
    color: '#666',
    marginTop: 10,
    fontSize: 12,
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
  }
});

export default ForgotPasswordScreen;