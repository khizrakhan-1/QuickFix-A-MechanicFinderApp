import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { mechanicAPI } from '../../services/ApiService';

const AddService = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [serviceData, setServiceData] = useState({
    title: '',
    description: '',
    price: '',
    duration: '1'
  });

  // Helper function for price formatting
  const formatPrice = (value) => {
    // Remove any non-digit characters except decimal point
    const cleanValue = value.replace(/[^\d.]/g, '');

    // Handle cases like ".5" becoming "0.5"
    if (cleanValue === '.') return '0.';
    if (cleanValue.startsWith('.')) return `0${cleanValue}`;

    // Limit to 2 decimal places
    const decimalParts = cleanValue.split('.');
    if (decimalParts.length > 1) {
      decimalParts[1] = decimalParts[1].slice(0, 2);
      return decimalParts.join('.');
    }

    return cleanValue;
  };

  const handleInputChange = (field, value) => {
    if (field === 'price') {
      // Format price input for PKR
      const formattedValue = formatPrice(value);
      setServiceData(prev => ({
        ...prev,
        [field]: formattedValue
      }));
    } else if (field === 'duration') {
      // Only allow numbers for duration
      const numericValue = value.replace(/[^\d]/g, '');
      setServiceData(prev => ({
        ...prev,
        [field]: numericValue
      }));
    } else {
      setServiceData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const validateForm = () => {
    if (!serviceData.title.trim()) {
      Alert.alert('Error', 'Please enter a service name');
      return false;
    }

    const price = parseFloat(serviceData.price);
    if (!serviceData.price || isNaN(price) || price <= 0 || price > 1000000) {
      Alert.alert('Error', 'Please enter a valid price between ₨ 1 and ₨ 1,000,000');
      return false;
    }

    const duration = parseInt(serviceData.duration);
    if (!serviceData.duration || isNaN(duration) || duration <= 0 || duration > 24) {
      Alert.alert('Error', 'Please enter a valid duration between 1 and 24 hours');
      return false;
    }

    return true;
  };

  const handleSaveService = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const formattedData = {
        title: serviceData.title,
        description: serviceData.description,
        price: parseFloat(serviceData.price),
        duration: parseInt(serviceData.duration)
      };

      const response = await mechanicAPI.addService(formattedData);

      if (response.data.success) {
        Alert.alert("Success", "Service added successfully!", [
          { 
            text: "OK", 
            onPress: () => navigation.navigate('MyServices')
          },
        ]);
      } else {
        Alert.alert("Error", response.data.message || "Failed to add service");
      }
    } catch (error) {
      console.error('Add service error:', error);
      console.error('Error response data:', error.response?.data);

      let errorMessage = "Failed to add service. Please try again.";

      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.errors) {
        errorMessage = Object.values(error.response.data.errors).join(', ');
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Calculate formatted price for display
  const formattedPrice = serviceData.price ? 
    `₨ ${parseFloat(serviceData.price).toLocaleString('en-PK')}` : 
    '';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContainer}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Service Details</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Service Name *</Text>
          <TextInput
            style={styles.input}
            value={serviceData.title}
            onChangeText={(text) => handleInputChange('title', text)}
            placeholder="Oil Change"
            placeholderTextColor='#6B7280'
            maxLength={100}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Service Price (PKR) *</Text>
          <View style={styles.priceInputContainer}>
            <Text style={styles.currencySymbol}>₨</Text>
            <TextInput
              style={[styles.input, styles.priceInput]}
              value={serviceData.price}
              onChangeText={(text) => handleInputChange('price', text)}
              placeholder="1000"
              placeholderTextColor='#6B7280'
              keyboardType="decimal-pad"
              maxLength={10}
            />
          </View>
          {serviceData.price ? (
            <Text style={styles.formattedPriceText}>
              {formattedPrice}
            </Text>
          ) : null}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Estimated Duration (hours) *</Text>
          <TextInput
            style={styles.input}
            value={serviceData.duration}
            onChangeText={(text) => handleInputChange('duration', text)}
            placeholder="1"
            placeholderTextColor='#6B7280'
            keyboardType="numeric"
            maxLength={2}
          />
          <Text style={styles.hintText}>Enter hours (1-24)</Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={serviceData.description}
            onChangeText={(text) => handleInputChange('description', text)}
            placeholder="Describe the service in detail..."
            placeholderTextColor='#6B7280'
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={500}
          />
          <Text style={styles.charCount}>
            {serviceData.description.length}/500 characters
          </Text>
        </View>
      </View>

      {/* Total Price Display */}
      {serviceData.price && (
        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Total Price:</Text>
          <Text style={styles.totalAmount}>
            {formattedPrice}
          </Text>
        </View>
      )}

      <View style={styles.actionButtons}>
        <TouchableOpacity 
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSaveService}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>Add Service</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          disabled={loading}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.requiredNote}>* Required fields</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  scrollContainer: {
    paddingBottom: 40,
  },
  section: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 10,
    borderRadius: 12,
    marginHorizontal: 10,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    padding: 14,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
    minWidth: 40,
    textAlign: 'center',
  },
  priceInput: {
    flex: 1,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  formattedPriceText: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '500',
    marginTop: 4,
    marginLeft: 4,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'right',
    marginTop: 4,
  },
  hintText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#0369A1',
    marginHorizontal: 10,
    marginBottom: 10,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0369A1',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#003366',
  },
  actionButtons: {
    padding: 20,
    paddingTop: 10,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#003366',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  saveButtonDisabled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  cancelButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cancelButtonText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '500',
  },
  requiredNote: {
    textAlign: 'center',
    fontSize: 12,
    color: '#64748B',
    marginTop: 10,
  },
});

export default AddService;




