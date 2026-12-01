import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/ApiService';
import PhoneInput from 'react-native-phone-number-input';

const EditProfileScreen = ({ navigation }) => {
  const { user, updateUser, callApiWithRefresh } = useAuth();
  const [formData, setFormData] = useState({
    username: user?.username || '',
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    countryCode: user?.countryCode || 'PK',
    rawPhone: user?.phone || '',
    status: user?.status || '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState({});
  const [hasChanges, setHasChanges] = useState(false);
  const [phoneValid, setPhoneValid] = useState(true);
  const phoneInput = React.useRef(null);

  useEffect(() => {
    // Set initial form data and store original values
    const initialData = {
      username: user?.username || '',
      fullName: user?.fullName || '',
      email: user?.email || '',
      phone: user?.phone || '',
      countryCode: user?.countryCode || 'PK',
      rawPhone: user?.phone || '',
      status: user?.status || '',
    };
    setFormData(initialData);
    setOriginalData(initialData);
  }, [user]);

  useEffect(() => {
    // Check if any field has changed
    const changesDetected = 
      formData.username !== originalData.username ||
      formData.fullName !== originalData.fullName ||
      formData.email !== originalData.email ||
      formData.phone !== originalData.phone ||
      formData.status !== originalData.status ||
      formData.countryCode !== originalData.countryCode;
    
    setHasChanges(changesDetected);
  }, [formData, originalData]);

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

  const validateForm = () => {
    const newErrors = {};
    
    // Username validation
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 5) {
      newErrors.username = 'Minimum 5 characters';
    } else if (!/^[a-zA-Z0-9_.-]+$/.test(formData.username)) {
      newErrors.username = 'Only letters, numbers, ., _, - allowed';
    }

    // Full name validation
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (formData.fullName.length < 3) {
      newErrors.fullName = 'Minimum 3 characters';
    } else if (!/^[a-zA-Z\s'-]+$/.test(formData.fullName)) {
      newErrors.fullName = 'Only letters, spaces, hyphens allowed';
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    // Phone validation
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!phoneValid) {
      newErrors.phone = 'Invalid phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await callApiWithRefresh(async () => {
        return await authAPI.updateProfile({
          username: formData.username,
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.rawPhone,
          countryCode: formData.countryCode,
          status: formData.status
        });
      });
      
      if (response.data.success) {
        const updatedUser = response.data.data.user;
        updateUser(updatedUser);
        
        // Show success message with notification info
        const message = response.data.changes 
          ? 'Profile updated successfully! A confirmation email has been sent to your email address.'
          : 'Profile updated successfully!';
          
        Alert.alert('Success', message, [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]);
      }
    } catch (error) {
      console.error('Update profile error:', error);
      
      if (error.response?.data?.message === 'Email already exists') {
        Alert.alert('Error', 'This email is already registered with another account');
      } else if (error.response?.data?.message === 'Username already taken') {
        Alert.alert('Error', 'This username is already taken. Please choose another one.');
      } else if (error.message.includes('Session expired')) {
        Alert.alert('Session Expired', 'Please log in again', [
          { text: 'OK', onPress: () => navigation.replace('Login') }
        ]);
      } else {
        Alert.alert('Error', 'Failed to update profile. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleCancel = () => {
    if (hasChanges) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.container}>
          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#003366" />
            </View>
          )}

          <ScrollView contentContainerStyle={styles.scrollContainer}>
            {/* Profile Picture Section */}
            <View style={styles.profileSection}>
              <Text style={styles.sectionTitle}>Profile Picture</Text>
              <View style={styles.profileImageContainer}>
                {user?.profileImage ? (
                  <Image 
                    source={{ uri: user.profileImage }} 
                    style={styles.profileImage} 
                  />
                ) : (
                  <View style={styles.profileImagePlaceholder}>
                    <FontAwesome name="user" size={40} color="white" />
                  </View>
                )}
              </View>
              <Text style={styles.profileImageNote}>
                Profile picture cannot be edited here. Go to Profile screen to change your picture.
              </Text>
            </View>

            {/* Account Information Section */}
            <View style={styles.formContainer}>
              <Text style={styles.sectionTitle}>Account Information</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Username *</Text>
                <TextInput
                  style={[styles.inputField, errors.username && styles.errorInput]}
                  value={formData.username}
                  onChangeText={(value) => handleInputChange('username', value)}
                  placeholder="username (5-30 chars)"
                  placeholderTextColor="#999"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
                {errors.username && (
                  <Text style={styles.errorText}>{errors.username}</Text>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name *</Text>
                <TextInput
                  style={[styles.inputField, errors.fullName && styles.errorInput]}
                  value={formData.fullName}
                  onChangeText={(value) => handleInputChange('fullName', value)}
                  placeholder="First Last"
                  placeholderTextColor="#999"
                  autoCapitalize="words"
                  editable={!loading}
                />
                {errors.fullName && (
                  <Text style={styles.errorText}>{errors.fullName}</Text>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email *</Text>
                <TextInput
                  style={[styles.inputField, errors.email && styles.errorInput]}
                  value={formData.email}
                  onChangeText={(value) => handleInputChange('email', value)}
                  placeholder="your@email.com"
                  placeholderTextColor="#999"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
                {errors.email && (
                  <Text style={styles.errorText}>{errors.email}</Text>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number *</Text>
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
                  disabled={loading}
                />
                {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Status</Text>
                <TextInput
                  style={[styles.inputField, styles.statusInput]}
                  value={formData.status}
                  onChangeText={(value) => handleInputChange('status', value)}
                  placeholder="Tell us something about yourself..."
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={3}
                  editable={!loading}
                />
              </View>
            </View>

            {/* Notification Section */}
            <View style={styles.notificationSection}>
              <MaterialIcons name="notifications" size={20} color="#003366" />
              <Text style={styles.notificationText}>
                You will receive an email notification when your profile is updated.
              </Text>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              onPress={handleCancel}
              style={[styles.button, styles.cancelButton]}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              style={[styles.button, styles.saveButton, (!hasChanges || loading) && styles.disabledButton]}
              disabled={!hasChanges || loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text style={styles.saveButtonText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 100,
  },
  profileSection: {
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  profileImageContainer: {
    marginBottom: 10,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#003366',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImageNote: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 5,
  },
  formContainer: {
    backgroundColor: '#fff',
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
    fontWeight: '500',
  },
  inputField: {
    fontSize: 16,
    color: '#333',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
  },
  errorInput: {
    borderColor: '#e74c3c',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    marginTop: 5,
  },
  statusInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  phoneContainer: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
  },
  phoneTextContainer: {
    backgroundColor: '#f9f9f9',
    paddingVertical: 0,
    height: 48,
  },
  phoneTextInput: {
    height: 48,
  },
  phoneCodeText: {
    height: 25,
  },
  notificationSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f4fd',
    padding: 15,
    margin: 20,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#003366',
  },
  notificationText: {
    fontSize: 14,
    color: '#003366',
    marginLeft: 10,
    flex: 1,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  saveButton: {
    backgroundColor: '#003366',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  cancelButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EditProfileScreen;