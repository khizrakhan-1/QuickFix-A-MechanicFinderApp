import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  ActivityIndicator
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { customerAPI } from '../../services/ApiService';

const ServiceDetailScreen = ({ route }) => {
  const navigation = useNavigation();
  const { service } = route.params;
  
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mechanic, setMechanic] = useState(null);

  // Pakistani customer support numbers
  const supportNumbers = {
    general: '+93184891133',
    whatsapp: '+93184891133'
  };

  useEffect(() => {
    fetchVehicles();
    if (service.mechanicId) {
      fetchMechanicDetails();
    }
  }, [service]);

  const fetchVehicles = async () => {
    try {
      const response = await customerAPI.getVehicles();
      if (response.data.success) {
        setVehicles(response.data.data || []);
      }
    } catch (error) {
      console.error('Fetch vehicles error:', error);
    }
  };

  const fetchMechanicDetails = async () => {
    try {
      const response = await customerAPI.getMechanic(service.mechanicId);
      if (response.data.success) {
        setMechanic(response.data.data);
      }
    } catch (error) {
      console.error('Fetch mechanic details error:', error);
    }
  };

const findMechanicsForService = async () => {
  setLoading(true);
  try {
    // Fetch mechanics that offer this service
    const response = await customerAPI.searchMechanics(service.title);
    if (response.data.success) {
      const mechanics = response.data.data;
      if (mechanics.length > 0) {
        // Navigate to mechanics list screen
        navigation.navigate('MechanicsList', { 
          mechanics,
          service,
          vehicle
        });
      } else {
        Alert.alert('No Mechanics', 'No mechanics found for this service');
      }
    }
  } catch (error) {
    Alert.alert('Error', 'Could not find mechanics. Please try again.');
  } finally {
    setLoading(false);
  }
};

  const handleBookService = () => {
    if (!selectedVehicle) {
      Alert.alert('Select Vehicle', 'Please select a vehicle before booking the service.');
      return;
    }

    findMechanicsForService();
  };

  const handleCallSupport = () => {
    const number = supportNumbers.general;
    
    Alert.alert(
      'Call Support',
      'Would you like to call our support?',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Call',
          onPress: () => {
            Linking.openURL(`tel:${number}`);
          }
        }
      ]
    );
  };

  const handleWhatsAppSupport = () => {
    const message = `Hello, I need assistance with ${service.title} service.`;
    Linking.openURL(`whatsapp://send?phone=${supportNumbers.whatsapp}&text=${encodeURIComponent(message)}`);
  };

  const handleAddVehicle = () => {
  navigation.navigate('AddVehicle', {
    onVehicleAdded: (newVehicle) => {
      setSelectedVehicle(newVehicle);
      setVehicles(prev => [...prev, newVehicle]);
    }
  });
};

  const renderServiceIcon = () => {
    let iconName = 'build';
    
    if (service.title?.toLowerCase().includes('oil')) {
      iconName = 'oil-barrel';
    } else if (service.title?.toLowerCase().includes('tire') || service.title?.toLowerCase().includes('tyre')) {
      iconName = 'settings';
    } else if (service.title?.toLowerCase().includes('brake')) {
      iconName = 'stop';
    } else if (service.title?.toLowerCase().includes('battery')) {
      iconName = 'battery-charging-full';
    }
    
    return (
      <View style={styles.iconContainer}>
        <Icon name={iconName} size={60} color="#003366" />
      </View>
    );
  };

  const renderServiceFeatures = () => {
    const features = [
      { icon: 'schedule', text: `${service.duration || 1}h` },
      { icon: 'attach-money', text: `₨ ${service.price?.toLocaleString('en-PK')}` },
      { icon: 'build', text: 'Professional Tools' },
      { icon: 'verified-user', text: 'Quality Guaranteed' }
    ];

    return (
      <View style={styles.featuresContainer}>
        {features.map((feature, index) => (
          <View key={index} style={styles.featureItem}>
            <Icon name={feature.icon} size={20} color="#003366" />
            <Text style={styles.featureText}>{feature.text}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderVehicleDetails = (vehicle) => (
    <View style={styles.vehicleDetailsExpanded}>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Make/Model:</Text>
        <Text style={styles.detailValue}>{vehicle.make} {vehicle.model}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Year:</Text>
        <Text style={styles.detailValue}>{vehicle.year}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Engine:</Text>
        <Text style={styles.detailValue}>{vehicle.engine}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Transmission:</Text>
        <Text style={styles.detailValue}>{vehicle.transmission}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Fuel Type:</Text>
        <Text style={styles.detailValue}>{vehicle.fuelType}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Mileage:</Text>
        <Text style={styles.detailValue}>{vehicle.mileage}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Registration:</Text>
        <Text style={styles.detailValue}>{vehicle.registrationNo}</Text>
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Service Header */}
      <View style={styles.header}>
        <Text style={styles.serviceName}>{service.title}</Text>
        {mechanic && (
          <Text style={styles.mechanicInfo}>
            By: {mechanic.name || 'Professional Mechanic'}
          </Text>
        )}
      </View>

      {/* Service Icon */}
      {renderServiceIcon()}

      {/* Service Features */}
      {renderServiceFeatures()}

      {/* Service Description */}
      <View style={styles.descriptionContainer}>
        <Text style={styles.sectionTitle}>Service Description</Text>
        <Text style={styles.descriptionText}>
          {service.description || 'Our professional service includes comprehensive inspection, high-quality parts replacement, and thorough testing. Our certified mechanics ensure your vehicle receives the best care using state-of-the-art equipment.'}
        </Text>
      </View>

      {/* What's Included */}
      <View style={styles.includedContainer}>
        <Text style={styles.sectionTitle}>What's Included</Text>
        <View style={styles.includedList}>
          <View style={styles.includedItem}>
            <Icon name="check-circle" size={20} color="#27ae60" />
            <Text style={styles.includedText}>Comprehensive inspection</Text>
          </View>
          <View style={styles.includedItem}>
            <Icon name="check-circle" size={20} color="#27ae60" />
            <Text style={styles.includedText}>High-quality parts replacement</Text>
          </View>
          <View style={styles.includedItem}>
            <Icon name="check-circle" size={20} color="#27ae60" />
            <Text style={styles.includedText}>Professional tools and equipment</Text>
          </View>
          <View style={styles.includedItem}>
            <Icon name="check-circle" size={20} color="#27ae60" />
            <Text style={styles.includedText}>Quality assurance guarantee</Text>
          </View>
        </View>
      </View>

      {/* Select Vehicle */}
      <View style={styles.vehicleSection}>
        <Text style={styles.sectionTitle}>Select Vehicle</Text>
        {vehicles.map(vehicle => (
          <View key={vehicle._id}>
            <TouchableOpacity
              style={[
                styles.vehicleItem,
                selectedVehicle?._id === vehicle._id && styles.selectedVehicle
              ]}
              onPress={() => setSelectedVehicle(
                selectedVehicle?._id === vehicle._id ? null : vehicle
              )}
            >
              <Icon 
                name="directions-car" 
                size={24} 
                color={selectedVehicle?._id === vehicle._id ? '#003366' : '#666'} 
              />
              <View style={styles.vehicleInfo}>
                <Text style={styles.vehicleName}>{vehicle.make} {vehicle.model}</Text>
                <Text style={styles.vehicleDetails}>
                  {vehicle.year} • {vehicle.engine}
                </Text>
              </View>
              <Icon 
                name={selectedVehicle?._id === vehicle._id ? "expand-less" : "expand-more"} 
                size={24} 
                color="#003366" 
              />
            </TouchableOpacity>
            
            {selectedVehicle?._id === vehicle._id && renderVehicleDetails(vehicle)}
          </View>
        ))}
        
        <TouchableOpacity 
          style={styles.addVehicleButton}
          onPress={handleAddVehicle}
        >
          <Icon name="add" size={20} color="#3498db" />
          <Text style={styles.addVehicleText}>Add New Vehicle</Text>
        </TouchableOpacity>
      </View>

      {/* Support Options */}
      <View style={styles.supportSection}>
        <Text style={styles.sectionTitle}>Need Help?</Text>
        <View style={styles.supportOptions}>
          <TouchableOpacity 
            style={styles.supportButton}
            onPress={handleCallSupport}
          >
            <Icon name="phone" size={20} color="#fff" />
            <Text style={styles.supportButtonText}>Call Support</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.supportButton, styles.whatsappButton]}
            onPress={handleWhatsAppSupport}
          >
            <Icon name="chat" size={20} color="#fff" />
            <Text style={styles.supportButtonText}>WhatsApp</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity 
          style={[
            styles.bookButton,
            (!selectedVehicle || loading) && styles.bookButtonDisabled
          ]}
          onPress={handleBookService}
          disabled={!selectedVehicle || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Icon name="calendar-today" size={20} color="#fff" />
              <Text style={styles.bookButtonText}>Book Service</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  serviceName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 5,
  },
  mechanicInfo: {
    fontSize: 14,
    color: '#7f8c8d',
    fontStyle: 'italic',
  },
  iconContainer: {
    height: 150,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 15,
  },
  featureText: {
    marginLeft: 10,
    color: '#2c3e50',
    fontSize: 14,
  },
  descriptionContainer: {
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 15,
  },
  descriptionText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  includedContainer: {
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  includedList: {
    marginTop: 10,
  },
  includedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  includedText: {
    marginLeft: 10,
    color: '#2c3e50',
    fontSize: 14,
  },
  vehicleSection: {
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 10,
  },
  vehicleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    marginBottom: 10,
  },
  selectedVehicle: {
    borderColor: '#003366',
    backgroundColor: '#f0f7ff',
  },
  vehicleInfo: {
    flex: 1,
    marginLeft: 12,
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 2,
  },
  vehicleDetails: {
    fontSize: 14,
    color: '#666',
  },
  vehicleDetailsExpanded: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    marginTop: -10,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#2c3e50',
  },
  addVehicleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: '#3498db',
    borderStyle: 'dashed',
    borderRadius: 8,
    marginTop: 5,
  },
  addVehicleText: {
    color: '#3498db',
    fontWeight: '600',
    marginLeft: 8,
  },
  supportSection: {
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 10,
  },
  supportOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#003366',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    minWidth: '45%',
  },
  whatsappButton: {
    backgroundColor: '#25D366',
  },
  supportButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
    fontSize: 12,
  },
  actionButtons: {
    padding: 20,
    backgroundColor: '#fff',
    marginTop: 10,
  },
  bookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#003366',
    padding: 15,
    borderRadius: 8,
  },
  bookButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  bookButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default ServiceDetailScreen;