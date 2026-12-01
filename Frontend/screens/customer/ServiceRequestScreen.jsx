import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import customerAPI from '../../services/CustomerService';
import { authAPI } from '../../services/ApiService';

const ServiceRequestScreen = ({ route, navigation }) => {
  const { mechanic, service, vehicle, isAdvanceBooking } = route.params || {};
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  
  const [formData, setFormData] = useState({
    customerName: '',
    vehicleType: '',
    issueDetail: '',
    location: '',
    phoneNumber: '',
    serviceId: service?._id || '',
    serviceName: service?.name || '',
    vehicleId: vehicle?._id || '',
    vehicleDetails: vehicle || null,
    bookingType: isAdvanceBooking ? 'advance' : 'immediate',
    scheduledDate: isAdvanceBooking ? new Date().toISOString() : null
  });

  const [errors, setErrors] = useState({
    customerName: '',
    vehicleType: '',
    issueDetail: '',
    location: '',
    phoneNumber: ''
  });

  useEffect(() => {
    let title = 'Service Request';
    
    if (service?.name) {
      title = `Request ${service.name}`;
    }
    
    navigation.setOptions({ title });
    loadUserProfile();
  }, [service, vehicle]);

  useEffect(() => {
  console.log('Mechanic object structure:', JSON.stringify(mechanic, null, 2));
}, [mechanic]);

  const loadUserProfile = async () => {
    try {
      if (!authAPI || typeof authAPI.getCurrentUser !== 'function') {
        console.error('authAPI.getCurrentUser is not available');
        return;
      }
      
      const response = await authAPI.getCurrentUser();
      if (response.data.success) {
        const user = response.data.data.user;
        setUserProfile(user);
        
        // Pre-fill user information including profile photo
        setFormData(prev => ({
          ...prev,
          customerName: user.fullName || '',
          phoneNumber: user.phone || '',
          location: user.location || ''
        }));
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  // Validate Pakistani phone number
  const validatePhoneNumber = (number) => {
    const cleaned = number.replace(/\D/g, '');
    return /^(03\d{9}|923\d{9})$/.test(cleaned);
  };

  // Handle phone number input with auto-formatting
  const handlePhoneNumberChange = (text) => {
    let cleaned = text.replace(/\D/g, '');
    
    let formattedText = text;
    if (cleaned.length > 0) {
      if (cleaned.startsWith('923') && cleaned.length > 3) {
        formattedText = `+${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
      } else if (cleaned.startsWith('3') && cleaned.length > 2) {
        formattedText = `0${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
      } else if (cleaned.startsWith('0')) {
        if (cleaned.length > 4) {
          formattedText = `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
        } else {
          formattedText = cleaned;
        }
      }
    }
    
    setFormData(prev => ({...prev, phoneNumber: formattedText}));
    
    if (!validatePhoneNumber(cleaned) && cleaned.length > 0) {
      setErrors(prev => ({...prev, phoneNumber: 'Must be 03XX-XXXXXXX or +923XX-XXXXXXX'}));
    } else {
      setErrors(prev => ({...prev, phoneNumber: ''}));
    }
  };

  const validateForm = () => {
    let valid = true;
    const newErrors = { ...errors };

    if (!formData.customerName.trim()) {
      newErrors.customerName = 'Please enter your name';
      valid = false;
    } else if (formData.customerName.length < 2) {
      newErrors.customerName = 'Name must be at least 2 characters';
      valid = false;
    }

    if (!formData.vehicleType.trim()) {
      newErrors.vehicleType = 'Please enter vehicle type';
      valid = false;
    }

    if (!formData.issueDetail.trim()) {
      newErrors.issueDetail = 'Please describe the issue';
      valid = false;
    } else if (formData.issueDetail.length < 10) {
      newErrors.issueDetail = 'Please provide more details (at least 10 characters)';
      valid = false;
    }

    if (!formData.location.trim()) {
      newErrors.location = 'Please enter your location';
      valid = false;
    }

    const cleanedNumber = formData.phoneNumber.replace(/\D/g, '');
    if (!validatePhoneNumber(cleanedNumber)) {
      newErrors.phoneNumber = 'Valid Pakistani number required (03XX-XXXXXXX or +923XX-XXXXXXX)';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

const handleSubmit = async () => {
  if (!validateForm()) return;
  
  if (!mechanic) {
    Alert.alert('Error', 'No mechanic selected');
    return;
  }
  
  setIsSubmitting(true);
  
  try {
    // Extract mechanic ID correctly based on the object structure
    let mechanicId;
    
    // Check different possible locations for the mechanic ID
    if (mechanic._id) {
      mechanicId = mechanic._id;
    } else if (mechanic.id) {
      mechanicId = mechanic.id;
    } else if (mechanic.userId?._id) {
      mechanicId = mechanic.userId._id;
    } else if (mechanic.userId?.id) {
      mechanicId = mechanic.userId.id;
    } else {
      throw new Error('Invalid mechanic object structure');
    }

   const requestData = {
  vehicleType: formData.vehicleType,
  issueDescription: formData.issueDetail,
  location: formData.location,
  scheduledDate: formData.scheduledDate,
  mechanicId: mechanicId,
  serviceId: formData.serviceId || '', // Send empty string if not provided
  vehicleId: formData.vehicleId || ''  // Send empty string if not provided
};

    console.log('Sending request with data:', requestData);

    const response = await customerAPI.createServiceRequest(requestData);
    
    if (response.data.success) {
      Alert.alert(
        'Request Submitted',
        `Your service request has been sent to ${mechanic.userId?.fullName || mechanic.name || mechanic.businessName || 'the mechanic'}! They will contact you shortly.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]
      );
    } else {
      Alert.alert('Error', response.data.message || 'Failed to submit request');
    }
    
  } catch (error) {
  console.error('Submit request error:', error);
  let errorMessage = 'Failed to submit request. Please try again.';
  
  if (error.response?.data?.message) {
    errorMessage = error.response.data.message;
  } else if (error.message) {
    errorMessage = error.message;
  }
  
  Alert.alert('Error', errorMessage);
} finally {
  setIsSubmitting(false);
}
};
  const handleChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const suggestedLocations = ['Home', 'Office', 'Current Location'];

  const selectSuggestedLocation = (location) => {
    setFormData(prev => ({...prev, location}));
    setErrors(prev => ({...prev, location: ''}));
  };

  return (
    <ScrollView 
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* User Profile Section */}
      {userProfile && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Profile</Text>
          <View style={styles.profileContainer}>
            {userProfile.profileImage ? (
              <Image 
                source={{ uri: userProfile.profileImage }} 
                style={styles.profileImage}
              />
            ) : (
              <View style={styles.profileIcon}>
                <Icon name="person" size={32} color="#003366" />
              </View>
            )}
            <View style={styles.profileDetails}>
              <Text style={styles.profileName}>{userProfile.fullName || 'User'}</Text>
              {userProfile.phone && (
                <Text style={styles.profilePhone}>{userProfile.phone}</Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Mechanic Info Section */}
      {mechanic && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Selected Mechanic</Text>
          <View style={styles.mechanicInfo}>
            {mechanic.userId?.profileImage ? (
              <Image 
                source={{ uri: mechanic.userId.profileImage }} 
                style={styles.mechanicImage}
              />
            ) : (
              <View style={styles.mechanicIcon}>
                <Icon name="car-repair" size={32} color="#003366" />
              </View>
            )}
            <View style={styles.mechanicDetails}>
              <Text style={styles.mechanicName}>
                {mechanic.businessName || mechanic.name || mechanic.userId?.fullName || 'Mechanic'}
              </Text>
              <Text style={styles.mechanicRating}>
                <Icon name="star" size={16} color="#FFD700" />
                {mechanic.rating || mechanic.userId?.rating || '4.5'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Service Information */}
      {service && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Service Details</Text>
          <View style={styles.serviceInfo}>
            <Icon name="build" size={24} color="#003366" />
            <View style={styles.serviceDetails}>
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.serviceDescription}>{service.description}</Text>
              {service.price && (
                <Text style={styles.servicePrice}>Rs. {service.price}</Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Vehicle Information */}
      {vehicle && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vehicle Details</Text>
          <View style={styles.vehicleInfo}>
            <Icon name="directions-car" size={24} color="#003366" />
            <View>
              <Text style={styles.vehicleName}>{vehicle.make} {vehicle.model}</Text>
              <Text style={styles.vehicleDetails}>
                {vehicle.year} • {vehicle.registrationNo || 'Not specified'}
              </Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Information</Text>
        
        <View style={styles.formGroup}>
          <Text style={styles.label}>Your Full Name *</Text>
          <TextInput
            style={[styles.input, errors.customerName && styles.inputError]}
            value={formData.customerName}
            onChangeText={(text) => handleChange('customerName', text)}
            placeholder="Enter your full name"
            placeholderTextColor="#999"
            maxLength={50}
          />
          {errors.customerName && <Text style={styles.errorText}>{errors.customerName}</Text>}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Vehicle Type *</Text>
          <TextInput
            style={[styles.input, errors.vehicleType && styles.inputError]}
            value={formData.vehicleType}
            onChangeText={(text) => handleChange('vehicleType', text)}
            placeholder="e.g., Toyota Corolla, Honda Civic"
            placeholderTextColor="#999"
            maxLength={30}
          />
          {errors.vehicleType && <Text style={styles.errorText}>{errors.vehicleType}</Text>}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Issue Description *</Text>
          <TextInput
            style={[
              styles.input, 
              styles.textArea, 
              errors.issueDetail && styles.inputError
            ]}
            value={formData.issueDetail}
            onChangeText={(text) => handleChange('issueDetail', text)}
            placeholder="Describe your vehicle's problem in detail..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={4}
            maxLength={500}
          />
          {errors.issueDetail && <Text style={styles.errorText}>{errors.issueDetail}</Text>}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Your Location *</Text>
          
          {/* Quick location suggestions */}
          <View style={styles.suggestionsContainer}>
            {suggestedLocations.map((loc, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionButton}
                onPress={() => selectSuggestedLocation(loc)}
              >
                <Text style={styles.suggestionText}>{loc}</Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <TextInput
            style={[styles.input, errors.location && styles.inputError]}
            value={formData.location}
            onChangeText={(text) => handleChange('location', text)}
            placeholder="Enter your address or use quick options above"
            placeholderTextColor="#999"
            maxLength={100}
          />
          {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Phone Number *</Text>
          <TextInput
            style={[styles.input, errors.phoneNumber && styles.inputError]}
            value={formData.phoneNumber}
            onChangeText={handlePhoneNumberChange}
            placeholder="03XX-XXXXXXX or +923XX-XXXXXXX"
            placeholderTextColor="#999"
            keyboardType="phone-pad"
            maxLength={14}
          />
          {errors.phoneNumber && <Text style={styles.errorText}>{errors.phoneNumber}</Text>}
        </View>
      </View>

      <TouchableOpacity 
        style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]} 
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.submitButtonText}>
            Send Request to Mechanic
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    backgroundColor: '#f9f9f9',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 12,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e6f2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  profilePhone: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  mechanicInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mechanicIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e6f2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  mechanicImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  mechanicDetails: {
    flex: 1,
  },
  mechanicName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  mechanicRating: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  serviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceDetails: {
    marginLeft: 12,
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  serviceDescription: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  servicePrice: {
    fontSize: 16,
    color: '#059669',
    fontWeight: '600',
    marginTop: 4,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginLeft: 12,
  },
  vehicleDetails: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 12,
    marginTop: 2,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#334155',
  },
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 4,
  },
  suggestionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
    gap: 8,
  },
  suggestionButton: {
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  suggestionText: {
    color: '#0369a1',
    fontSize: 12,
  },
  submitButton: {
    backgroundColor: '#003366',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  submitButtonDisabled: {
    backgroundColor: '#94a3b8',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  }
});

export default ServiceRequestScreen;