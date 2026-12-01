import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  Alert,
  Modal,
  Dimensions,
  SafeAreaView,
  StyleSheet,
  Platform,
  TouchableOpacity,
  Image,
  Keyboard,
  PermissionsAndroid,
  ActivityIndicator,
  KeyboardAvoidingView,
  TextInput,
  Linking,
  LogBox
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import PhoneInput from 'react-native-phone-number-input';
import { useAuth } from '../../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

// Ignore specific warnings
LogBox.ignoreLogs([
  'Require cycle:'
]);

const MechanicEligibilityScreen = ({ navigation, route }) => {
  const phoneInput = useRef(null);
  const scrollViewRef = useRef(null);
  
  // Get data from route params
  const { 
    token, // Token from registration
    email: initialEmail, 
    fullName: initialFullName, 
    phone: initialPhone, 
    countryCode: initialCountryCode,
    isEmailEditable: initialIsEmailEditable = true
  } = route.params || {};
  
  const { submitMechanicEligibility, isLoading, error, clearError, loginResult } = useAuth();
  const [formData, setFormData] = useState({
    fullName: initialFullName || '',
    cnic: '',
    email: initialEmail || '',
    phone: initialPhone || '',
    countryCode: initialCountryCode || 'PK',
    rawPhone: initialPhone ? initialPhone.replace(/\D/g, '') : '',
    address: '',
    experience: '',
    services: '',
    cnicFront: null,
    cnicBack: null,
  });

  const [isEmailEditable, setIsEmailEditable] = useState(initialIsEmailEditable);
  const [errors, setErrors] = useState({});
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showCNICGuide, setShowCNICGuide] = useState(false);
  const [currentImageType, setCurrentImageType] = useState(null);
  const [hasGalleryPermission, setHasGalleryPermission] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState('Not requested');
  const [authToken, setAuthToken] = useState(token);

  useEffect(() => {
    const getToken = async () => {
      try {
        // Try to get token from route params first
        if (token) {
          setAuthToken(token);
          return;
        }
        
        // If not in params, try to get from AsyncStorage
        const storedToken = await AsyncStorage.getItem('@authToken');
        if (storedToken) {
          setAuthToken(storedToken);
        } else {
          Alert.alert(
            'Authentication Required',
            'Please complete registration first',
            [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
          );
        }
      } catch (error) {
        console.error('Error retrieving token:', error);
      }
    };
    
    getToken();
  }, [token, navigation]);

  useEffect(() => {
  console.log('Auth token updated:', authToken ? 'Token available' : 'No token');
}, [authToken]);

  // Check permissions on component mount
  useEffect(() => {
    checkPermissions();
  }, []);

  useEffect(() => {
    if (error) {
      Alert.alert('Submission Error', error);
      clearError();
    }
  }, [error]);
useEffect(() => {
  const checkTokenValidity = async () => {
    try {
      const token = await AsyncStorage.getItem('@authToken');
      if (!token) {
        Alert.alert(
          'Session Expired',
          'Please log in again to continue.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
      }
    } catch (error) {
      console.error('Token check error:', error);
    }
  };

  checkTokenValidity();
}, []);

  const checkPermissions = async () => {
    if (Platform.OS === 'android') {
      await checkGalleryPermission();
      await checkCameraPermission();
    } else {
      // For iOS, we'll request permissions when needed
      setHasGalleryPermission(true);
      setHasCameraPermission(true);
    }
  };

  const checkGalleryPermission = async () => {
    try {
      let permission;
      let permissionName;
      
      if (Platform.Version >= 33) {
        permission = PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES;
        permissionName = 'READ_MEDIA_IMAGES';
      } else {
        permission = PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
        permissionName = 'READ_EXTERNAL_STORAGE';
      }

      const hasPermission = await PermissionsAndroid.check(permission);
      setHasGalleryPermission(hasPermission);
      setPermissionStatus(`${permissionName}: ${hasPermission ? 'granted' : 'denied'}`);
      return hasPermission;
    } catch (err) {
      console.error('Gallery permission check error:', err);
      setPermissionStatus(`Error: ${err.message}`);
      return false;
    }
  };

  const checkCameraPermission = async () => {
    try {
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.CAMERA
      );
      setHasCameraPermission(hasPermission);
      setPermissionStatus(`CAMERA: ${hasPermission ? 'granted' : 'denied'}`);
      return hasPermission;
    } catch (err) {
      console.error('Camera permission check error:', err);
      setPermissionStatus(`Camera Error: ${err.message}`);
      return false;
    }
  };
  const requestAndroidPermission = async (permissionType) => {
    try {
      if (permissionType === 'gallery') {
        let permission;
        let permissionName;
        
        if (Platform.Version >= 33) {
          permission = PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES;
          permissionName = 'READ_MEDIA_IMAGES';
        } else {
          permission = PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
          permissionName = 'READ_EXTERNAL_STORAGE';
        }

        const result = await PermissionsAndroid.request(
          permission,
          {
            title: 'Media Access Needed',
            message: 'App needs access to your media to select photos',
            buttonPositive: 'OK',
            buttonNegative: 'Cancel'
          }
        );

        setPermissionStatus(`${permissionName}: ${result}`);
        setHasGalleryPermission(result === PermissionsAndroid.RESULTS.GRANTED);
        return result === PermissionsAndroid.RESULTS.GRANTED;
      } else if (permissionType === 'camera') {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'App needs camera access to take photos',
            buttonPositive: 'OK',
            buttonNegative: 'Cancel'
          }
        );

        setPermissionStatus(`CAMERA: ${result}`);
        setHasCameraPermission(result === PermissionsAndroid.RESULTS.GRANTED);
        return result === PermissionsAndroid.RESULTS.GRANTED;
      }
    } catch (err) {
      console.error('Permission request error:', err);
      setPermissionStatus(`Error: ${err.message}`);
      return false;
    }
  };

  const showPermissionDeniedAlert = (permissionType) => {
    const message = permissionType === 'gallery' 
      ? 'Please allow access to photos in settings to select images' 
      : 'Please allow camera access in settings to take photos';

    Alert.alert(
      'Permission required', 
      message,
      [
        {
          text: 'Open Settings',
          onPress: () => Linking.openSettings()
        },
        {
          text: 'Cancel',
          style: 'cancel'
        }
      ]
    );
  };

  const showCNICGuideModal = (type) => {
    setCurrentImageType(type);
    setShowCNICGuide(true);
  };

  const handleImageSelection = async (type) => {
    Alert.alert(
      'Select Image Source',
      'Choose how you want to upload your CNIC image',
      [
        {
          text: 'Take Photo',
          onPress: () => handleImageCapture(type)
        },
        {
          text: 'Choose from Gallery',
          onPress: () => handleImagePick(type)
        },
        {
          text: 'Cancel',
          style: 'cancel'
        }
      ]
    );
  };

  const handleImageCapture = async (type) => {
    try {
      if (Platform.OS === 'android') {
        if (!hasCameraPermission) {
          const granted = await requestAndroidPermission('camera');
          if (!granted) {
            showPermissionDeniedAlert('camera');
            return;
          }
        }
      }

      const options = {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1000,
        maxHeight: 1000,
        includeBase64: true,
        cameraType: 'back',
        saveToPhotos: true,
      };

      launchCamera(options, (response) => {
        if (response.didCancel) return;
        if (response.errorCode) {
          Alert.alert('Error', response.errorMessage || 'Failed to capture image');
          return;
        }

        if (response.assets && response.assets.length > 0) {
          const image = response.assets[0];
          
          if (image.fileSize > 5 * 1024 * 1024) {
            Alert.alert('File too large', 'Maximum file size is 5MB. Please choose a smaller image.');
            return;
          }

          // Use base64 data directly if available
          if (image.base64) {
            const base64Data = `data:${image.type || 'image/jpeg'};base64,${image.base64}`;
            setFormData(prev => ({
              ...prev,
              [type]: {
                uri: image.uri,
                base64: base64Data,
                type: image.type || 'image/jpeg',
                name: image.fileName || `${type}_${Date.now()}.jpg`
              }
            }));
          } else {
            setFormData(prev => ({
              ...prev,
              [type]: {
                uri: image.uri,
                type: image.type || 'image/jpeg',
                name: image.fileName || `${type}_${Date.now()}.jpg`
              }
            }));
          }

          setShowCNICGuide(false);
        }
      });

    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to capture image');
    }
  };

  const handleImagePick = async (type) => {
    try {
      if (Platform.OS === 'android') {
        if (!hasGalleryPermission) {
          const granted = await requestAndroidPermission('gallery');
          if (!granted) {
            showPermissionDeniedAlert('gallery');
            return;
          }
        }
      }

      const options = {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1000,
        maxHeight: 1000,
        includeBase64: true,
        selectionLimit: 1,
      };

      launchImageLibrary(options, (response) => {
        if (response.didCancel) return;
        if (response.errorCode) {
          Alert.alert('Error', response.errorMessage || 'Failed to pick image');
          return;
        }

        if (response.assets && response.assets.length > 0) {
          const image = response.assets[0];
          
          if (image.fileSize > 5 * 1024 * 1024) {
            Alert.alert('File too large', 'Maximum file size is 5MB. Please choose a smaller image.');
            return;
          }

          // Use base64 data directly if available
          if (image.base64) {
            const base64Data = `data:${image.type || 'image/jpeg'};base64,${image.base64}`;
            setFormData(prev => ({
              ...prev,
              [type]: {
                uri: image.uri,
                base64: base64Data,
                type: image.type || 'image/jpeg',
                name: image.fileName || `${type}_${Date.now()}.jpg`
              }
            }));
          } else {
            setFormData(prev => ({
              ...prev,
              [type]: {
                uri: image.uri,
                type: image.type || 'image/jpeg',
                name: image.fileName || `${type}_${Date.now()}.jpg`
              }
            }));
          }
        }
      });

    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to pick image');
    }
  };

  const handlePhoneChange = (formattedValue, country) => {
    const rawPhone = formattedValue.replace(/\D/g, '');
    setFormData(prev => ({
      ...prev,
      phone: formattedValue,
      rawPhone,
      countryCode: country?.cca2 || 'PK'
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!formData.cnic.trim()) newErrors.cnic = 'CNIC is required';
    else if (!/^[0-9]{5}-[0-9]{7}-[0-9]{1}$/.test(formData.cnic)) {
      newErrors.cnic = 'Invalid CNIC format (XXXXX-XXXXXXX-X)';
    }

    // Email validation
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.experience.trim()) newErrors.experience = 'Experience is required';
    if (!formData.services.trim()) newErrors.services = 'Services offered is required';
    if (!formData.cnicFront) newErrors.cnicFront = 'CNIC front image is required';
    if (!formData.cnicBack) newErrors.cnicBack = 'CNIC back image is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Base64 validation function
  const validateBase64Format = (base64String) => {
  if (!base64String) return false;
  
  // Check if it starts with data:image/
  const isValidFormat = base64String.startsWith('data:image/');
  
  if (!isValidFormat) {
    console.log('Invalid Base64 format. Expected data:image/ prefix.');
    console.log('Actual prefix:', base64String.substring(0, 50));
    return false;
  }
  
  // Check if it's a valid image type
  const validTypes = ['jpeg', 'jpg', 'png', 'webp'];
  const typeMatch = base64String.match(/^data:image\/([a-zA-Z]+);base64,/);
  if (!typeMatch || !validTypes.includes(typeMatch[1].toLowerCase())) {
    console.log('Invalid image type:', typeMatch ? typeMatch[1] : 'unknown');
    return false;
  }
  
  return true;
};

  // Optimized image conversion function
  const convertImageToBase64 = async (image) => {
  if (!image) return null;
  
  // If base64 is already available from image picker, validate it
  if (image.base64) {
    if (!validateBase64Format(image.base64)) {
      throw new Error('Invalid image format from picker');
    }
    return image.base64;
  }
  
  try {
    const response = await fetch(image.uri);
    const blob = await response.blob();
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        let base64 = reader.result;
        
        // Validate format
        if (!validateBase64Format(base64)) {
          reject(new Error('Invalid image format after conversion'));
          return;
        }
        
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Error converting image to Base64:', error);
    throw new Error('Failed to process image');
  }
};
  const compressBase64Image = async (base64String, maxWidth = 800, quality = 0.7) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    
    img.onerror = reject;
    img.src = base64String;
  });
};
const validateTokenBeforeSubmit = async () => {
  try {
    const token = await AsyncStorage.getItem('@authToken');
    if (!token) {
      throw new Error('SESSION_EXPIRED');
    }
    
    // Simple token validation (you could add JWT decoding here)
    return token;
  } catch (error) {
    console.error('Token validation error:', error);
    throw error;
  }
};
const handleSubmit = async () => {
  if (!validateForm()) return;

  try {
    // Check network connection first
    const isConnected = await checkNetworkConnection();
    if (!isConnected) {
      Alert.alert('No Internet Connection', 'Please check your internet connection and try again.');
      return;
    }

    const token = await validateTokenBeforeSubmit();
    if (!token) {
      Alert.alert('Error', 'Authentication token is missing. Please try registering again.');
      const freshToken = await AsyncStorage.getItem('@authToken');
      if (freshToken) {
        setAuthToken(freshToken);
        console.log('Retrieved token from storage, retrying...');
        // Retry submission after short delay
        setTimeout(handleSubmit, 500);
      } else {
        navigation.navigate('Login');
      }
      return;
    }
    
    console.log('Starting image processing...');
    let cnicFrontBase64, cnicBackBase64;
    
    // Check if we already have base64 data from the image picker
    if (formData.cnicFront?.base64) {
      cnicFrontBase64 = formData.cnicFront.base64;
      console.log('Using existing front image base64');
    } else {
      console.log('Converting front image to base64...');
      cnicFrontBase64 = await convertImageToBase64(formData.cnicFront);
    }
    
    if (formData.cnicBack?.base64) {
      cnicBackBase64 = formData.cnicBack.base64;
      console.log('Using existing back image base64');
    } else {
      console.log('Converting back image to base64...');
      cnicBackBase64 = await convertImageToBase64(formData.cnicBack);
    }

    if (!cnicFrontBase64 || !cnicBackBase64) {
      Alert.alert('Error', 'Failed to process CNIC images');
      return;
    }

    // DEBUG: Log image info
    console.log('CNIC Front Base64 length:', cnicFrontBase64.length);
    console.log('CNIC Back Base64 length:', cnicBackBase64.length);
    console.log('CNIC Front starts with:', cnicFrontBase64.substring(0, 50));
    console.log('CNIC Back starts with:', cnicBackBase64.substring(0, 50));

    // Prepare form data for submission
    const submissionData = {
      fullName: formData.fullName,
      cnicNumber: formData.cnic,
      email: formData.email,
      phone: formData.rawPhone,
      countryCode: formData.countryCode,
      address: formData.address,
      experience: parseInt(formData.experience) || 0,
      services: formData.services.split(',').map(s => s.trim()).filter(s => s),
      cnicFront: cnicFrontBase64,
      cnicBack: cnicBackBase64
    };

    // DEBUG: Log the submission data (excluding large base64 strings)
    const debugData = {
      ...submissionData,
      cnicFront: `[BASE64_DATA:${submissionData.cnicFront.length} chars]`,
      cnicBack: `[BASE64_DATA:${submissionData.cnicBack.length} chars]`
    };
    console.log('Submission data structure:', JSON.stringify(debugData, null, 2));

    // Submit the form using AuthContext
    console.log('Submitting eligibility form to API...');
    const result = await submitMechanicEligibility(submissionData);
      
    if (result && result.success) {
      console.log('Submission successful:', result);
      // Show success message
      setShowSuccessModal(true);
      
      // Navigate after a short delay
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: 'MechanicApp' }],
        });
      }, 2000);
    } else {
      console.log('Submission failed - no success flag:', result);
      Alert.alert('Error', result?.message || 'Failed to submit application. Please try again.');
    }
    
  } catch (error) {
    console.error('FULL SUBMISSION ERROR:', error);
    console.error('Error name:', error.name);
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
      console.error('Response headers:', error.response.headers);
    }
    
    if (error.request) {
      console.error('Request details:', {
        url: error.config?.url,
        method: error.config?.method,
        headers: error.config?.headers ? Object.keys(error.config.headers) : 'No headers',
        data: error.config?.data ? typeof error.config.data : 'No data'
      });
    }

    // Handle specific error types
    if (error.response?.status === 401 || error.message.includes('SESSION_EXPIRED')) {
      // Token expired - force re-login
      Alert.alert(
        'Session Expired', 
        'Your session has expired. Please log in again to continue.',
        [
          { 
            text: 'OK', 
            onPress: () => {
              // Clear storage and navigate to login
              AsyncStorage.multiRemove(['@authToken', '@user']);
              navigation.navigate('Login');
            }
          }
        ]
      );
    } else if (error.code === 'NETWORK_ERROR' || error.message.includes('Network Error')) {
      Alert.alert(
        'Network Error', 
        'Please check your internet connection and try again. If the problem persists, try using a different network.'
      );
    } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      Alert.alert(
        'Request Timeout', 
        'The request took too long. This might be due to large image files or slow network. Please try again with smaller images or better connection.'
      );
    } else if (error.response?.data?.message) {
      Alert.alert('Submission Error', error.response.data.message);
    } else if (error.message.includes('Invalid image format')) {
      Alert.alert('Invalid Image', 'Please use JPEG, PNG, or WebP format for images.');
    } else if (error.message.includes('File too large')) {
      Alert.alert('File Too Large', 'Please select images smaller than 5MB.');
    } else {
      Alert.alert(
        'Submission Failed', 
        error.message || 'Failed to submit application. Please try again. If the problem persists, contact support.'
      );
    }
  }
};
const checkNetworkConnection = async () => {
  try {
    const response = await fetch('https://www.google.com', { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    console.log('Network check failed:', error);
    return false;
  }
};
  const renderImageUpload = (type, label) => {
    const image = formData[type];
    const error = errors[type];
    
    return (
      <View style={styles.imageUploadContainer}>
        <TouchableOpacity 
          style={[
            styles.imageUploadButton,
            error && styles.errorBorder,
            image && styles.filledBorder,
            styles.cnicUploadButton
          ]}
          onPress={() => showCNICGuideModal(type)}
        >
          {image ? (
            <Image 
              source={{ uri: image.uri }} 
              style={styles.imagePreview} 
              resizeMode="cover"
            />
          ) : (
            <View style={styles.iconContainer}>
              <Icon 
                name="credit-card" 
                size={30} 
                color="#95a5a6" 
              />
              <Text style={styles.uploadText}>
                Tap to upload
              </Text>
              <Text style={styles.cnicHintText}>Tap for guidelines</Text>
            </View>
          )}
        </TouchableOpacity>
        <Text style={styles.imageLabel}>
          {label} *
        </Text>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>
    );
  };

  if (!authToken) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#003366" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formContainer}>
            <Text style={styles.headerTitle}>Mechanic Eligibility Form</Text>
            <Text style={styles.headerSubtitle}>
              Complete your profile to start accepting mechanic requests
            </Text>

            {/* Personal Information */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Personal Information</Text>
              
              <View style={styles.inputContainer}>
                <Icon name="person" size={20} color="#95a5a6" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Full Name *"
                  value={formData.fullName}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, fullName: text }))}
                />
              </View>
              {errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}

              <View style={styles.inputContainer}>
                <Icon name="credit-card" size={20} color="#95a5a6" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="CNIC * (XXXXX-XXXXXXX-X)"
                  value={formData.cnic}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, cnic: text }))}
                  keyboardType="numeric"
                />
              </View>
              {errors.cnic && <Text style={styles.errorText}>{errors.cnic}</Text>}
            </View>

            {/* Contact Information */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Contact Information</Text>
              
              <View style={styles.inputContainer}>
                <Icon name="email" size={20} color="#95a5a6" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email *"
                  value={formData.email}
                  onChangeText={(text) => {
                    if (isEmailEditable) {
                      setFormData(prev => ({ ...prev, email: text }));
                    }
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={isEmailEditable}
                />
              </View>
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

              <View style={styles.inputContainer}>
                <Icon name="phone" size={20} color="#95a5a6" style={styles.inputIcon} />
                <PhoneInput
                  ref={phoneInput}
                  defaultValue={formData.phone}
                  defaultCode={formData.countryCode}
                  onChangeFormattedText={handlePhoneChange}
                  layout="first"
                  containerStyle={styles.phoneInput}
                  textContainerStyle={styles.phoneTextContainer}
                  textInputProps={{
                    placeholder: 'Phone Number *',
                    placeholderTextColor: '#95a5a6'
                  }}
                  withDarkTheme={false}
                  withShadow={false}
                  autoFocus={false}
                />
              </View>
              {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}

              <View style={styles.inputContainer}>
                <Icon name="home" size={20} color="#95a5a6" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.multilineInput]}
                  placeholder="Address *"
                  value={formData.address}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, address: text }))}
                  multiline
                  textAlignVertical="center"
                />
              </View>
              {errors.address && <Text style={styles.errorText}>{errors.address}</Text>}
            </View>

            {/* Professional Information */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Professional Information</Text>
              
              <View style={styles.inputContainer}>
                <Icon name="work" size={20} color="#95a5a6" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Years of Experience *"
                  value={formData.experience}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, experience: text }))}
                  keyboardType="numeric"
                />
              </View>
              {errors.experience && <Text style={styles.errorText}>{errors.experience}</Text>}

              <View style={[styles.inputContainer, { alignItems: 'flex-start' }]}>
                <Icon name="handyman" size={20} color="#95a5a6" style={[styles.inputIcon, { marginTop: 15 }]} />
                <TextInput
                  style={[styles.input, styles.multilineInput]}
                  placeholder="Services Offered * (comma separated)"
                  value={formData.services}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, services: text }))}
                  multiline
                  textAlignVertical="top"
                />
              </View>
              {errors.services && <Text style={styles.errorText}>{errors.services}</Text>}
            </View>

            {/* CNIC Verification */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>CNIC Verification</Text>
              <Text style={styles.sectionSubtitle}>
                Please upload clear images of your CNIC front and back sides
              </Text>
              
              <View style={styles.imageRow}>
                {renderImageUpload('cnicFront', 'CNIC Front Side')}
                {renderImageUpload('cnicBack', 'CNIC Back Side')}
              </View>
              
              <Text style={styles.noteText}>
                Note: Your application will be verified manually. Please ensure images are clear and all details are readable.
              </Text>
            </View>

            <TouchableOpacity 
              style={[styles.submitButton, isLoading && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Icon name="send" size={20} color="white" style={styles.buttonIcon} />
                  <Text style={styles.submitButtonText}>SUBMIT APPLICATION</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Icon name="check-circle" size={60} color="#4CAF50" />
            <Text style={styles.modalTitle}>Application Submitted!</Text>
            <Text style={styles.modalText}>
              Your details are under review. We'll notify you once verified.
              This process usually takes 24-48 hours.
            </Text>
            <TouchableOpacity 
              style={styles.modalButton}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.replace('MechanicDashboard', { 
                  status: 'pending',
                  message: 'Your application is under review. Please wait for approval.'
                });
              }}
            >
              <Text style={styles.modalButtonText}>CONTINUE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* CNIC Guide Modal */}
      <Modal visible={showCNICGuide} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <Icon name="credit-card" size={40} color="#003366" />
            <Text style={styles.modalTitle}>
              {currentImageType === 'cnicFront' ? 'CNIC Front' : 'CNIC Back'} Guidelines
            </Text>
            
            <ScrollView style={styles.guidelinesContainer}>
              <Text style={styles.guidelineText}>
                • Ensure good lighting when capturing the image{"\n"}
                • Place CNIC on a flat, dark surface{"\n"}
                • Make sure all corners of the CNIC are visible{"\n"}
                • Avoid shadows and glare{"\n"}
                • Keep the camera steady{"\n"}
                • All text should be clear and readable{"\n"}
                • CNIC should not be folded or damaged{"\n"}
                • Capture the entire document without cutting edges
              </Text>
              
              {currentImageType === 'cnicFront' && (
                <Text style={styles.guidelineSubtext}>
                  Front side should show: CNIC number, name, father's name, and photo
                </Text>
              )}
              
              {currentImageType === 'cnicBack' && (
                <Text style={styles.guidelineSubtext}>
                  Back side should show: Address, date of birth, and issue/expiry dates
                </Text>
              )}
            </ScrollView>

            <View style={styles.guideButtonContainer}>
              <TouchableOpacity 
                style={[styles.modalButton, { backgroundColor: '#95a5a6', marginRight: 10 }]}
                onPress={() => setShowCNICGuide(false)}
              >
                <Text style={styles.modalButtonText}>CANCEL</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.modalButton}
                onPress={() => {
                  setShowCNICGuide(false);
                  handleImageSelection(currentImageType);
                }}
              >
                <Text style={styles.modalButtonText}>UPLOAD NOW</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#003366'
  },
  keyboardAvoidingView: {
    flex: 1
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 30
  },
  formContainer: {
    padding: 20,
    paddingTop: 10
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#003366',
    textAlign: 'center',
    marginBottom: 5
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 20
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#2c3e50'
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 15
  },
  noteText: {
    fontSize: 12,
    color: '#e74c3c',
    fontStyle: 'italic',
    marginTop: 10,
    textAlign: 'center'
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dfe6e9',
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#f8f9fa'
  },
  inputIcon: {
    marginHorizontal: 15
  },
  input: {
    flex: 1,
    padding: 15,
    color: '#2c3e50'
  },
  phoneInput: {
    flex: 1,
    height: 50,
    backgroundColor: '#f8f9fa',
  },
  phoneTextContainer: {
    backgroundColor: '#f8f9fa',
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    paddingVertical: 0
  },
  multilineInput: {
    minHeight: 100,
    textAlignVertical: 'top',
    paddingTop: 15
  },
  imageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15
  },
  imageUploadContainer: {
    width: '48%',
    marginBottom: 10
  },
  imageUploadButton: {
    aspectRatio: 1.5,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dfe6e9',
    borderStyle: 'dashed'
  },
  cnicUploadButton: {
    borderStyle: 'solid',
    borderColor: '#003366'
  },
  iconContainer: {
    alignItems: 'center',
    padding: 10
  },
  uploadText: {
    marginTop: 5,
    fontSize: 12,
    color: '#95a5a6',
    textAlign: 'center'
  },
  cnicHintText: {
    marginTop: 2,
    fontSize: 10,
    color: '#003366',
    textAlign: 'center'
  },
  filledBorder: {
    borderColor: '#4CAF50'
  },
  errorBorder: {
    borderColor: '#e74c3c'
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    borderRadius: 7
  },
  imageLabel: {
    marginTop: 5,
    fontSize: 12,
    textAlign: 'center',
    color: '#2c3e50'
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    marginTop: 5
  },
  submitButton: {
    backgroundColor: '#003366',
    borderRadius: 8,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10
  },
  disabledButton: {
    backgroundColor: '#95a5a6'
  },
  buttonIcon: {
    marginRight: 10
  },
  submitButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)'
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 25,
    width: '85%',
    alignItems: 'center'
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginVertical: 15,
    color: '#2c3e50',
    textAlign: 'center'
  },
  modalText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22
  },
  modalButton: {
    backgroundColor: '#003366',
    borderRadius: 8,
    padding: 12,
    minWidth: 100,
    alignItems: 'center'
  },
  modalButtonText: {
    color: 'white',
    fontWeight: 'bold'
  },
  guidelinesContainer: {
    maxHeight: 200,
    width: '100%',
    marginVertical: 15
  },
  guidelineText: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20
  },
  guidelineSubtext: {
    fontSize: 14,
    color: '#003366',
    fontWeight: 'bold',
    marginTop: 10,
    lineHeight: 20
  },
  guideButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10
  }
});

export default MechanicEligibilityScreen;