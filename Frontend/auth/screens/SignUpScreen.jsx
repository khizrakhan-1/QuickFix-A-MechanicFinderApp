
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Platform,
  Dimensions,
  TouchableWithoutFeedback,
  Keyboard,
  TextInput
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AuthFormContainer from '../components/AuthFormContainer';
import AuthInput from '../components/AuthInput';
import AuthButton from '../components/AuthButton';
import UserTypeSelector from '../components/UserTypeSelector';
import AuthLink from '../components/AuthLink';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';
import PhoneInput from 'react-native-phone-number-input';

import { generateDeviceId } from '../../services/ApiService';
import { useAuth } from '../../context/AuthContext';
import { generatePassword } from '../utils/passwordGenerator';
import { debounce } from 'lodash';

const { height } = Dimensions.get('window');

const USER_TYPES = [
  { label: 'Customer', value: 'customer' },
  { label: 'Mechanic', value: 'mechanic' }
];

const VERIFICATION_STATES = {
  NOT_STARTED: 'NOT_STARTED',
  CODE_SENT: 'CODE_SENT',
  VERIFIED: 'VERIFIED'
};

const SignUpScreen = () => {
  const navigation = useNavigation();
  const { 
    isLoading, 
    error, 
    clearError,
    register,
    checkUsernameAvailability,
    checkEmailAvailability,
    sendVerificationEmail,
    verifyEmail
  } = useAuth();
  
  const phoneInput = useRef(null);
  const inputRefs = useRef({});
  const [deviceId, setDeviceId] = useState('');

  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    phone: '',
    countryCode: 'PK',
    rawPhone: '',
    password: '',
    confirmPassword: '',
    userType: 'customer',
    isGeneratedPassword: false
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState(null);
  const [verificationState, setVerificationState] = useState(VERIFICATION_STATES.NOT_STARTED);
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [phoneValid, setPhoneValid] = useState(false);
  const [isFormSubmitted, setIsFormSubmitted] = useState(false);

  useEffect(() => {
    const getDeviceId = async () => {
      const id = await generateDeviceId();
      setDeviceId(id);
    };
    getDeviceId();
  }, []);

  // Timer for resend cooldown
  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    return () => {
      clearError();
    };
  }, []);

  useEffect(() => {
    if (error) {
      Alert.alert('Signup Error', error);
      clearError();
    }
  }, [error]);

  const generateStrongPassword = () => {
    const password = generatePassword({
      length: 12,
      numbers: true,
      symbols: true,
      uppercase: true,
      lowercase: true
    });
    
    setFormData(prev => ({
      ...prev,
      password,
      confirmPassword: password,
      isGeneratedPassword: true
    }));
    setErrors(prev => ({
      ...prev,
      password: '',
      confirmPassword: ''
    }));
  };

  const checkUsernameAvailable = useCallback(
    debounce(async (username) => {
      if (username.length >= 5) {
        try {
          const response = await checkUsernameAvailability(username);
          setUsernameAvailable(response.available);
          setErrors(prev => ({ 
            ...prev, 
            username: response.available ? '' : 'Username is already taken' 
          }));
        } catch (error) {
          console.error('Username check failed', error);
          setUsernameAvailable(null);
          if (!error.message?.includes('Network error')) {
            setErrors(prev => ({ ...prev, username: 'Username check failed' }));
          }
        }
      }
    }, 500),
    [checkUsernameAvailability]
  );

  const checkEmailRegistered = useCallback(
    debounce(async (email) => {
      if (email && email.includes('@')) {
        try {
          const response = await checkEmailAvailability(email);
          if (response.registered) {
            setErrors(prev => ({ 
              ...prev, 
              email: 'Email is already registered' 
            }));
          } else {
            setErrors(prev => ({ 
              ...prev, 
              email: '' 
            }));
          }
        } catch (error) {
          console.error('Email check failed', error);
          if (!error.message?.includes('Network error')) {
            setErrors(prev => ({ ...prev, email: 'Email check failed' }));
          }
        }
      }
    }, 500),
    [checkEmailAvailability]
  );

  const handlePhoneChange = (text, country) => {
    const rawPhone = text.replace(/\D/g, '');
    const isValid = phoneInput.current?.isValidNumber(text);
    
    setFormData(prev => ({
      ...prev,
      phone: text,
      rawPhone,
      countryCode: country?.cca2 || 'PK'
    }));
    
    setPhoneValid(isValid || false);
    
    if (errors.phone) {
      setErrors(prev => ({ 
        ...prev, 
        phone: isValid ? '' : 'Invalid phone number' 
      }));
    }
  };

  const validateField = (field, value) => {
    const validators = {
      username: (val) => {
        if (!val) return 'Username is required';
        if (val.length < 5) return 'Minimum 5 characters';
        if (!/^[a-zA-Z0-9_.-]+$/.test(val)) return 'Only letters, numbers, ., _, - allowed';
        if (usernameAvailable === false) return 'Username is already taken';
        return '';
      },
      fullName: (val) => {
        if (!val) return 'Full name is required';
        if (val.length < 3) return 'Minimum 3 characters';
        if (!/^[a-zA-Z\s'-]+$/.test(val)) return 'Only letters, spaces, hyphens allowed';
        return '';
      },
      email: (val) => {
        if (!val) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'Invalid email format';
        return '';
      },
      phone: (val) => {
        if (!val) return 'Phone number is required';
        if (!phoneValid) return 'Invalid phone number';
        return '';
      },
      password: (val) => {
        if (!val) return 'Password is required';
        if (val.length < 8) return 'Minimum 8 characters';
        if (!/[A-Z]/.test(val)) return 'Requires uppercase letter';
        if (!/[a-z]/.test(val)) return 'Requires lowercase letter';
        if (!/[0-9]/.test(val)) return 'Requires number';
        if (!/[!@#$%^&*]/.test(val)) return 'Requires special character';
        return '';
      },
      confirmPassword: (val) => {
        if (!val) return 'Please confirm password';
        if (val !== formData.password) return 'Passwords do not match';
        return '';
      }
    };
    return validators[field]?.(value) || '';
  };

  const validateForm = () => {
    Keyboard.dismiss();
    const newErrors = {};
    let isValid = true;

    Object.keys(formData).forEach(field => {
      if (field !== 'userType' && field !== 'countryCode' && field !== 'rawPhone' && field !== 'isGeneratedPassword') {
        newErrors[field] = validateField(field, formData[field]);
        if (newErrors[field]) isValid = false;
      }
    });

    if (!phoneValid && formData.phone) {
      newErrors.phone = 'Invalid phone number';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSendEmailVerification = async () => {
    if (!formData.email || errors.email) {
      Alert.alert('Error', 'Please enter a valid email address first');
      return;
    }
    
    try {
      setIsVerifying(true);
      const response = await sendVerificationEmail(formData.email, formData.username);
      
      setVerificationState(VERIFICATION_STATES.CODE_SENT);
      setResendCooldown(60); 
      Alert.alert('Verification Sent', 'Check your email for the 6-digit verification code');
    } catch (error) {
      const errorMsg = error.message || 'Failed to send verification email';
      Alert.alert('Error', errorMsg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleVerifyEmailCode = async () => {
  if (!verificationCode || verificationCode.length !== 6) {
    Alert.alert('Error', 'Please enter the complete 6-digit verification code');
    return;
  }

  try {
    setIsVerifying(true);
    const response = await verifyEmail(formData.email, verificationCode);
    
    if (response.success) {
      setVerificationState(VERIFICATION_STATES.VERIFIED);
      
      if (response.token && response.data?.user) {
        Alert.alert('Success', 'Email verified successfully! You can now log in.');
        navigation.navigate('Login', { 
          preVerifiedEmail: formData.email,
          message: 'Email verified. Please log in to continue.'
        });
      } else {
        Alert.alert('Success', 'Email verified successfully!');
        
        setTimeout(() => {
          handleSignUp();
        }, 1500);
      }
    }
  } catch (error) {
    const errorMsg = error.message || 'Verification failed. Please check the code and try again.';
    Alert.alert('Error', errorMsg);
  } finally {
    setIsVerifying(false);
  }
};
  const handleContinue = async () => {
    console.log('=== handleContinue called ===');
    
    if (!validateForm()) {
      console.log('Form validation failed');
      return;
    }

    if (verificationState === VERIFICATION_STATES.NOT_STARTED) {
      console.log('Sending email verification...');
      await handleSendEmailVerification();
      return;
    }

    if (verificationState === VERIFICATION_STATES.CODE_SENT) {
      console.log('Waiting for email verification...');
      Alert.alert('Verification Required', 'Please verify your email using the code sent to your email address');
      return;
    }

    if (verificationState === VERIFICATION_STATES.VERIFIED) {
      console.log('Email verified, proceeding to registration...');
      await handleSignUp();
    }
  };
const handleSignUp = async () => {
  if (!validateForm() || verificationState !== VERIFICATION_STATES.VERIFIED) {
    return;
  }

  try {
    setIsFormSubmitted(true);
    
    const userData = {
      username: formData.username,
      email: formData.email,
      password: formData.password,
      fullName: formData.fullName,
      phone: formData.rawPhone,
      countryCode: formData.countryCode,
      userType: formData.userType,
      deviceId,
    };
    
    const result = await register(userData);
    
    if (result.success) {
      
      if (formData.userType === 'mechanic') {
        navigation.replace('MechanicEligibility', {
          email: formData.email,
          fullName: formData.fullName,
          phone: formData.phone,
          countryCode: formData.countryCode,
          isEmailEditable: false,
          token: result.token
        });
      } else {
        navigation.replace('MainApp');
      }
    }
  } catch (error) {
    console.error('Signup error:', error);
    Alert.alert('Signup Error', error.message || 'Registration failed. Please try again.');
  } finally {
    setIsFormSubmitted(false);
  }
};
  const getButtonTitle = () => {
    if (isFormSubmitted) return "Creating Account...";
    
    switch (verificationState) {
      case VERIFICATION_STATES.NOT_STARTED:
        return "Send Verification Code";
      case VERIFICATION_STATES.CODE_SENT:
        return "Verify & Create Account";
      case VERIFICATION_STATES.VERIFIED:
        return formData.userType === 'mechanic' ? "Create Mechanic Account" : "Create Customer Account";
      default:
        return "Continue";
    }
  };

const isButtonDisabled = () => {
  if (isLoading || isFormSubmitted) return true;

  if (verificationState === VERIFICATION_STATES.NOT_STARTED) {
    const hasBasicErrors = Object.keys(errors).some(key => 
      key !== 'password' && key !== 'confirmPassword' && errors[key]
    );
    return !formData.email || !!errors.email || hasBasicErrors;
  }

  if (verificationState === VERIFICATION_STATES.CODE_SENT) {
    return verificationCode.length !== 6;
  }
  
  return false;
};

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.innerContainer}>
            <AuthFormContainer 
              title="Create Account" 
              subtitle="Join QuickFix to get started"
              containerStyle={styles.formContainer}
            >
              <UserTypeSelector
                options={USER_TYPES}
                selectedValue={formData.userType}
                onSelect={(value) => setFormData(prev => ({ ...prev, userType: value }))}
              />

              <AuthInput
                label="Username"
                value={formData.username}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, username: text }));
                  if (errors.username) setErrors(prev => ({ ...prev, username: '' }));
                  if (text.length >= 5) checkUsernameAvailable(text);
                }}
                placeholder="username (5-30 chars)"
                icon="person"
                autoCapitalize="none"
                autoCorrect={false}
                error={errors.username}
                returnKeyType="next"
                onSubmitEditing={() => inputRefs.current.email?.focus()}
                ref={el => inputRefs.current.username = el}
                rightIcon={
                  usernameAvailable === true ? (
                    <Icon name="check-circle" size={20} color="green" />
                  ) : usernameAvailable === false ? (
                    <Icon name="cancel" size={20} color="red" />
                  ) : null
                }
                editable={verificationState !== VERIFICATION_STATES.VERIFIED}
              />

              <View style={styles.emailContainer}>
                <AuthInput
                  label="Email"
                  value={formData.email}
                  onChangeText={(text) => {
                    setFormData(prev => ({ ...prev, email: text }));
                    if (errors.email) setErrors(prev => ({ ...prev, email: '' }));
                    // Reset verification state if email changes after verification
                    if (verificationState !== VERIFICATION_STATES.NOT_STARTED) {
                      setVerificationState(VERIFICATION_STATES.NOT_STARTED);
                      setVerificationCode('');
                    }
                    checkEmailRegistered(text);
                  }}
                  placeholder="your@email.com"
                  icon="email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  error={errors.email}
                  returnKeyType="next"
                  ref={el => inputRefs.current.email = el}
                  editable={verificationState !== VERIFICATION_STATES.VERIFIED}
                  rightIcon={
                    verificationState === VERIFICATION_STATES.VERIFIED ? (
                      <View style={styles.verifiedContainer}>
                        <Icon name="check-circle" size={20} color="green" />
                        <Text style={styles.verifiedText}>Verified</Text>
                      </View>
                    ) : null
                  }
                />

                {/* OTP Verification Section */}
                {verificationState === VERIFICATION_STATES.CODE_SENT && (
                  <View style={styles.otpContainer}>
                    <Text style={styles.otpTitle}>Email Verification</Text>
                    <Text style={styles.otpSubtitle}>
                      Enter the 6-digit code sent to {formData.email}
                    </Text>
                    
                    <View style={styles.otpInputContainer}>
                      <TextInput
                        style={styles.otpInput}
                        placeholder="000000"
                        value={verificationCode}
                        onChangeText={(text) => {
                          // Only allow numbers and limit to 6 digits
                          const cleanedText = text.replace(/[^0-9]/g, '').substring(0, 6);
                          setVerificationCode(cleanedText);
                        }}
                        keyboardType="number-pad"
                        maxLength={6}
                        placeholderTextColor="#999"
                        textAlign="center"
                        fontSize={18}
                        letterSpacing={2}
                      />
                      
                      <TouchableOpacity
                        style={[
                          styles.verifyCodeButton,
                          (isVerifying || verificationCode.length !== 6) && styles.verifyCodeButtonDisabled
                        ]}
                        onPress={handleVerifyEmailCode}
                        disabled={isVerifying || verificationCode.length !== 6}
                      >
                        {isVerifying ? (
                          <ActivityIndicator size="small" color="white" />
                        ) : (
                          <Text style={styles.verifyCodeButtonText}>Verify</Text>
                        )}
                      </TouchableOpacity>
                    </View>

                    <View style={styles.resendContainer}>
                      {resendCooldown > 0 ? (
                        <Text style={styles.resendText}>
                          Resend code in {formatTime(resendCooldown)}
                        </Text>
                      ) : (
                        <TouchableOpacity onPress={handleSendEmailVerification}>
                          <Text style={styles.resendLink}>Didn't receive code? Resend</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )}
              </View>

              <View style={styles.phoneInputContainer}>
                <Text style={styles.phoneLabel}>Phone *</Text>
                <PhoneInput
                  ref={phoneInput}
                  defaultValue={formData.phone}
                  defaultCode="PK"
                  layout="first"
                  onChangeText={(text) => {
                    setFormData(prev => ({ ...prev, phone: text }));
                    if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
                  }}
                  onChangeFormattedText={handlePhoneChange}
                  containerStyle={styles.phoneContainer}
                  textContainerStyle={styles.phoneTextContainer}
                  textInputStyle={styles.phoneTextInput}
                  codeTextStyle={styles.phoneCodeText}
                  withDarkTheme={false}
                  withShadow={false}
                  autoFocus={false}
                  editable={verificationState !== VERIFICATION_STATES.VERIFIED}
                />
                {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
              </View>

              <AuthInput
                label="Full Name"
                value={formData.fullName}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, fullName: text }));
                  if (errors.fullName) setErrors(prev => ({ ...prev, fullName: '' }));
                }}
                placeholder="First Last"
                icon="badge"
                error={errors.fullName}
                returnKeyType="next"
                ref={el => inputRefs.current.fullName = el}
                autoCapitalize="words"
                editable={verificationState !== VERIFICATION_STATES.VERIFIED}
              />

              <AuthInput
                label="Password"
                value={formData.password}
                onChangeText={(text) => {
                  setFormData(prev => ({
                    ...prev,
                    password: text,
                    isGeneratedPassword: false
                  }));
                  if (errors.password) setErrors(prev => ({ ...prev, password: '' }));
                }}
                placeholder="Create password (8+ chars)"
                icon="lock"
                secureTextEntry={!showPassword}
                showPasswordToggle={true}
                onTogglePassword={() => setShowPassword(!showPassword)}
                error={errors.password}
                returnKeyType="next"
                ref={el => inputRefs.current.password = el}
                textContentType="newPassword"
                autoComplete="password-new"
                rightIcon={
                  verificationState !== VERIFICATION_STATES.VERIFIED && (
                    <TouchableOpacity onPress={generateStrongPassword}>
                      <Icon name="autorenew" size={20} color="#003366" />
                    </TouchableOpacity>
                  )
                }
                editable={verificationState !== VERIFICATION_STATES.VERIFIED}
              />
              
              {formData.password && verificationState !== VERIFICATION_STATES.VERIFIED && (
                <PasswordStrengthMeter password={formData.password} />
              )}

              <AuthInput
                label="Confirm Password"
                value={formData.confirmPassword}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, confirmPassword: text }));
                  if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: '' }));
                }}
                placeholder="Confirm password"
                icon="lock"
                secureTextEntry={!showConfirmPassword}
                showPasswordToggle={true}
                onTogglePassword={() => setShowConfirmPassword(!showConfirmPassword)}
                error={errors.confirmPassword}
                returnKeyType="done"
                ref={el => inputRefs.current.confirmPassword = el}
                editable={verificationState !== VERIFICATION_STATES.VERIFIED}
              />

              <View style={styles.buttonContainer}>
                <AuthButton
                  title={getButtonTitle()}
                  onPress={verificationState === VERIFICATION_STATES.CODE_SENT ? handleVerifyEmailCode : handleContinue}
                  loading={isLoading || isFormSubmitted}
                  disabled={isButtonDisabled()}
                />
              </View>

              <AuthLink
                text="Already have an account?"
                linkText="Log In"
                onPress={() => navigation.navigate('Login')}
              />

              {(isLoading || isFormSubmitted) && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color="#FFFFFF" />
                </View>
              )}
            </AuthFormContainer>
          </View>
        </TouchableWithoutFeedback>
      </ScrollView>
    </KeyboardAvoidingView>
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
  },
  innerContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 25,
    margin: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3
  },
  emailContainer: {
    marginBottom: 15,
  },
  verifiedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  verifiedText: {
    marginLeft: 5,
    color: 'green',
    fontSize: 12,
    fontWeight: '500',
  },
  otpContainer: {
    marginTop: 15,
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  otpTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    textAlign: 'center',
    marginBottom: 5,
  },
  otpSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  otpInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  otpInput: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 2,
    marginRight: 10,
  },
  verifyCodeButton: {
    backgroundColor: '#003366',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyCodeButtonDisabled: {
    backgroundColor: '#cccccc',
  },
  verifyCodeButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  resendContainer: {
    alignItems: 'center',
  },
  resendText: {
    fontSize: 14,
    color: '#666',
  },
  resendLink: {
    fontSize: 14,
    color: '#003366',
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  phoneInputContainer: {
    marginBottom: 15,
  },
  phoneLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
    color: '#333',
  },
  phoneContainer: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  phoneTextContainer: {
    backgroundColor: '#fff',
    paddingVertical: 0,
    height: 48,
  },
  phoneTextInput: {
    height: 48,
  },
  phoneCodeText: {
    height: 25,
  },
  buttonContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    marginTop: 5,
  },
});

export default SignUpScreen;