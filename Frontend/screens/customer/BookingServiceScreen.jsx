import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { authAPI } from '../../services/ApiService';
import customerAPI from '../../services/CustomerService';

const BookingServiceScreen = ({ route, navigation }) => {
  const {
    mechanic,
    vehicle,
    mechanicId
  } = route.params || {};
  
  const selectedMechanic = mechanic || { _id: mechanicId };
  
  const [form, setForm] = useState({
    name: '',
    vehicleType: vehicle ? `${vehicle.make} ${vehicle.model} ${vehicle.year}` : '',
    issueDetail: '',
    location: '',
    phoneNumber: '',
    date: new Date(),
    time: '',
  });
  
  const [errors, setErrors] = useState({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [availableTimeSlots, setAvailableTimeSlots] = useState([]);

  // Time slots for selection - ensure proper HH:MM format
  const allTimeSlots = [
    '08:00', '09:00', '10:00', '11:00', 
    '12:00', '13:00', '14:00', '15:00', 
    '16:00', '17:00', '18:00', '19:00'
  ];

  // Load user profile and pre-fill information
  useEffect(() => {
    loadUserProfile();
  }, []);

  // Load available time slots when date changes
  useEffect(() => {
    if (selectedMechanic._id && form.date) {
      loadAvailableTimeSlots();
    }
  }, [form.date, selectedMechanic._id]);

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
        
        // Pre-fill user information
        setForm(prev => ({
          ...prev,
          name: user.fullName || '',
          phoneNumber: user.phone || '',
          location: user.location || ''
        }));
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const loadAvailableTimeSlots = async () => {
    try {
      const dateString = form.date.toISOString().split('T')[0];
      const response = await customerAPI.getMechanicAvailability(
        selectedMechanic._id, 
        dateString
      );
      
      if (response.data.success) {
        setAvailableTimeSlots(response.data.data.availableSlots || allTimeSlots);
      } else {
        setAvailableTimeSlots(allTimeSlots);
      }
    } catch (error) {
      console.error('Error loading available time slots:', error);
      setAvailableTimeSlots(allTimeSlots);
    }
  };

  // Validate Pakistani phone number
  const validatePhoneNumber = (number) => {
    const cleaned = number.replace(/\D/g, '');
    return cleaned.length >= 10 && cleaned.length <= 12;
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
    
    setForm({...form, phoneNumber: formattedText});
    
    if (!validatePhoneNumber(cleaned) && cleaned.length > 0) {
      setErrors({...errors, phoneNumber: 'Must be a valid Pakistani phone number'});
    } else {
      const newErrors = {...errors};
      delete newErrors.phoneNumber;
      setErrors(newErrors);
    }
  };

  const handleChange = (key, value) => {
    setForm({ ...form, [key]: value });
    
    if (key === 'name' && value.length < 2 && value.length > 0) {
      setErrors({...errors, name: 'Name must be at least 2 characters'});
    } else if (key === 'name') {
      const newErrors = {...errors};
      delete newErrors.name;
      setErrors(newErrors);
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setForm({...form, date: selectedDate, time: ''});
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!form.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (form.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }
    
    const cleanedNumber = form.phoneNumber.replace(/\D/g, '');
    if (!cleanedNumber) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!validatePhoneNumber(cleanedNumber)) {
      newErrors.phoneNumber = 'Valid Pakistani number required';
    }
    
    if (!form.vehicleType.trim()) {
      newErrors.vehicleType = 'Vehicle type is required';
    }
    
    if (!form.issueDetail.trim()) {
      newErrors.issueDetail = 'Issue details are required';
    }
    
    if (!form.location.trim()) {
      newErrors.location = 'Location is required';
    }
    
    if (!form.time) {
      newErrors.time = 'Time slot is required';
    }
    
    // Validate date is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (form.date < today) {
      newErrors.date = 'Date cannot be in the past';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setSubmitting(true);
    try {
      // Prepare booking data - NO serviceId at all
      const bookingData = {
        mechanicId: selectedMechanic._id,
        name: form.name.trim(),
        vehicleType: form.vehicleType.trim(),
        issueDetail: form.issueDetail.trim(),
        location: form.location.trim(),
        phoneNumber: form.phoneNumber.replace(/\D/g, ''),
        date: form.date.toISOString().split('T')[0],
        time: form.time // This should be in HH:MM format (e.g., "08:00")
      };

      // Add optional vehicleId if available
      if (vehicle?._id) {
        bookingData.vehicleId = vehicle._id;
      }

      console.log('Submitting booking data:', bookingData);
      
      const response = await customerAPI.createBooking(bookingData);
      
      if (response.data.success) {
        Alert.alert(
          'Success', 
          'Booking created successfully!',
          [
            { 
              text: 'View Bookings', 
              onPress: () => navigation.navigate('Bookings')
            },
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Failed to create booking');
      }
    } catch (error) {
      console.error('Booking error:', error);
      
      // Handle specific error cases
      if (error.response?.data?.errors) {
        const errorMessages = error.response.data.errors.join(', ');
        Alert.alert('Validation Error', errorMessages);
      } else if (error.response?.data?.message) {
        Alert.alert('Error', error.response.data.message);
      } else {
        Alert.alert('Error', 'Failed to create booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const suggestedLocations = ['Home', 'Office', 'Current Location'];

  const selectSuggestedLocation = (location) => {
    setForm({...form, location});
    const newErrors = {...errors};
    delete newErrors.location;
    setErrors(newErrors);
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const isTimeSlotSelected = (slotValue) => {
    return form.time === slotValue;
  };

  const isTimeSlotAvailable = (slot) => {
    return availableTimeSlots.includes(slot);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{flex: 1}}
    >
      <ScrollView contentContainerStyle={styles.container}>
        {/* User Profile Section */}
        {userProfile && (
          <View style={styles.userProfileSection}>
            <Text style={styles.sectionTitle}>Your Profile</Text>
            <View style={styles.userProfileContainer}>
              {userProfile.profileImage ? (
                <Image 
                  source={{ uri: userProfile.profileImage }} 
                  style={styles.userProfileImage}
                />
              ) : (
                <View style={styles.userProfileIcon}>
                  <Icon name="account" size={32} color="#003366" />
                </View>
              )}
              <View style={styles.userProfileDetails}>
                <Text style={styles.userProfileName}>{userProfile.fullName || 'User'}</Text>
                {userProfile.phone && (
                  <Text style={styles.userProfilePhone}>{userProfile.phone}</Text>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Mechanic Information */}
        {selectedMechanic && (
          <View style={styles.mechanicInfo}>
            {selectedMechanic.userId?.profileImage ? (
              <Image 
                source={{ uri: selectedMechanic.userId.profileImage }} 
                style={styles.mechanicImage}
              />
            ) : (
              <View style={styles.mechanicImagePlaceholder}>
                <Icon name="account" size={24} color="#64748B" />
              </View>
            )}
            <View style={styles.mechanicDetails}>
              <Text style={styles.mechanicName}>
                {selectedMechanic.userId?.fullName || selectedMechanic.name || 'Mechanic'}
              </Text>
              <View style={styles.ratingContainer}>
                <Icon name="star" size={16} color="#FFD700" />
                <Text style={styles.ratingText}>
                  {selectedMechanic.rating || '4.5'}
                </Text>
                {selectedMechanic.experience && (
                  <Text style={styles.experienceText}>
                    • {selectedMechanic.experience} years experience
                  </Text>
                )}
              </View>
              {selectedMechanic.services && (
                <Text style={styles.servicesText} numberOfLines={1}>
                  Services: {selectedMechanic.services.join(', ')}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* General Service Info */}
        <View style={styles.generalServiceInfo}>
          <Icon name="wrench" size={24} color="#003366" />
          <View style={styles.serviceDetails}>
            <Text style={styles.serviceName}>General Repair Service</Text>
            <Text style={styles.serviceDescription}>
              The mechanic will diagnose and fix the issue described below
            </Text>
          </View>
        </View>
        
        {/* Vehicle Information */}
        {vehicle && (
          <View style={styles.vehicleInfo}>
            <Icon name="car" size={24} color="#003366" />
            <View style={styles.vehicleDetails}>
              <Text style={styles.vehicleTitle}>Selected Vehicle</Text>
              <Text style={styles.vehicleText}>
                {vehicle.make} {vehicle.model} ({vehicle.year})
              </Text>
              {vehicle.registrationNo && (
                <Text style={styles.vehicleText}>Reg: {vehicle.registrationNo}</Text>
              )}
            </View>
          </View>
        )}
        
        <View style={styles.formContainer}>
          {/* Name Field */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              value={form.name}
              onChangeText={(text) => handleChange('name', text)}
              style={[styles.input, errors.name ? styles.inputError : null]}
              placeholder="Enter your full name"
              placeholderTextColor="#999"
              maxLength={50}
            />
            {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
          </View>

          {/* Vehicle Type Field */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Vehicle Type *</Text>
            <TextInput
              value={form.vehicleType}
              onChangeText={(text) => handleChange('vehicleType', text)}
              style={[styles.input, errors.vehicleType ? styles.inputError : null]}
              placeholder="e.g., Toyota Camry, Honda Civic"
              placeholderTextColor="#999"
              maxLength={30}
            />
            {errors.vehicleType ? <Text style={styles.errorText}>{errors.vehicleType}</Text> : null}
          </View>

          {/* Issue Detail Field */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Issue Details *</Text>
            <TextInput
              value={form.issueDetail}
              onChangeText={(text) => handleChange('issueDetail', text)}
              style={[styles.input, styles.multilineInput, errors.issueDetail ? styles.inputError : null]}
              placeholder="Describe your vehicle issue"
              placeholderTextColor="#999"
              multiline={true}
              numberOfLines={4}
              maxLength={500}
            />
            {errors.issueDetail ? <Text style={styles.errorText}>{errors.issueDetail}</Text> : null}
          </View>

          {/* Location Field */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Location *</Text>
            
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
              value={form.location}
              onChangeText={(text) => handleChange('location', text)}
              style={[styles.input, errors.location ? styles.inputError : null]}
              placeholder="Enter your address or use quick options"
              placeholderTextColor="#999"
              maxLength={100}
            />
            {errors.location ? <Text style={styles.errorText}>{errors.location}</Text> : null}
          </View>

          {/* Phone Number Field */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              value={form.phoneNumber}
              onChangeText={handlePhoneNumberChange}
              style={[styles.input, errors.phoneNumber ? styles.inputError : null]}
              placeholder="03XX-XXXXXXX or +923XX-XXXXXXX"
              placeholderTextColor="#999"
              keyboardType="phone-pad"
              maxLength={14}
            />
            {errors.phoneNumber ? (
              <Text style={styles.errorText}>{errors.phoneNumber}</Text>
            ) : null}
          </View>

          {/* Date Field */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Preferred Date *</Text>
            <TouchableOpacity 
              style={[styles.input, styles.dateInput]}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateText}>{formatDate(form.date)}</Text>
              <Icon name="calendar" size={20} color="#666" />
            </TouchableOpacity>
            
            {showDatePicker && (
              <DateTimePicker
                value={form.date}
                mode="date"
                display="default"
                onChange={handleDateChange}
                minimumDate={new Date()}
              />
            )}
            {errors.date ? <Text style={styles.errorText}>{errors.date}</Text> : null}
          </View>

          {/* Time Field */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Preferred Time *</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.timeSlotsContainer}
            >
              {allTimeSlots.map((slot, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.timeSlot,
                    isTimeSlotSelected(slot) && styles.selectedTimeSlot,
                    !isTimeSlotAvailable(slot) && styles.unavailableTimeSlot
                  ]}
                  onPress={() => {
                    if (isTimeSlotAvailable(slot)) {
                      setForm({
                        ...form, 
                        time: slot // This ensures proper HH:MM format
                      });
                      
                      const newErrors = {...errors};
                      delete newErrors.time;
                      setErrors(newErrors);
                    }
                  }}
                  disabled={!isTimeSlotAvailable(slot)}
                >
                  <Text style={[
                    styles.timeSlotText,
                    isTimeSlotSelected(slot) && styles.selectedTimeSlotText,
                    !isTimeSlotAvailable(slot) && styles.unavailableTimeSlotText
                  ]}>
                    {slot}
                  </Text>
                  {!isTimeSlotAvailable(slot) && (
                    <Icon name="close" size={12} color="#ef4444" style={styles.unavailableIcon} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
            {errors.time ? <Text style={styles.errorText}>{errors.time}</Text> : null}
            <Text style={styles.timeSlotHint}>
              {availableTimeSlots.length === 0 ? 'Loading available times...' : 
               `Available times for ${formatDate(form.date)}`}
            </Text>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity 
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]} 
          onPress={handleSubmit}
          activeOpacity={0.8}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <>
              <Text style={styles.submitText}>Confirm Booking</Text>
              <Icon name="send-check" size={20} color="white" style={styles.submitIcon} />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#f8fafc',
  },
  userProfileSection: {
    backgroundColor: 'white',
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
  userProfileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userProfileIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e6f2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userProfileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  userProfileDetails: {
    flex: 1,
  },
  userProfileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  userProfilePhone: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  mechanicInfo: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mechanicImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  mechanicImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  mechanicDetails: {
    flex: 1,
  },
  mechanicName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 14,
    color: '#475569',
    marginLeft: 4,
    marginRight: 8,
  },
  experienceText: {
    fontSize: 14,
    color: '#64748b',
  },
  servicesText: {
    fontSize: 12,
    color: '#64748b',
  },
  serviceInfo: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  generalServiceInfo: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  serviceDetails: {
    marginLeft: 16,
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  servicePrice: {
    fontSize: 16,
    color: '#059669',
    fontWeight: '600',
  },
  vehicleInfo: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  vehicleDetails: {
    marginLeft: 16,
    flex: 1,
  },
  vehicleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  vehicleText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 2,
  },
  formContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 20,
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
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 8,
    color: '#334155',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    fontSize: 15,
  },
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 5,
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    color: '#334155',
    fontSize: 15,
  },
  timeSlotsContainer: {
    marginBottom: 10,
  },
  timeSlot: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  selectedTimeSlot: {
    backgroundColor: '#003366',
    borderColor: '#003366',
  },
  unavailableTimeSlot: {
    backgroundColor: '#f3f4f6',
    borderColor: '#d1d5db',
    opacity: 0.6,
  },
  timeSlotText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '500',
  },
  selectedTimeSlotText: {
    color: 'white',
  },
  unavailableTimeSlotText: {
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  unavailableIcon: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  timeSlotHint: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 5,
    fontStyle: 'italic',
  },
  submitButton: {
    backgroundColor: '#003366',
    padding: 16,
    borderRadius: 10,
    marginVertical: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  submitButtonDisabled: {
    backgroundColor: '#94a3b8',
  },
  submitText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 10,
  },
  submitIcon: {
    marginLeft: 5,
  },
});

export default BookingServiceScreen;