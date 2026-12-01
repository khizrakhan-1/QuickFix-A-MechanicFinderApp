// mechanic dashboard with wallet details
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Easing,
  ActivityIndicator
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import SimpleLineIcons from 'react-native-vector-icons/SimpleLineIcons';

// import Geolocation from '@react-native-community/geolocation';

const MechanicDashboard = ({ navigation }) => {
  const [walletBalance, setWalletBalance] = useState(1250.75);
  const [showWallet, setShowWallet] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const spinValue = new Animated.Value(0);

  const handleLocationPress = () => {
    setLocationLoading(true);
    // Simulate location loading
    setTimeout(() => {
      setLocationLoading(false);
      navigation.navigate('MapScreen', { showCurrentLocation: true });
    }, 1000);
  };

  // Animation for wallet toggle
  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg']
  });

  const toggleWallet = () => {
    Animated.timing(spinValue, {
      toValue: showWallet ? 0 : 1,
      duration: 300,
      easing: Easing.linear,
      useNativeDriver: true
    }).start();
    setShowWallet(!showWallet);
  };

  return (
    <View style={styles.fullContainer}>
      <ScrollView contentContainerStyle={styles.container}>

        {/* Wallet Summary Card */}
        <View style={styles.walletSummary}>
          <View style={styles.walletHeader}>
            <Text style={styles.walletTitle}>Wallet Balance</Text>
            {/* <TouchableOpacity onPress={toggleWallet}>
              <Animated.View style={{ transform: [{ rotate: spin }] }}>
                <Ionicons name="chevron-down" size={24} color="#003366" />
              </Animated.View>
            </TouchableOpacity> */}
          </View>

          <Text style={styles.walletAmount}>${walletBalance.toFixed(2)}</Text>

          <View style={styles.walletActions}>
            {/* <TouchableOpacity
              style={[styles.walletButton, styles.withdrawButton]}
              onPress={() => navigation.navigate('WithdrawFunds')}
            >
              <Text style={styles.walletButtonText}>Withdraw</Text>
            </TouchableOpacity> */}
          </View>
        </View>

        <View style={styles.divider} />

        {/* Feature Grid */}
        <View style={styles.grid}>
          {/* Row 1 */}
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('AddService')}
            >
              <MaterialCommunityIcons name="plus-thick" size={30} color="#003366" />
              <Text style={styles.cardText}>Add Services</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('MyServices')}
            >
              <MaterialCommunityIcons name="account-wrench" size={30} color="#003366" />
              <Text style={styles.cardText}>My Services</Text>
            </TouchableOpacity>
          </View>

          {/* Row 2 */}
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('MechanicBookingSchedule')}
            >
              <MaterialCommunityIcons name="calendar-range-outline" size={30} color="#003366" />
              <Text style={styles.cardText}>View Schedule Bookings</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('UpdateAvailability')}
            >
              <MaterialCommunityIcons name="calendar-clock" size={28} color="#003366" />
              <Text style={styles.cardText}>Update Availability</Text>
            </TouchableOpacity>
          </View>

          {/* Row 3 */}
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('MechanicServiceHistory')}
            >
              <MaterialCommunityIcons name="history" size={30} color="#003366" />
              <Text style={styles.cardText}>Service History</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('IncomingRequestsScreen')}
            >
              <Ionicons name="notifications-outline" size={30} color="#003366" />
              <Text style={styles.cardText}>View Incoming Requests</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={() => navigation.navigate('MechanicDashboard')}
        >
          <SimpleLineIcons name="home" size={24} color="#003366" />
          <Text style={styles.navText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleLocationPress}
          style={[styles.navButton]}
        >
          <Ionicons name="location-outline" size={26} color="#003366" />
          <Text style={styles.navText}>Location</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => navigation.navigate('MyProfile')}
        >
          <Ionicons name="person-outline" size={24} color="#003366" />
          <Text style={styles.navText}>Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fullContainer: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  container: {
    flexGrow: 1,
    paddingBottom: 70,
  },
  walletSummary: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 15,
    margin: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  walletTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  walletAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#002244',
    marginVertical: 5,
  },
  walletActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  walletButton: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  withdrawButton: {
    backgroundColor: '#768ba3ff',
  },
  walletButtonText: {
    fontWeight: '600',
  },
  grid: {
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  card: {
    width: '45%',
    aspectRatio: 1,
    borderRadius: 14,
    padding: 15,
    elevation: 3,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 10,
    color: '#1E293B',
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#ccc',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navButton: {
    padding: 10,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default MechanicDashboard;