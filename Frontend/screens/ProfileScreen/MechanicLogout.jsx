import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const MechanicLogout = () => {
  const navigation = useNavigation();

  const logout = async () => {
  await AsyncStorage.removeItem("token");
  navigation.replace("Login");
};
  // useEffect(() => {
  //   // Simulate logout process
  //   const logout = async () => {
  //     // Clear user data from storage (AsyncStorage, SecureStore, etc.)
  //     try {
  //       // Remove user token or any stored authentication data
  //       await AsyncStorage.removeItem('userToken');
  //       await AsyncStorage.removeItem('userData');
        
  //       // Simulate logout process delay
  //       setTimeout(() => {
  //         // Navigate to Login screen and reset navigation stack
  //         navigation.reset({
  //           index: 0,
  //           routes: [{ name: 'Login' }],
  //         });
  //       }, 1500);
  //     } catch (error) {
  //       console.error('Logout error:', error);
  //       navigation.reset({
  //         index: 0,
  //         routes: [{ name: 'Login' }],
  //       });
  //     }
  //   };

  //   logout();
  // }, [navigation]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#002244" />
      <Text style={styles.logoutText}>Logging out...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  logoutText: {
    marginTop: 20,
    fontSize: 16,
    color: '#002244',
    fontWeight: '500',
  },
});

export default MechanicLogout;