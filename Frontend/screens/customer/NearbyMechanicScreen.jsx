import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity,
  ScrollView,
  Linking,
  FlatList,
  ActivityIndicator,
  Alert,
  Image
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import customerAPI from '../../services/CustomerService';

const NearbyMechanicScreen = ({ route, navigation }) => {
  const { mechanicId, service, vehicle, forBooking } = route.params || {};
  
  const [mechanic, setMechanic] = useState(null);
  const [nearbyMechanics, setNearbyMechanics] = useState([]);
  const [mechanicServices, setMechanicServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showMenu, setShowMenu] = useState(false);
  const [mechanicPhone, setMechanicPhone] = useState(null);

  useEffect(() => {
    fetchMechanicData();
  }, [mechanicId]);

  const fetchMechanicData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch specific mechanic
      if (mechanicId) {
        const response = await customerAPI.getMechanic(mechanicId);
        if (response.data.success) {
          const mechanicData = response.data.data.mechanic || response.data.data;
          setMechanic(mechanicData);
          
          // Extract and store phone number
          const phone = mechanicData.phone || mechanicData.userId?.phone;
          setMechanicPhone(phone);
          
          // Fetch mechanic's services
          await fetchMechanicServices(mechanicId);
        } else {
          Alert.alert('Error', 'Mechanic not found');
          navigation.goBack();
          return;
        }
      }
      
      // Fetch nearby approved mechanics
      const nearbyResponse = await customerAPI.getNearbyMechanics({
        lat: 31.7167,
        lng: 73.9850,
        radius: 10,
        status: 'approved'
      });
      
      if (nearbyResponse.data.success) {
        const mechanicsData = nearbyResponse.data.data.mechanics || nearbyResponse.data.data;
        setNearbyMechanics(mechanicsData || []);
      }
    } catch (error) {
      console.error('Fetch error:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMechanicServices = async (mechanicId) => {
    try {
      const response = await customerAPI.getServicesByMechanic(mechanicId);
      if (response.data.success) {
        setMechanicServices(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching mechanic services:', error);
      // Don't show alert for services as they're secondary data
    }
  };

  const handleCall = () => {
    if (mechanicPhone) {
      Linking.openURL(`tel:${mechanicPhone}`);
    } else {
      Alert.alert('Info', 'Phone number not available');
    }
  };

  const handleDirections = () => {
    const address = mechanic?.location?.address || mechanic?.userId?.location?.address || mechanic?.address;
    if (address) {
      const encodedAddress = encodeURIComponent(address);
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`);
    } else {
      Alert.alert('Info', 'Address not available');
    }
  };

  const handleChat = () => {
    if (mechanicPhone) {
      Linking.openURL(`sms:${mechanicPhone}`);
    } else {
      Alert.alert('Info', 'Phone number not available for messaging');
    }
  };

  const handleBookMechanic = () => {
    navigation.navigate('BookingService', { 
      mechanicId: mechanic._id,
      service,
      vehicle
    });
  };

  const handleRequestService = () => {
    navigation.navigate('ServiceRequest', {
      mechanic: {
        id: mechanic._id,
        name: mechanicName,
        rating: mechanicRating
      },
      service,
      vehicle
    });
  };

  const handleReportMechanic = () => {
    navigation.navigate('Report', {
      mechanic: mechanic,
      bookingId: route.params?.bookingId
    });
  };

  const handleMenuAction = (action) => {
    setShowMenu(false);
    switch(action) {
      case 'booking':
        handleBookMechanic();
        break;
      case 'request':
        handleRequestService();
        break;
      case 'report':
        handleReportMechanic();
        break;
    }
  };

  const renderServiceTag = (service, index) => (
    <View key={index} style={styles.serviceTag}>
      <Text style={styles.serviceText}>{service.title || service}</Text>
      {service.price && (
        <Text style={styles.servicePrice}>Rs {service.price}</Text>
      )}
    </View>
  );

  const renderOtherMechanic = ({ item }) => (
    <TouchableOpacity 
      style={styles.otherMechanicCard}
      onPress={() => navigation.replace('NearbyMechanic', { 
        mechanicId: item._id,
        service,
        vehicle,
        forBooking 
      })}
    >
      <View style={styles.otherMechanicIconContainer}>
        {item.userId?.profileImage ? (
          <Image 
            source={{ uri: item.userId.profileImage }} 
            style={styles.profileImage}
          />
        ) : (
          <Icon name="car-repair" size={32} color="#003366" />
        )}
      </View>
      <Text style={styles.otherMechanicName} numberOfLines={1}>
        {item.businessName || item.name || (item.userId?.fullName || 'Mechanic')}
      </Text>
      <View style={styles.otherMechanicRating}>
        <FontAwesome name="star" size={16} color="#FFD700" />
        <Text style={styles.otherMechanicRatingText}>
          {item.rating || item.userId?.rating || 4.5}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#003366" />
        <Text style={styles.loadingText}>Loading mechanic details...</Text>
      </View>
    );
  }

  if (!mechanic) {
    return (
      <View style={styles.centered}>
        <Icon name="error" size={60} color="#ff6b6b" />
        <Text style={styles.errorText}>Mechanic not found</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchMechanicData}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const mechanicName = mechanic.businessName || mechanic.name || mechanic.userId?.fullName;
  const mechanicRating = mechanic.rating || mechanic.userId?.rating || 4.5;
  const mechanicAddress = mechanic.location?.address || mechanic.userId?.location?.address || mechanic.address;

  return (
    <View style={styles.container}>
      {/* Menu button only (no header) */}
      <TouchableOpacity 
        onPress={() => setShowMenu(!showMenu)} 
        style={styles.menuButton}
      >
        <Icon name="more-vert" size={24} color="#003366" />
      </TouchableOpacity>

      {showMenu && (
        <View style={styles.menuDropdown}>
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => handleMenuAction('booking')}
          >
            <Icon name="event" size={20} color="#003366" />
            <Text style={styles.menuItemText}>Book Service</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => handleMenuAction('request')}
          >
            <Icon name="build" size={20} color="#003366" />
            <Text style={styles.menuItemText}>Request Service</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => handleMenuAction('report')}
          >
            <Icon name="report" size={20} color="#ff6b6b" />
            <Text style={[styles.menuItemText, { color: '#ff6b6b' }]}>Report Mechanic</Text>
          </TouchableOpacity>
        </View>
      )}
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View style={styles.profileContainer}>
          <View style={styles.profileIconContainer}>
            {mechanic.userId?.profileImage ? (
              <Image source={{ uri: mechanic.userId.profileImage }} style={styles.profileImage} />
            ) : (
              <Icon name="car-repair" size={40} color="#003366" />
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.mechanicName}>{mechanicName}</Text>
            <View style={styles.ratingContainer}>
              <FontAwesome name="star" size={20} color="#FFD700" />
              <Text style={styles.ratingText}>{mechanicRating}</Text>
            </View>
          </View>
        </View>

        {/* Service Banner */}
        {service && (
          <View style={styles.serviceBanner}>
            <Icon name="build" size={20} color="#fff" />
            <Text style={styles.serviceBannerText}>Requesting: {service.title || service.name}</Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity style={styles.actionButton} onPress={handleCall} disabled={!mechanicPhone}>
            <View style={[styles.actionIcon, { backgroundColor: '#e8f5e9' }]}>
              <Icon name="phone" size={24} color="#4CAF50" />
            </View>
            <Text style={styles.actionText}>Call</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleDirections} disabled={!mechanicAddress}>
            <View style={[styles.actionIcon, { backgroundColor: '#fff3e0' }]}>
              <Icon name="directions" size={24} color="#FF9800" />
            </View>
            <Text style={styles.actionText}>Directions</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleChat} disabled={!mechanicPhone}>
            <View style={[styles.actionIcon, { backgroundColor: '#e3f2fd' }]}>
              <Icon name="chat" size={24} color="#2196F3" />
            </View>
            <Text style={styles.actionText}>Message</Text>
          </TouchableOpacity>

          {forBooking && (
            <TouchableOpacity style={styles.actionButton} onPress={handleBookMechanic}>
              <View style={[styles.actionIcon, { backgroundColor: '#003366' }]}>
                <Icon name="event" size={24} color="#fff" />
              </View>
              <Text style={styles.actionText}>Book Now</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* About Section */}
        {mechanic.about && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.sectionText}>{mechanic.about}</Text>
          </View>
        )}

        {/* Services Section */}
        {mechanicServices.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Services Offered</Text>
            <View style={styles.servicesContainer}>
              {mechanicServices.map((service, index) => renderServiceTag(service, index))}
            </View>
          </View>
        )}

        {/* Other Mechanics Section */}
        {nearbyMechanics.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Other Nearby Mechanics</Text>
            <FlatList
              data={nearbyMechanics.filter(m => m._id !== mechanic._id)}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item._id}
              renderItem={renderOtherMechanic}
              contentContainerStyle={styles.otherMechanicsList}
            />
          </View>
        )}

        {/* Contact Section */}
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Information</Text>
            {mechanicPhone && (
              <View style={styles.contactItem}>
                <Icon name="phone" size={20} color="#003366" />
                <Text style={styles.contactText}>{mechanicPhone}</Text>
              </View>
            )}
            {mechanicAddress && (
              <View style={styles.contactItem}>
                <Icon name="location-on" size={20} color="#003366" />
                <Text style={styles.contactText}>{mechanicAddress}</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    );
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#f5f5f5',
    },
    menuButton: {
      position: 'absolute',
      top: 15,
      right: 15,
      zIndex: 10,
      padding: 5,
      backgroundColor: 'white',
      borderRadius: 20,
      elevation: 3,
    },
    menuDropdown: {
      position: 'absolute',
      top: 50,
      right: 15,
      backgroundColor: 'white',
      borderRadius: 8,
      padding: 10,
      elevation: 5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
      zIndex: 1000,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 10,
      minWidth: 150,
    },
    menuItemText: {
      marginLeft: 10,
      fontSize: 14,
      color: '#333',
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
    },
    errorText: {
      fontSize: 18,
      color: '#333',
      marginVertical: 10,
    },
    retryButton: {
      backgroundColor: '#003366',
      padding: 15,
      borderRadius: 5,
    },
    retryButtonText: {
      color: 'white',
      fontWeight: '500',
    },
    profileContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#fff',
      margin: 15,
      marginTop: 60,
      padding: 15,
      borderRadius: 10,
      elevation: 2,
    },
    profileIconContainer: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: '#e6f2ff',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 15,
    },
    profileImage: {
      width: '100%',
      height: '100%',
      borderRadius: 40,
    },
    profileInfo: {
      flex: 1,
    },
    mechanicName: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#333',
    },
    ratingContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 5,
    },
    ratingText: {
      marginLeft: 5,
      color: '#333',
    },
    serviceBanner: {
      backgroundColor: '#003366',
      flexDirection: 'row',
      alignItems: 'center',
      padding: 15,
      marginHorizontal: 15,
      marginBottom: 15,
      borderRadius: 8,
    },
    serviceBannerText: {
      color: 'white',
      fontWeight: '600',
      marginLeft: 10,
    },
    actionContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginHorizontal: 15,
      marginBottom: 20,
    },
    actionButton: {
      alignItems: 'center',
    },
    actionIcon: {
      width: 50,
      height: 50,
      borderRadius: 25,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 5,
    },
    actionText: {
      fontSize: 12,
      color: '#333',
    },
    section: {
      backgroundColor: '#fff',
      margin: 15,
      padding: 15,
      borderRadius: 10,
      elevation: 2,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: '#003366',
      marginBottom: 10,
    },
    sectionText: {
      color: '#666',
      lineHeight: 20,
    },
    servicesContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    serviceTag: {
      backgroundColor: '#e6f2ff',
      padding: 10,
      borderRadius: 8,
      margin: 5,
      minWidth: 120,
    },
    serviceText: {
      color: '#003366',
      fontSize: 14,
      fontWeight: '500',
    },
    servicePrice: {
      color: '#4CAF50',
      fontSize: 12,
      marginTop: 4,
    },
    otherMechanicCard: {
      width: 120,
      backgroundColor: '#fff',
      padding: 10,
      borderRadius: 8,
      marginRight: 10,
      alignItems: 'center',
      elevation: 1,
    },
    otherMechanicIconContainer: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: '#e6f2ff',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 5,
    },
    otherMechanicName: {
      fontSize: 12,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: 5,
    },
    otherMechanicRating: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    otherMechanicRatingText: {
      fontSize: 11,
      marginLeft: 2,
    },
    otherMechanicsList: {
      paddingVertical: 5,
    },
    contactItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 5,
    },
    contactText: {
      marginLeft: 10,
      color: '#333',
    },
  });

  export default NearbyMechanicScreen;