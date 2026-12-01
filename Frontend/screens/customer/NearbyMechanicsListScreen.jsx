import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import customerAPI from '../../services/CustomerService';

const NearbyMechanicsListScreen = ({ route, navigation }) => {
  const { service, vehicle } = route.params;
  const [mechanics, setMechanics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchNearbyMechanics();
  }, [service]);

  const fetchNearbyMechanics = async () => {
    try {
      setLoading(true);
      
      // Fetch nearby approved mechanics with proper parameters
      const response = await customerAPI.getNearbyMechanics({
        lat: 31.7167, // Default coordinates (can be replaced with user's location)
        lng: 73.9850,
        radius: 10,
        status: 'approved'
      });
      
      if (response.data.success) {
        const mechanicsData = response.data.data.mechanics || response.data.data || [];
        
        // Filter mechanics by service if service is provided
        let filteredMechanics = mechanicsData;
        if (service && service.title) {
          filteredMechanics = mechanicsData.filter(mechanic => 
            mechanic.services && mechanic.services.some(s => {
              const serviceTitle = typeof s === 'object' ? s.title || s.name : s;
              return serviceTitle?.toLowerCase().includes(service.title.toLowerCase());
            })
          );
        }
        
        setMechanics(filteredMechanics);
      } else {
        throw new Error(response.data.message || 'Failed to fetch mechanics');
      }
    } catch (error) {
      console.error('Fetch error:', error);
      Alert.alert('Error', 'Failed to load mechanics');
      
      // Fallback: Try the search method if nearby fails
      try {
        const fallbackResponse = await customerAPI.searchMechanics(service?.title || '', {
          status: 'approved'
        });
        
        if (fallbackResponse.data.success) {
          const fallbackData = fallbackResponse.data.data.mechanics || fallbackResponse.data.data || [];
          setMechanics(fallbackData);
        }
      } catch (fallbackError) {
        console.error('Fallback fetch error:', fallbackError);
        Alert.alert('Error', 'Could not load mechanics. Please check your connection.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchNearbyMechanics();
  };

  const handleMechanicPress = (mechanic) => {
    navigation.navigate('NearbyMechanic', {
      mechanicId: mechanic._id || mechanic.id,
      service,
      vehicle,
      forBooking: true
    });
  };

  const renderMechanicItem = ({ item }) => {
    const mechanicName = item.businessName || item.name || item.userId?.fullName;
    const mechanicRating = item.rating || item.userId?.rating || 4.5;
    const profileImage = item.userId?.profileImage;
    const mechanicAddress = item.location?.address || item.userId?.location?.address || item.address;
    const distance = item.distance ? `${item.distance} km away` : '';

    return (
      <TouchableOpacity 
        style={styles.mechanicCard} 
        onPress={() => handleMechanicPress(item)}
      >
        <View style={styles.mechanicIconContainer}>
          {profileImage ? (
            <Image 
              source={{ uri: profileImage }} 
              style={styles.profileImage}
            />
          ) : (
            <Icon name="car-repair" size={32} color="#003366" />
          )}
        </View>
        
        <View style={styles.mechanicInfo}>
          <Text style={styles.mechanicName} numberOfLines={1}>
            {mechanicName}
          </Text>
          
          <View style={styles.ratingDistanceContainer}>
            <View style={styles.ratingContainer}>
              <FontAwesome name="star" size={16} color="#FFD700" />
              <Text style={styles.ratingText}>{mechanicRating}</Text>
            </View>
            
            {distance && (
              <View style={styles.distanceContainer}>
                <Icon name="location-on" size={14} color="#666" />
                <Text style={styles.distanceText}>{distance}</Text>
              </View>
            )}
          </View>
          
          {mechanicAddress && (
            <View style={styles.locationContainer}>
              <Text style={styles.locationText} numberOfLines={1}>
                {mechanicAddress}
              </Text>
            </View>
          )}
          
          {item.services && item.services.length > 0 && (
            <View style={styles.servicesContainer}>
              {item.services.slice(0, 2).map((service, index) => {
                const serviceTitle = typeof service === 'object' ? service.title || service.name : service;
                return (
                  <View key={index} style={styles.serviceTag}>
                    <Text style={styles.serviceText} numberOfLines={1}>
                      {serviceTitle}
                    </Text>
                  </View>
                );
              })}
              {item.services.length > 2 && (
                <Text style={styles.moreServicesText}>
                  +{item.services.length - 2} more
                </Text>
              )}
            </View>
          )}
        </View>
        
        <Icon name="chevron-right" size={24} color="#003366" />
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>
        {service ? `Mechanics for ${service.title}` : 'Nearby Mechanics'}
      </Text>
      <Text style={styles.headerSubtitle}>{mechanics.length} mechanics found</Text>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.centered}>
      <Icon name="handyman" size={60} color="#CBD5E1" />
      <Text style={styles.emptyText}>
        {service ? `No mechanics found for ${service.title}` : 'No mechanics found'}
      </Text>
      <Text style={styles.emptySubtext}>Try a different service or location</Text>
      <TouchableOpacity 
        style={styles.retryButton} 
        onPress={fetchNearbyMechanics}
      >
        <Text style={styles.retryButtonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );

  const renderLoading = () => (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color="#003366" />
      <Text style={styles.loadingText}>Finding nearby mechanics...</Text>
    </View>
  );

  if (loading) {
    return renderLoading();
  }

  if (mechanics.length === 0) {
    return renderEmptyState();
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={mechanics}
        renderItem={renderMechanicItem}
        keyExtractor={(item) => item._id || item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginTop: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySubtext: {
    color: '#999',
    marginTop: 5,
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#003366',
    padding: 15,
    borderRadius: 8,
    marginTop: 15,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '500',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 4,
  },
  headerSubtitle: {
    color: '#666',
    fontSize: 14,
  },
  list: {
    padding: 15,
  },
  mechanicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mechanicIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#e6f2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  mechanicInfo: {
    flex: 1,
  },
  mechanicName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  ratingDistanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
  },
  ratingText: {
    marginLeft: 4,
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  distanceText: {
    marginLeft: 4,
    color: '#666',
    fontSize: 12,
  },
  locationContainer: {
    marginBottom: 6,
  },
  locationText: {
    color: '#666',
    fontSize: 12,
  },
  servicesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  serviceTag: {
    backgroundColor: '#e6f2ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  serviceText: {
    color: '#003366',
    fontSize: 11,
    fontWeight: '500',
  },
  moreServicesText: {
    color: '#666',
    fontSize: 11,
    fontStyle: 'italic',
  },
});

export default NearbyMechanicsListScreen;