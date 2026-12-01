import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PendingApprovalScreen = ({ navigation, route }) => {
  const [isLoading, setIsLoading] = useState(true);
  const { email } = route.params || {};
  const [status, setStatus] = useState('pending');
  const [checkingInterval, setCheckingInterval] = useState(null);
  const [userData, setUserData] = useState(null);

  const { checkMechanicStatus, getCurrentUser } = useAuth();

  // Load user data on component mount
  useEffect(() => {
    loadUserData();
    
    // Set up interval to check status every 30 seconds
    const interval = setInterval(() => {
      checkStatus();
    }, 30000);
    
    setCheckingInterval(interval);
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, []);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('@user');
      if (userJson) {
        const user = JSON.parse(userJson);
        setUserData(user);
      }
      checkStatus();
    } catch (error) {
      console.error('Error loading user data:', error);
      setIsLoading(false);
    }
  };

  const checkStatus = async () => {
    try {
      setIsLoading(true);
      
      // First try to get fresh user data
      try {
        await getCurrentUser();
        const userJson = await AsyncStorage.getItem('@user');
        if (userJson) {
          const user = JSON.parse(userJson);
          setUserData(user);
          
          // Check if status changed
          if (user.accountStatus === 'active') {
            handleApproval();
            return;
          } else if (user.accountStatus === 'rejected') {
            handleRejection();
            return;
          }
        }
      } catch (userError) {
        console.log('Could not refresh user data, using stored data');
      }
      
      // Then check mechanic status
      const result = await checkMechanicStatus();
      const mechanicStatus = result.data?.mechanicStatus || result.status;
      const reviewNotes = result.data?.reviewNotes || result.reviewNotes;
      
      console.log('Mechanic status:', mechanicStatus);
      
      if (mechanicStatus === 'approved') {
        handleApproval();
      } else if (mechanicStatus === 'rejected') {
        handleRejection(reviewNotes);
      } else {
        setStatus(mechanicStatus || 'pending');
      }
    } catch (error) {
      console.error('Error checking mechanic status:', error);
      
      if (error.message.includes('Session expired') || error.response?.status === 401) {
        Alert.alert(
          'Session Expired',
          'Your session has expired. Please log in again to continue.',
          [
            {
              text: 'OK',
              onPress: () => navigation.replace('Login')
            }
          ]
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproval = () => {
    if (checkingInterval) {
      clearInterval(checkingInterval);
    }
    
    Alert.alert(
      'Approved!',
      'Your mechanic application has been approved. You can now access your dashboard.',
      [
        {
          text: 'OK',
          onPress: () => navigation.replace('MechanicDashboard')
        }
      ]
    );
  };

  const handleRejection = (reviewNotes = '') => {
    if (checkingInterval) {
      clearInterval(checkingInterval);
    }
    
    Alert.alert(
      'Application Rejected',
      reviewNotes || 'Your mechanic application has been rejected. Please contact support for more information.',
      [
        {
          text: 'Contact Support',
          onPress: () => navigation.navigate('ContactSupport')
        },
        {
          text: 'OK',
          onPress: () => navigation.navigate('Login'),
          style: 'cancel'
        }
      ]
    );
  };

  const handleManualCheck = () => {
    checkStatus();
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('@authToken');
      await AsyncStorage.removeItem('@user');
      navigation.replace('Login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Icon name="pending-actions" size={80} color="#003366" />
      </View>
      
      <Text style={styles.title}>Application Under Review</Text>
      
      <Text style={styles.message}>
        Your mechanic application is currently under review by our admin team.
        This process usually takes 24-48 hours. You will receive a notification
        once your application has been approved.
      </Text>
      
      <View style={styles.statusContainer}>
        {isLoading ? (
          <ActivityIndicator size="small" color="#003366" />
        ) : (
          <Icon name="schedule" size={24} color="#003366" />
        )}
        <Text style={styles.statusText}>
          Status: {isLoading ? 'Checking...' : (status === 'pending' ? 'Pending Approval' : status.charAt(0).toUpperCase() + status.slice(1))}
        </Text>
      </View>
      
      <TouchableOpacity
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={handleManualCheck}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>Check Status</Text>
        )}
      </TouchableOpacity>
      
      <TouchableOpacity
        style={[styles.button, styles.returnButton, isLoading && styles.buttonDisabled]}
        onPress={handleLogout}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>Return to Login</Text>
      </TouchableOpacity>
      
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5'
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFF3CD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 25,
    borderWidth: 3,
    borderColor: '#FFEAA7'
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#2c3e50'
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#7f8c8d',
    lineHeight: 22,
    paddingHorizontal: 10
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6c757d',
    padding: 15,
    borderRadius: 8,
    marginBottom: 25
  },
  statusText: {
    marginLeft: 10,
    color: '#003366',
    fontWeight: '500',
    fontSize: 16
  },
  button: {
    backgroundColor: '#003366',
    padding: 15,
    borderRadius: 8,
    width: '80%',
    alignItems: 'center',
    marginBottom: 15
  },
  returnButton: {
    backgroundColor: '#6c757d',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16
  },
  buttonDisabled: {
    opacity: 0.6,
  }
});

export default PendingApprovalScreen;