import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  FlatList, 
  StyleSheet, 
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { customerAPI } from '../../services/ApiService';

const ServicesAndVehiclesScreen = ({ navigation, route }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Get mechanicId from route params or use a default
  const mechanicId = route.params?.mechanicId || null;

  const fetchServices = async () => {
    try {
      let response;
      
      if (mechanicId) {
        // Fetch services for specific mechanic
        response = await customerAPI.getServicesByMechanic(mechanicId);
      } else {
        // Fetch all services
        response = await customerAPI.getServices();
      }
      
      if (response.data.success) {
        setServices(response.data.data || []);
      } else {
        console.log('No services found');
      }
    } catch (error) {
      console.error('Fetch services error:', error);
      Alert.alert('Error', 'Failed to load services');
    }
  };

  useEffect(() => {
    fetchData();
  }, [mechanicId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      await fetchServices();
    } catch (error) {
      console.error('Fetch data error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const filteredServices = services.filter(service =>
    service.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderServiceItem = ({ item }) => (
    <View style={styles.serviceItem}>
      <View style={styles.serviceInfo}>
        <Text style={styles.serviceName}>{item.title}</Text>
        <Text style={styles.serviceDescription} numberOfLines={2}>
          {item.description || 'No description provided'}
        </Text>
        <View style={styles.serviceDetails}>
          <Text style={styles.servicePrice}>₨ {item.price?.toLocaleString('en-PK')}</Text>
          <Text style={styles.serviceDuration}>{item.duration || 1}h</Text>
        </View>
        {item.mechanicId && (
          <Text style={styles.mechanicName}>
            By: {item.mechanicId.name || 'Professional Mechanic'}
          </Text>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3498db" />
        <Text style={styles.loadingText}>Loading services...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Search Header */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={24} color="#003366" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search services..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Mechanic Info Header */}
      {mechanicId && services.length > 0 && services[0].mechanic && (
        <View style={styles.mechanicHeader}>
          <Text style={styles.mechanicHeaderText}>
            Services offered by {services[0].mechanic.fullName}
          </Text>
        </View>
      )}

      {/* Services List */}
      <FlatList
        data={filteredServices}
        renderItem={renderServiceItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#003366']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="handyman" size={60} color="#CBD5E1" />
            <Text style={styles.emptyText}>
              {searchQuery ? 'No services found' : 'No services available'}
            </Text>
            <Text style={styles.emptySubtext}>
              Check back later for available services
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
  },
  mechanicHeader: {
    backgroundColor: '#e3f2fd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#2196f3',
  },
  mechanicHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1565c0',
  },
  listContainer: {
    paddingBottom: 20,
    flexGrow: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#64748B',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
  },
  serviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  serviceDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  servicePrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#27ae60',
  },
  serviceDuration: {
    fontSize: 14,
    color: '#666',
  },
  mechanicName: {
    fontSize: 12,
    color: '#7f8c8d',
    fontStyle: 'italic',
  },
});

export default ServicesAndVehiclesScreen;