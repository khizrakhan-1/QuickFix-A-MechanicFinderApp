import React, { useState, useEffect, useCallback, useRef } from 'react'; 
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform,
  Alert,
  Dimensions,
  ScrollView,
  ActivityIndicator,
  Keyboard
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AuthInput from '../components/AuthInput';
import AuthButton from '../components/AuthButton';
import UserTypeSelector from '../components/UserTypeSelector';
import AuthLink from '../components/AuthLink';
import AuthFormContainer from '../components/AuthFormContainer';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

const USER_TYPES = [
  { label: 'Customer', value: 'customer' },
  { label: 'Mechanic', value: 'mechanic' },
  { label: 'Admin', value: 'admin' }
];

const FIELD_CONSTRAINTS = {
  USERNAME: {
    MAX_LENGTH: 30,
    ALLOWED_CHARS: /^[a-zA-Z0-9_.-]+$/,
    MIN_LENGTH: 3
  },
  EMAIL: {
    MAX_LENGTH: 254,
    REGEX: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  },
  PASSWORD: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128
  }
};

const LoginScreen = ({ navigation }) => {
  const { 
    login, 
    isLoading, 
    error, 
    clearError,
    user,
    isAuthenticated,
    loginResult
  } = useAuth();
  
  const [formData, setFormData] = useState({
    emailOrUsername: '',
    password: '',
    userType: 'customer',
    rememberMe: false
  });
  
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [hasNavigated, setHasNavigated] = useState(false);
  const scrollViewRef = useRef(null);

  const isAdmin = formData.userType === 'admin';

  // Check for saved credentials
  const checkSavedCredentials = useCallback(async () => {
    try {
      const savedUsername = await AsyncStorage.getItem('savedUsername');
      const savedUserType = await AsyncStorage.getItem('savedUserType');
      
      if (savedUsername) {
        setFormData(prev => ({
          ...prev,
          emailOrUsername: savedUsername,
          userType: savedUserType || 'customer',
          rememberMe: true
        }));
      }
    } catch (error) {
      console.error('Error loading saved credentials:', error);
    }
  }, []);

  // Form validation function
  const validateForm = useCallback(() => {
    const newErrors = {};
    
    if (!formData.emailOrUsername.trim()) {
      newErrors.emailOrUsername = formData.emailOrUsername.includes('@') 
        ? 'Email is required' 
        : 'Username is required';
    } else if (formData.emailOrUsername.includes('@')) {
      if (!FIELD_CONSTRAINTS.EMAIL.REGEX.test(formData.emailOrUsername)) {
        newErrors.emailOrUsername = 'Please enter a valid email address';
      }
    } else {
      if (formData.emailOrUsername.length < FIELD_CONSTRAINTS.USERNAME.MIN_LENGTH) {
        newErrors.emailOrUsername = `Username must be at least ${FIELD_CONSTRAINTS.USERNAME.MIN_LENGTH} characters`;
      } else if (!FIELD_CONSTRAINTS.USERNAME.ALLOWED_CHARS.test(formData.emailOrUsername)) {
        newErrors.emailOrUsername = 'Username can only contain letters, numbers, periods, underscores, and hyphens';
      }
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < FIELD_CONSTRAINTS.PASSWORD.MIN_LENGTH) {
      newErrors.password = `Password must be at least ${FIELD_CONSTRAINTS.PASSWORD.MIN_LENGTH} characters`;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData.emailOrUsername, formData.password]);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow', 
      () => scrollViewRef.current?.scrollToEnd({ animated: true })
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide', 
      () => {}
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  useEffect(() => {
    checkSavedCredentials();
  }, [checkSavedCredentials]);

  useEffect(() => {
    return () => {
      clearError();
    };
  }, []);

  // SIMPLIFIED NAVIGATION LOGIC - FIXED
useEffect(() => {
  if (isAuthenticated && user && !hasNavigated) {
    console.log('Navigation triggered - User authenticated');
    setHasNavigated(true);
    
    const navigateBasedOnUserType = () => {
      if (user.userType === 'mechanic') {
        // For mechanics, check if they need to submit eligibility
        if (!user.mechanicEligibilitySubmitted || user.mechanicStatus === 'not_submitted') {
          navigation.replace('MechanicEligibility');
        } else {
          navigation.replace('MechanicDashboard', {
            status: user.mechanicStatus || 'pending'
          });
        }
      } else if (user.userType === 'admin') {
        navigation.replace('AdminApp');
      } else {
        navigation.replace('MainApp');
      }
    };
    
    navigateBasedOnUserType();
  }
}, [isAuthenticated, user, navigation, hasNavigated]);

  const handleLogin = async () => {
    if (!validateForm()) return;

    try {
      setIsLoggingIn(true);
      setHasNavigated(false);
      
      const result = await login(
        formData.emailOrUsername, 
        formData.password, 
        formData.userType
      );
      
      // Save credentials if remember me is checked
      if (formData.rememberMe) {
        await AsyncStorage.setItem('savedUsername', formData.emailOrUsername);
        await AsyncStorage.setItem('savedUserType', formData.userType);
      } else {
        await AsyncStorage.removeItem('savedUsername');
        await AsyncStorage.removeItem('savedUserType');
      }

      // If login result indicates eligibility requirement, navigation will be handled by the useEffect
      if (result && result.requiresEligibility) {
        console.log('Login result indicates eligibility required');
      }

    } catch (error) {
      setIsLoggingIn(false);
      setHasNavigated(false);
      console.error('Login error:', error);
      
      // Enhanced error handling
      if (error.message === 'PENDING_APPROVAL') {
        navigation.replace('MechanicDashboard', { 
          status: 'pending',
          message: 'Your mechanic application is under review. Please wait for approval.'
        });
      } else if (error.message.includes('REQUIRES_ELIGIBILITY') || 
                 error.message.includes('not_submitted')) {
        // Get token for eligibility screen
        const token = await AsyncStorage.getItem('@authToken');
        navigation.replace('MechanicEligibility', {
          token: token,
          email: formData.emailOrUsername.includes('@') ? formData.emailOrUsername : '',
          fullName: '',
          phone: '',
          countryCode: 'PK',
          isEmailEditable: false
        });
      } else if (error.message === 'ACCOUNT_SUSPENDED' || error.message === 'ACCOUNT_BANNED') {
        Alert.alert(
          'Account Suspended', 
          'Your account has been suspended. Please contact support for assistance.',
          [{ text: 'OK' }]
        );
      } else if (error.message.includes('not have admin privileges')) {
        Alert.alert(
          'Access Denied',
          'You do not have administrator privileges. Please log in with a different account type.'
        );
      } else if (error.message.includes('500') || error.message.includes('Server error')) {
        Alert.alert(
          'Server Error', 
          'Unable to connect to server. Please try again later.',
          [{ text: 'OK' }]
        );
      } else if (error.message.includes('Invalid credentials')) {
        Alert.alert(
          'Login Failed',
          'Invalid email/username or password. Please check your credentials and try again.'
        );
      } else {
        Alert.alert('Login Failed', error.message || 'An unexpected error occurred');
      }
    }
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword', { 
      userType: formData.userType
    });
  };

  useEffect(() => {
    if (error) {
      Alert.alert('Login Failed', error);
      clearError();
    }
  }, [error, clearError]);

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
            title="Welcome"
            subtitle={`Login to your ${formData.userType} account`}
            containerStyle={styles.formContainer}
          >
            <UserTypeSelector
              options={USER_TYPES}
              selectedValue={formData.userType}
              onSelect={(value) => setFormData(prev => ({ ...prev, userType: value }))}
              containerStyle={styles.userTypeSelector}
            />

            <AuthInput
              label={formData.emailOrUsername.includes('@') ? 'Email' : 'Username'}
              value={formData.emailOrUsername}
              onChangeText={(text) => {
                setFormData(prev => ({ ...prev, emailOrUsername: text }));
                if (errors.emailOrUsername) setErrors(prev => ({ ...prev, emailOrUsername: '' }));
              }}
              placeholder={formData.emailOrUsername.includes('@') ? 'your@email.com' : 'username'}
              icon={formData.emailOrUsername.includes('@') ? 'email' : 'person'}
              keyboardType={formData.emailOrUsername.includes('@') ? 'email-address' : 'default'}
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.emailOrUsername}
              maxLength={
                formData.emailOrUsername.includes('@') 
                  ? FIELD_CONSTRAINTS.EMAIL.MAX_LENGTH 
                  : FIELD_CONSTRAINTS.USERNAME.MAX_LENGTH
              }
            />

            <AuthInput
              label="Password"
              value={formData.password}
              onChangeText={(text) => {
                setFormData(prev => ({ ...prev, password: text }));
                if (errors.password) setErrors(prev => ({ ...prev, password: '' }));
              }}
              placeholder="Enter your password"
              icon="lock"
              secureTextEntry={!showPassword}
              showPasswordToggle
              onTogglePassword={() => setShowPassword(prev => !prev)}
              error={errors.password}
              maxLength={FIELD_CONSTRAINTS.PASSWORD.MAX_LENGTH}
            />

            <View style={styles.rememberMeContainer}>
              <TouchableOpacity
                onPress={() => setFormData(prev => ({ ...prev, rememberMe: !prev.rememberMe }))}
                style={styles.checkboxContainer}
              >
                <View style={[
                  styles.checkbox,
                  formData.rememberMe && styles.checkboxChecked
                ]}>
                  {formData.rememberMe && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={styles.rememberMeText}>Remember me</Text>
              </TouchableOpacity>
            </View>

            <AuthButton
              title="Login"
              onPress={handleLogin}
              loading={isLoading || isLoggingIn}
              disabled={isLoading || isLoggingIn}
              buttonStyle={styles.loginButton}
            />

            {!isAdmin && (
              <>
                <View style={styles.linksContainer}>
                  <AuthLink
                    text="Don't have an account?"
                    linkText="Sign Up"
                    onPress={() => navigation.navigate('SignUp', { userType: formData.userType })}
                  />
                  
                  <AuthLink
                    text="Forgot your password?"
                    linkText="Forgot Password"
                    onPress={handleForgotPassword}
                    containerStyle={styles.forgotPasswordLink}
                  />
                </View>
              </>
            )}

            {isAdmin && (
              <View style={styles.linksContainer}>
                <AuthLink
                  text="Forgot your password?"
                  linkText="Admin Password Reset"
                  onPress={handleForgotPassword}
                  containerStyle={styles.forgotPasswordLink}
                />
              </View>
            )}

            {(isLoading || isLoggingIn) && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#FFFFFF" />
              </View>
            )}
          </AuthFormContainer>
        </View>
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
    paddingVertical: 20,
  },
  mainContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  formContainer: {
    width: width * 0.9,
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 20,
    shadowRadius: 40,
    elevation: 5,
  },
  userTypeSelector: {
    marginBottom: 25,
  },
  rememberMeContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 25,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: '#003366',
    borderColor: '#003366',
  },
  checkmark: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  rememberMeText: {
    fontSize: 14,
    color: '#555',
  },
  loginButton: {
    backgroundColor: '#003366',
    borderRadius: 8,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  linksContainer: {
    marginTop: 10,
  },
  forgotPasswordLink: {
    marginTop: 5,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
});

export default LoginScreen;