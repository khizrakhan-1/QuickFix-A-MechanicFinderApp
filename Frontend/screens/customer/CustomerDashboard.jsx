import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet, 
  FlatList,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Image
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { customerAPI } from '../../services/ApiService'; // Import the API service

const NUM_COLUMNS = 2;
const BOTTOM_MARGIN = 80;

const features = [
  { 
    id: '1', 
    icon: 'history', 
    name: 'History', 
    navigation: {
      screen: 'RequestHistory'
    }
  },
  { 
    id: '2', 
    icon: 'build', 
    name: 'Services', 
    navigation: {
      screen: 'ServicesAndVehicles'
    }
  },
  { 
    id: '3', 
    icon: 'calendar-today', 
    name: 'Booking', 
    navigation: {
      screen: 'BookingService'
    }
  },
  { 
    id: '4', 
    icon: 'feedback', 
    name: 'Feedbacks', 
    navigation: {
      screen: 'Feedbacks'
    }
  },
  { 
    id: '5', 
    icon: 'request-page', 
    name: 'Requests', 
    navigation: {
      screen: 'ServiceRequest'
    }
  },
  { 
    id: '6', 
    icon: 'payment', 
    name: 'Payment', 
    navigation: {
      screen: 'Payment'
    }
  },
];

const CustomerDashboard = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredFeatures, setFilteredFeatures] = useState(features);
  const [mechanics, setMechanics] = useState([]);
  const [filteredMechanics, setFilteredMechanics] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch approved mechanics from API
  useEffect(() => {
    fetchApprovedMechanics();
  }, []);

  const fetchApprovedMechanics = async () => {
  try {
    setLoading(true);
    setError(null);
    
    // Fetch nearby approved mechanics with proper parameters
    const response = await customerAPI.getNearbyMechanics({
      lat: 31.7167, // Default coordinates (can be replaced with user's location)
      lng: 73.9850,
      radius: 10,
      status: 'approved',
      limit: 10
    });
    
    if (response.data && response.data.success) {
      // Transform API response to match the expected format
      const approvedMechanics = response.data.data.mechanics.map(mechanic => ({
        id: mechanic._id || mechanic.id,
        name: mechanic.businessName || mechanic.userId?.fullName || 'Unknown Mechanic',
        rating: mechanic.rating || mechanic.userId?.rating || 4.5,
        distance: mechanic.distance ? `${mechanic.distance} km` : 'N/A km',
        icon: 'car-repair',
        online: Math.random() > 0.3,
        services: mechanic.services || [],
        userId: mechanic.userId,
        profileImage: mechanic.userId?.profileImage,
        location: mechanic.location || mechanic.userId?.location,
        ...mechanic
      }));
      
      setMechanics(approvedMechanics);
      setFilteredMechanics(approvedMechanics);
    } else {
      throw new Error(response.data?.message || 'Failed to fetch mechanics');
    }
  } catch (err) {
    console.error('Error fetching mechanics:', err);
    setError('Failed to load mechanics. Please try again.');
    
    // Fallback to empty array if API fails
    setMechanics([]);
    setFilteredMechanics([]);
  } finally {
    setLoading(false);
  }
};
  // Search functionality
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredFeatures(features);
      setFilteredMechanics(mechanics);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    
    // Filter features
    const filteredFeats = features.filter(feature =>
      feature.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    
    // Filter mechanics
    const filteredMechs = mechanics.filter(mechanic =>
      mechanic.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (mechanic.services && mechanic.services.some(service => 
        service.toLowerCase().includes(searchQuery.toLowerCase())
      ))
    );

    setFilteredFeatures(filteredFeats);
    setFilteredMechanics(filteredMechs);
  }, [searchQuery, mechanics]);

  const handleFeaturePress = (feature) => {
    if (feature.navigation) {
      navigation.navigate(feature.navigation.screen);
    } else {
      Alert.alert(
        'Navigation Error',
        'This feature is not properly configured',
        [{ text: 'OK' }]
      );
    }
  };

  const handleMechanicPress = (mechanic) => {
    navigation.navigate('NearbyMechanic', { 
      mechanicId: mechanic.id,
      mechanicName: mechanic.name,
      mechanicIcon: mechanic.icon,
      rating: mechanic.rating,
      distance: mechanic.distance,
      online: mechanic.online,
      mechanicData: mechanic
    });
  };

  const handleSeeAllPress = () => {
    navigation.navigate('NearbyMechanicsList', { 
      mechanics: isSearching ? filteredMechanics : mechanics 
    });
  };

  const renderFeature = ({ item }) => (
    <TouchableOpacity 
      style={styles.featureCard}
      onPress={() => handleFeaturePress(item)}
    >
      <View style={styles.featureContent}>
        <View style={styles.featureIconContainer}>
          <Icon name={item.icon} size={24} color="#003366" />
        </View>
        <Text style={styles.featureText}>{item.name}</Text>
      </View>
    </TouchableOpacity>
  );

