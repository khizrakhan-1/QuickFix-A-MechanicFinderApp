import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Platform
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import Geolocation from '@react-native-community/geolocation';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LocationPermission = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);

  const requestLocationPermission = async () => {
    setLoading(true);
    try {
      if (Platform.OS === 'android') {
        // For Android, we need to handle permission through PermissionsAndroid
        const { PERMISSIONS, RESULTS } = await import('react-native-permissions');
        const { request } = await import('react-native-permissions');
        
        const permission = Platform.Version >= 29
          ? PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION
          : PERMISSIONS.ANDROID.ACCESS_COARSE_LOCATION;

        const result = await request(permission);
        
        if (result === RESULTS.GRANTED) {
          await AsyncStorage.setItem('locationPermission', 'granted');
          Alert.alert('Success', 'Location access granted!');
          navigation.replace('MechanicDashboard'); // Replace with your main screen
        } else {
          await AsyncStorage.setItem('locationPermission', 'denied');
          Alert.alert(
            'Location Access',
            'Location access is required for nearby service requests. You can enable it in settings.',
            [{ text: 'OK', onPress: () => navigation.replace('MechanicDashboard') }]
          );
        }
      } else {
        // For iOS
        Geolocation.requestAuthorization(
          async () => {
            await AsyncStorage.setItem('locationPermission', 'granted');
            Alert.alert('Success', 'Location access granted!');
            navigation.replace('MechanicDashboard');
          },
          async (error) => {
            await AsyncStorage.setItem('locationPermission', 'denied');
            Alert.alert(
              'Location Access',
              'Location access is required for nearby service requests. You can enable it in settings.',
              [{ text: 'OK', onPress: () => navigation.replace('MechanicDashboard') }]
            );
          }
        );
      }
    } catch (error) {
      console.error('Location permission error:', error);
      Alert.alert('Error', 'Failed to request location permission.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeny = async () => {
    await AsyncStorage.setItem('locationPermission', 'denied');
    Alert.alert(
      'Location Access',
      'Location access is required for optimal experience. You can enable it later in settings.',
      [{ text: 'OK', onPress: () => navigation.replace('MechanicEligibilityScreen') }]
    );
  };

  const openSettings = () => {
    Linking.openSettings().catch(() => {
      Alert.alert('Error', 'Unable to open settings');
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="location" size={60} color="#002244" />
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title}>Enable Location Access</Text>
        <Text style={styles.subtitle}>
          Find nearby service requests and provide accurate location-based services
        </Text>

        {/* <View style={styles.features}>
          <View style={styles.featureItem}>
            <Ionicons name="navigate" size={24} color="#3B82F6" />
            <Text style={styles.featureText}>Find nearby customers</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="map" size={24} color="#3B82F6" />
            <Text style={styles.featureText}>Optimize service routes</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="time" size={24} color="#3B82F6" />
            <Text style={styles.featureText}>Accurate arrival estimates</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="business" size={24} color="#3B82F6" />
            <Text style={styles.featureText}>Local service availability</Text>
          </View>
        </View> */}

        <View style={styles.privacyNote}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
          <Text style={styles.privacyText}>
            Your location data is encrypted and only used to provide better service matching
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.allowButton, loading && styles.buttonDisabled]}
          onPress={requestLocationPermission}
          disabled={loading}
        >
          <Ionicons name="location" size={20} color="#FFFFFF" />
          <Text style={styles.allowButtonText}>
            {loading ? 'Requesting...' : 'Allow Location Access'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.denyButton}
          onPress={handleDeny}
          disabled={loading}
        >
          <Text style={styles.denyButtonText}>Maybe Later</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingsButton}
          onPress={openSettings}
        >
          <Text style={styles.settingsButtonText}>Open Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Footer Note */}
      <Text style={styles.footerNote}>
        Required for optimal app functionality
      </Text>
    </View>
  );
};

// Utility function to check and request location permission
export const checkLocationPermission = async () => {
  try {
    const savedPermission = await AsyncStorage.getItem('locationPermission');
    
    if (savedPermission === 'granted') {
      return true;
    }

    if (savedPermission === 'denied') {
      // Check if it's been more than 3 days since last denial
      const lastDenied = await AsyncStorage.getItem('locationLastDenied');
      if (lastDenied) {
        const lastDeniedDate = new Date(lastDenied);
        const threeDaysAgo = new Date();
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
        
        if (lastDeniedDate > threeDaysAgo) {
          return false; // Don't ask again within 3 days
        }
      }
      
      // If it's been more than 3 days or first time, ask again
      await AsyncStorage.setItem('locationLastDenied', new Date().toISOString());
      return null; // Return null to indicate should ask again
    }

    // First time user
    return null;
  } catch (error) {
    console.error('Error checking location permission:', error);
    return null;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 20,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop: 10,
    // marginBottom: 10,
  },
  content: {
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 15,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  features: {
    width: '100%',
    marginBottom: 25,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    padding: 12,
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
  },
  featureText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 12,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    // marginBottom:10
  },
  privacyText: {
    fontSize: 12,
    color: '#065F46',
    marginLeft: 10,
    flex: 1,
  },
  buttonContainer: {
    width: '100%',
  },
  allowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#002244',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  allowButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  denyButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  denyButtonText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '500',
  },
  settingsButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  settingsButtonText: {
    color: '#002244',
    fontSize: 14,
    fontWeight: '500',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 20,
  },
});

export default LocationPermission;