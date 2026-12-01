import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  Easing,
  ActivityIndicator
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../../context/AuthContext'; // ✅ Use AuthContext

const PASSWORD_RULES = [
  {
    test: (val) => !!val,
    message: 'Password is required'
  },
  {
    test: (val) => val.length >= 8,
    message: 'Password must be at least 8 characters'
  },
  {
    test: (val) => /[A-Z]/.test(val),
    message: 'Password must contain at least one uppercase letter'
  },
  {
    test: (val) => /[a-z]/.test(val),
    message: 'Password must contain at least one lowercase letter'
  },
  {
    test: (val) => /[0-9]/.test(val),
    message: 'Password must contain at least one number'
  },
  {
    test: (val) => /[^A-Za-z0-9]/.test(val),
    message: 'Password must contain at least one special character'
  }
];

const ResetPasswordScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { email, code } = route.params;
  
  const { resetPassword, isLoading, error, clearError } = useAuth(); // ✅ Get from AuthContext
  
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState('dummy-token');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // Handle errors from AuthContext
  useEffect(() => {
    if (error) {
      Alert.alert('Error', error);
      clearError();
    }
  }, [error, clearError]);

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        easing: Easing.linear,
        useNativeDriver: true
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 50,
        easing: Easing.linear,
        useNativeDriver: true
      }),
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        easing: Easing.linear,
        useNativeDriver: true
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 50,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ]).start();
  };

  const validatePassword = () => {
    for (const rule of PASSWORD_RULES) {
      if (!rule.test(formData.password)) {
        setErrors(prev => ({ ...prev, password: rule.message }));
        return false;
      }
    }

    setErrors(prev => ({ ...prev, password: '' }));
    return true;
  };

  const validateConfirmPassword = () => {
    if (formData.password !== formData.confirmPassword) {
      setErrors(prev => ({ 
        ...prev, 
        confirmPassword: 'Passwords do not match' 
      }));
      return false;
    }
    setErrors(prev => ({ ...prev, confirmPassword: '' }));
    return true;
  };

  const handleSubmit = async () => {
    const isPasswordValid = validatePassword();
    const isConfirmPasswordValid = validateConfirmPassword();
    
    if (!isPasswordValid || !isConfirmPasswordValid) {
      triggerShake();
      return;
    }

    try {
      setIsSubmitting(true);
      
      // ✅ Use AuthContext method for password reset
      const response = await resetPassword(email, code, formData.password);
      
      if (response.success) {
        Alert.alert(
          'Password Reset',
          'Your password has been successfully updated.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Login', { 
                email,
                message: 'Password reset successfully. Please login with your new password.'
              }),
            },
          ],
          { cancelable: false }
        );
      }
    } catch (error) {
      // Error is already handled by AuthContext
      console.error('Password reset error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    if (field === 'password') {
      setShowPassword(!showPassword);
    } else {
      setShowConfirmPassword(!showConfirmPassword);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <Animated.View 
        style={[
          styles.innerContainer,
          { transform: [{ translateX: shakeAnim }] }
        ]}
      >
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>
          Create a strong, unique password for your account
        </Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>New Password</Text>
          <View style={[
            styles.passwordInputContainer,
            errors.password ? styles.inputError : null
          ]}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter new password"
              placeholderTextColor="#999"
              value={formData.password}
              onChangeText={(text) => {
                setFormData(prev => ({ ...prev, password: text }));
                if (errors.password) setErrors(prev => ({ ...prev, password: '' }));
              }}
              onBlur={validatePassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => togglePasswordVisibility('password')}
            >
              <Icon
                name={showPassword ? 'visibility-off' : 'visibility'}
                size={24}
                color="#666"
              />
            </TouchableOpacity>
          </View>
          {errors.password ? (
            <Text style={styles.errorText}>{errors.password}</Text>
          ) : null}
          
          {formData.password && (
            <PasswordStrengthMeter password={formData.password} />
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Confirm Password</Text>
          <View style={[
            styles.passwordInputContainer,
            errors.confirmPassword ? styles.inputError : null
          ]}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Confirm new password"
              placeholderTextColor="#999"
              value={formData.confirmPassword}
              onChangeText={(text) => {
                setFormData(prev => ({ ...prev, confirmPassword: text }));
                if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: '' }));
              }}
              onBlur={validateConfirmPassword}
              secureTextEntry={!showConfirmPassword}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => togglePasswordVisibility('confirmPassword')}
            >
              <Icon
                name={showConfirmPassword ? 'visibility-off' : 'visibility'}
                size={24}
                color="#666"
              />
            </TouchableOpacity>
          </View>
          {errors.confirmPassword ? (
            <Text style={styles.errorText}>{errors.confirmPassword}</Text>
          ) : null}
        </View>

        <View style={styles.passwordRequirements}>
          <Text style={styles.requirementsTitle}>Password Requirements:</Text>
          {PASSWORD_RULES.map((rule, index) => (
            <View key={index} style={styles.requirementItem}>
              <Icon
                name={rule.test(formData.password) ? 'check-circle' : 'radio-button-unchecked'}
                size={16}
                color={rule.test(formData.password) ? '#4CAF50' : '#666'}
              />
              <Text style={styles.requirementText}>{rule.message}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[
            styles.button,
            (isSubmitting || !formData.password || !formData.confirmPassword) && styles.disabledButton
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting || !formData.password || !formData.confirmPassword}
          activeOpacity={0.8}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Reset Password</Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  innerContainer: {
    flex: 1,
    padding: 25,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
    lineHeight: 22,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
    fontWeight: '500',
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    paddingRight: 10,
  },
  passwordInput: {
    flex: 1,
    padding: 15,
    fontSize: 16,
  },
  inputError: {
    borderColor: '#dc3545',
  },
  eyeIcon: {
    padding: 10,
  },
  errorText: {
    color: '#dc3545',
    fontSize: 14,
    marginTop: 5,
  },
  passwordRequirements: {
    marginVertical: 20,
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  requirementsTitle: {
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
    fontSize: 16,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  requirementText: {
    marginLeft: 8,
    color: '#666',
    fontSize: 14,
    flex: 1,
  },
  button: {
    backgroundColor: '#003366',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginTop: 10,
  },
  disabledButton: {
    backgroundColor: '#cccccc',
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default ResetPasswordScreen;