const renderMechanic = ({ item }) => (
  <TouchableOpacity 
    style={styles.mechanicCard}
    onPress={() => handleMechanicPress(item)}
  >
    <View style={styles.mechanicIconContainer}>
      {item.profileImage ? (
        <Image 
          source={{ uri: item.profileImage }} 
          style={styles.profileImage}
        />
      ) : (
        <Icon name={item.icon} size={28} color="#003366" />
      )}
    </View>
    <View style={styles.mechanicInfo}>
      <Text style={styles.mechanicName}>{item.name}</Text>
      <View style={styles.mechanicDetails}>
        <View style={styles.ratingContainer}>
          <FontAwesome name="star" size={16} color="#FFD700" />
          <Text style={styles.ratingText}>{item.rating}</Text>
        </View>
        <Text style={styles.distanceText}>{item.distance}</Text>
        {item.online && (
          <View style={styles.onlineIndicator}>
            <Text style={styles.onlineText}>Online</Text>
          </View>
        )}
      </View>
      {item.services && item.services.length > 0 && (
        <Text style={styles.servicesText} numberOfLines={1}>
          {item.services.slice(0, 3).map(service => 
            typeof service === 'object' ? service.title || service.name : service
          ).join(', ')}
        </Text>
      )}
    </View>
    <Icon name="chevron-right" size={24} color="#003366" />
  </TouchableOpacity>
);

  const renderSearchResults = () => {
    if (!isSearching || searchQuery.trim() === '') return null;

    return (
      <>
        {filteredFeatures.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Matching Services</Text>
            <FlatList
              data={filteredFeatures}
              renderItem={renderFeature}
              keyExtractor={item => item.id}
              numColumns={NUM_COLUMNS}
              scrollEnabled={false}
              contentContainerStyle={styles.featuresGrid}
            />
          </>
        )}
        
        {filteredMechanics.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Matching Mechanics</Text>
              <TouchableOpacity onPress={handleSeeAllPress}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={filteredMechanics}
              renderItem={renderMechanic}
              keyExtractor={item => item.id}
              scrollEnabled={false}
              contentContainerStyle={styles.mechanicsList}
            />
          </>
        )}

        {filteredFeatures.length === 0 && filteredMechanics.length === 0 && (
          <View style={styles.noResultsContainer}>
            <Icon name="search-off" size={40} color="#999" />
            <Text style={styles.noResultsText}>No results found for "{searchQuery}"</Text>
          </View>
        )}
      </>
    );
  };

  const renderDefaultView = () => {
    if (isSearching) return null;

    return (
      <>
        <Text style={styles.sectionTitle}>Quick Services</Text>
        <FlatList
          data={features}
          renderItem={renderFeature}
          keyExtractor={item => item.id}
          numColumns={NUM_COLUMNS}
          scrollEnabled={false}
          contentContainerStyle={styles.featuresGrid}
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Mechanics</Text>
          <TouchableOpacity onPress={handleSeeAllPress}>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>
        
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#003366" />
            <Text style={styles.loadingText}>Loading mechanics...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Icon name="error-outline" size={40} color="#ff6b6b" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={fetchApprovedMechanics}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : mechanics.length > 0 ? (
          <FlatList
            data={mechanics}
            renderItem={renderMechanic}
            keyExtractor={item => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.mechanicsList}
          />
        ) : (
          <View style={styles.noMechanicsContainer}>
            <Icon name="handyman" size={40} color="#999" />
            <Text style={styles.noMechanicsText}>No mechanics available nearby</Text>
          </View>
        )}
      </>
    );
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={fetchApprovedMechanics}
          colors={['#003366']}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Welcome Back!</Text>
        <TouchableOpacity 
          style={styles.locationButton}
          onPress={() => Alert.alert('Location Service', 'Fetching your current location...')}
        >
          <Icon name="location-on" size={24} color="#003366" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#003366" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search mechanics or services..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      {renderSearchResults()}
      {renderDefaultView()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: BOTTOM_MARGIN,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  locationButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 24,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: '#333',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  seeAllText: {
    color: '#003366',
    fontWeight: '500',
  },
  featuresGrid: {
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  featureCard: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    marginHorizontal: 6,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  featureContent: {
    alignItems: 'center',
  },
  featureIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
  mechanicsList: {
    paddingBottom: 16,
  },
  mechanicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginHorizontal: 4,
  },
  mechanicIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  mechanicInfo: {
    flex: 1,
  },
  mechanicName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  mechanicDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  ratingText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 4,
  },
  distanceText: {
    fontSize: 14,
    color: '#666',
    marginRight: 16,
  },
  onlineIndicator: {
    backgroundColor: '#e1f5fe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  onlineText: {
    fontSize: 12,
    color: '#0288d1',
    fontWeight: '500',
  },
  servicesText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  noResultsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  noResultsText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#ff6b6b',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#003366',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontWeight: '500',
  },
  noMechanicsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  noMechanicsText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});

export default CustomerDashboard;