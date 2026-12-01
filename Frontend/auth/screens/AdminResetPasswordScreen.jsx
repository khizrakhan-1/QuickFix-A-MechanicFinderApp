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

const AdminResetPasswordScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { email } = route.params;
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = useCallback(() => {
    const newErrors = {};
    
    if (!password.trim()) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    
    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [password, confirmPassword]);

  const handleResetPassword = useCallback(async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      await AdminAuthService.resetAdminPassword({
        email,
        newPassword: password
      });

      Alert.alert(
        'Success', 
        'Your admin password has been reset successfully',
        [{
          text: 'OK',
          onPress: () => navigation.navigate('AdminLogin')
        }]
      );
    } catch (err) {
      Alert.alert(
        'Error', 
        err.response?.data?.message || err.message || 'Failed to reset password'
      );
    } finally {
      setIsLoading(false);
    }
  }, [email, password, confirmPassword, validateForm, navigation]);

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
            title="Reset Admin Password"
            subtitle="Create a new secure password"
            containerStyle={styles.formContainer}
          >
            <AuthInput
              label="New Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter new password"
              icon="lock"
              secureTextEntry={!showPassword}
              showPasswordToggle
              onTogglePassword={() => setShowPassword(prev => !prev)}
              error={errors.password}
            />

            <AuthInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
              icon="lock-reset"
              secureTextEntry={!showPassword}
              error={errors.confirmPassword}
            />

            <AuthButton
              title={isLoading ? "Resetting..." : "Reset Password"}
              onPress={handleResetPassword}
              loading={isLoading}
            />

            <View style={styles.securityTips}>
              <Text style={styles.tipTitle}>Password Requirements:</Text>
              <Text style={styles.tip}>• Minimum 8 characters</Text>
              <Text style={styles.tip}>• Include uppercase and lowercase letters</Text>
              <Text style={styles.tip}>• Include at least one number</Text>
              <Text style={styles.tip}>• Include special character (!@#$%^&*)</Text>
            </View>

            <AuthLink
              text="Remember your password?"
              linkText="Back to Login"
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
  },
  tip: {
    color: '#555',
    marginLeft: 10,
    marginBottom: 3,
  },
  loginLink: {
    marginTop: 20,
  },
});

export default AdminResetPasswordScreen;