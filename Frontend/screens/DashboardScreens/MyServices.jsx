import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  FlatList,
  RefreshControl,
  SafeAreaView,
  ScrollView
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { mechanicAPI } from '../../services/ApiService';

const MyServices = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [services, setServices] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceData, setServiceData] = useState({
    title: '',
    description: '',
    price: '',
    duration: '1'
  });

  // Helper function for price formatting
  const formatPrice = (value) => {
    const cleanValue = value.replace(/[^\d.]/g, '');
    if (cleanValue === '.') return '0.';
    if (cleanValue.startsWith('.')) return `0${cleanValue}`;
    
    const decimalParts = cleanValue.split('.');
    if (decimalParts.length > 1) {
      decimalParts[1] = decimalParts[1].slice(0, 2);
      return decimalParts.join('.');
    }
    
    return cleanValue;
  };

  const fetchServices = async () => {
    try {
      setLoading(true);
      const response = await mechanicAPI.getMyServices();
      
      if (response.data.success) {
        setServices(response.data.data || []);
      } else {
        Alert.alert("Error", response.data.message || "Failed to fetch services");
      }
    } catch (error) {
      console.error('Fetch services error:', error);
      Alert.alert("Error", error.response?.data?.message || "Failed to fetch services");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchServices();
  };

  const handleInputChange = (field, value) => {
    if (field === 'price') {
      const formattedValue = formatPrice(value);
      setServiceData(prev => ({ ...prev, [field]: formattedValue }));
    } else if (field === 'duration') {
      const numericValue = value.replace(/[^\d]/g, '');
      setServiceData(prev => ({ ...prev, [field]: numericValue }));
    } else {
      setServiceData(prev => ({ ...prev, [field]: value }));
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

      let response;
      if (editingService) {
        response = await mechanicAPI.updateService(editingService._id, formattedData);
      } else {
        response = await mechanicAPI.addService(formattedData);
      }

      if (response.data.success) {
        Alert.alert("Success", editingService ? "Service updated!" : "Service added!", [
          {
            text: "OK",
            onPress: () => {
              setModalVisible(false);
              resetForm();
              fetchServices();
            },
          },
        ]);
      } else {
        Alert.alert("Error", response.data.message || "Failed to save service");
      }
    } catch (error) {
      console.error('Save service error:', error);
      Alert.alert("Error", error.response?.data?.message || "Failed to save service");
    } finally {
      setLoading(false);
    }
  };

  const deleteService = async (serviceId) => {
    try {
      setLoading(true);
      const response = await mechanicAPI.deleteService(serviceId);

      if (response.data.success) {
        Alert.alert("Success", "Service deleted successfully!");
        fetchServices();
      } else {
        Alert.alert("Error", response.data.message || "Failed to delete service");
      }
    } catch (error) {
      console.error('Delete service error:', error);
      Alert.alert("Error", error.response?.data?.message || "Failed to delete service");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteService = (serviceId) => {
    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to delete this service?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", onPress: () => deleteService(serviceId), style: "destructive" },
      ]
    );
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setServiceData({
      title: service.title,
      description: service.description || '',
      price: service.price.toString(),
      duration: service.duration?.toString() || '1'
    });
    setModalVisible(true);
  };

  const resetForm = () => {
    setServiceData({ title: '', description: '', price: '', duration: '1' });
    setEditingService(null);
  };

  const renderServiceItem = ({ item }) => (
    <View style={styles.serviceCard}>
      <View style={styles.serviceInfo}>
        <Text style={styles.serviceTitle}>{item.title}</Text>
        <Text style={styles.serviceDescription} numberOfLines={2}>
          {item.description || 'No description provided'}
        </Text>
        <View style={styles.serviceMeta}>
          <Text style={styles.servicePrice}>₨ {item.price.toLocaleString('en-PK')}</Text>
          <Text style={styles.serviceDuration}>{item.duration || 1}h</Text>
        </View>
      </View>
      <View style={styles.serviceActions}>
        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={() => openEditModal(item)}
        >
          <Ionicons name="create-outline" size={20} color="#003366" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={() => handleDeleteService(item._id)}
        >
          <Ionicons name="trash-outline" size={20} color="#FF3B30" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        {/* <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#002244" />
          </TouchableOpacity>
          <Text style={styles.title}>My Services</Text>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => navigation.navigate('AddService')}
          >
            <Ionicons name="add" size={24} color="#002244" />
          </TouchableOpacity>
        </View> */}

        {loading && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#003366" />
            <Text style={styles.loadingText}>Loading services...</Text>
          </View>
        ) : services.length > 0 ? (
          <FlatList
            data={services}
            renderItem={renderServiceItem}
            keyExtractor={item => item._id}
            contentContainerStyle={styles.listContainer}
            refreshControl={
              <RefreshControl 
                refreshing={refreshing} 
                onRefresh={onRefresh} 
                colors={['#003366']}
              />
            }
          />
        ) : (
          <View style={styles.centerContainer}>
            <Ionicons name="construct" size={60} color="#D1D5DB" />
            <Text style={styles.emptyText}>No services added yet</Text>
            <Text style={styles.emptySubtext}>
              Start by adding your first service to get customers
            </Text>
            <TouchableOpacity 
              style={styles.addFirstButton}
              onPress={() => navigation.navigate('AddService')}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.addFirstButtonText}>Add First Service</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Edit Service Modal */}
        <Modal animationType="slide" transparent={true} visible={modalVisible}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingService ? 'Edit Service' : 'Add New Service'}
                </Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalForm}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Service Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Oil Change"
                    value={serviceData.title}
                    onChangeText={(text) => handleInputChange('title', text)}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Service Price (PKR) *</Text>
                  <View style={styles.priceInputContainer}>
                    <Text style={styles.currencySymbol}>₨</Text>
                    <TextInput
                      style={[styles.input, styles.priceInput]}
                      placeholder="1000"
                      value={serviceData.price}
                      onChangeText={(text) => handleInputChange('price', text)}
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Duration (hours) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="1"
                    value={serviceData.duration}
                    onChangeText={(text) => handleInputChange('duration', text)}
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Description</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Describe the service in detail..."
                    value={serviceData.description}
                    onChangeText={(text) => handleInputChange('description', text)}
                    multiline
                    numberOfLines={4}
                  />
                </View>
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={() => {
                    setModalVisible(false);
                    resetForm();
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                  onPress={handleSaveService}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveButtonText}>
                      {editingService ? 'Update' : 'Add'} Service
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  container: {
    flex: 1,
  },
  addButton: {
    padding: 4,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  addFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#003366',
    padding: 12,
    borderRadius: 8,
  },
  addFirstButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  listContainer: {
    padding: 16,
  },
  serviceCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  serviceInfo: {
    flex: 1,
    marginRight: 12,
  },
  serviceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  serviceMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0C4A6E',
  },
  serviceDuration: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  serviceActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
  },
  modalForm: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
  },
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    padding: 12,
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
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    marginRight: 12,
  },
  cancelButtonText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#003366',
  },
  saveButtonDisabled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default MyServices;