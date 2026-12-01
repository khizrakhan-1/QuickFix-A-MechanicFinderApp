import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Alert, 
  ActivityIndicator,
  TouchableOpacity,
  SafeAreaView
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../../context/AuthContext';

const LogoutScreen = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation();
  const { logout } = useAuth();

const handleLogout = useCallback(async () => {
  setIsLoading(true);
  try {
    // Call the logout function from AuthContext
    await logout();
    
    // Navigate to the login screen after successful logout
    navigation.reset({
      index: 0,
      routes: [{ name: 'Auth' }],
    });
  } catch (error) {
    console.error('Logout error:', error);
    Alert.alert('Error', error.message || 'Failed to logout. Please try again.');
  } finally {
    setIsLoading(false);
  }
}, [logout, navigation]);

  const confirmLogout = useCallback(() => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          onPress: handleLogout,
          style: 'destructive',
        },
      ],
      { cancelable: false }
    );
  }, [handleLogout]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.content}>
          <Icon 
            name="exit-to-app" 
            size={80} 
            color="#003366" 
            style={styles.icon} 
          />
          <Text style={styles.title}>Ready to leave?</Text>
          <Text style={styles.subtitle}>
            You'll need to login again to access your account.
          </Text>
          
          {isLoading ? (
            <ActivityIndicator 
              size="large" 
              color="#003366" 
              style={styles.loader} 
            />
          ) : (
            <TouchableOpacity 
              style={[styles.logoutButton, isLoading && styles.disabledButton]}
              onPress={confirmLogout}
              disabled={isLoading}
              activeOpacity={0.7}
            >
              <Text style={styles.logoutButtonText}>
                {isLoading ? 'Logging out...' : 'Logout'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    alignItems: 'center',
  },
  icon: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  logoutButton: {
    backgroundColor: '#003366',
    padding: 16,
    borderRadius: 8,
    width: '100%',
    maxWidth: 280,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  disabledButton: {
    opacity: 0.6,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  loader: {
    marginVertical: 16,
  },
});

export default LogoutScreen;
// import React, { useState, useCallback } from 'react';
// import { 
//   View, 
//   Text, 
//   StyleSheet, 
//   Alert, 
//   ActivityIndicator,
//   TouchableOpacity,
//   SafeAreaView
// } from 'react-native';
// import { useNavigation, useRoute } from '@react-navigation/native';
// import Icon from 'react-native-vector-icons/MaterialIcons';
// import AuthService from '../../services/AuthService';
// import { useAuth } from '../../context/AuthContext';

// const LogoutScreen = () => {
//   const [isLoading, setIsLoading] = useState(false);
//   const navigation = useNavigation();
//   const route = useRoute();
//   const { logout } = useAuth();
  
//   const logoutType = route.params?.logoutType || 'single';
//   const reason = route.params?.reason || 'user_initiated';

//   const handleLogout = useCallback(async () => {
//     setIsLoading(true);
//     try {
//       // Call backend logout API
//       const result = await AuthService.logoutUser(logoutType, reason);
      
//       if (result.success) {
//         // Clear local storage and context
//         await logout();
        
//         // Navigate to login screen
//         navigation.reset({
//           index: 0,
//           routes: [{ name: 'Login' }],
//         });
        
//         // Show success message
//         Alert.alert('Success', 'You have been logged out successfully', [
//           { text: 'OK' }
//         ]);
//       }
//     } catch (error) {
//       console.error('Logout error:', error);
//       Alert.alert(
//         'Logout Error', 
//         error.message || 'Failed to logout. Please try again.',
//         [
//           { text: 'Try Again', onPress: () => handleLogout() },
//           { text: 'Cancel', style: 'cancel' }
//         ]
//       );
//     } finally {
//       setIsLoading(false);
//     }
//   }, [logout, navigation, logoutType, reason]);

//   const confirmLogout = useCallback(() => {
//     const message = logoutType === 'all_devices' 
//       ? 'Are you sure you want to logout from all devices? This will end all your active sessions.'
//       : 'Are you sure you want to logout?';
    
//     Alert.alert(
//       'Confirm Logout',
//       message,
//       [
//         {
//           text: 'Cancel',
//           style: 'cancel',
//         },
//         {
//           text: 'Logout',
//           onPress: handleLogout,
//           style: 'destructive',
//         },
//       ],
//       { cancelable: true }
//     );
//   }, [handleLogout, logoutType]);

//   // Auto-confirm if logout was initiated programmatically
//   React.useEffect(() => {
//     if (route.params?.autoConfirm) {
//       confirmLogout();
//     }
//   }, [route.params, confirmLogout]);

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <View style={styles.container}>
//         <View style={styles.content}>
//           <Icon 
//             name="exit-to-app" 
//             size={80} 
//             color="#003366" 
//             style={styles.icon} 
//           />
          
//           <Text style={styles.title}>
//             {logoutType === 'all_devices' ? 'Logout All Devices' : 'Ready to leave?'}
//           </Text>
          
//           <Text style={styles.subtitle}>
//             {logoutType === 'all_devices' 
//               ? 'This will sign you out from all devices and revoke all active sessions.'
//               : 'You\'ll need to login again to access your account.'
//             }
//           </Text>
          
//           {isLoading ? (
//             <View style={styles.loadingContainer}>
//               <ActivityIndicator 
//                 size="large" 
//                 color="#003366" 
//                 style={styles.loader} 
//               />
//               <Text style={styles.loadingText}>Logging out...</Text>
//             </View>
//           ) : (
//             <TouchableOpacity 
//               style={[styles.logoutButton, isLoading && styles.disabledButton]}
//               onPress={confirmLogout}
//               disabled={isLoading}
//               activeOpacity={0.7}
//             >
//               <Text style={styles.logoutButtonText}>
//                 {logoutType === 'all_devices' ? 'Logout All Devices' : 'Logout'}
//               </Text>
//             </TouchableOpacity>
//           )}
          
//           {logoutType === 'single' && (
//             <TouchableOpacity 
//               style={styles.logoutAllButton}
//               onPress={() => navigation.navigate('Logout', { 
//                 logoutType: 'all_devices',
//                 autoConfirm: true 
//               })}
//               disabled={isLoading}
//             >
//               <Text style={styles.logoutAllButtonText}>Logout from all devices</Text>
//             </TouchableOpacity>
//           )}
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: '#fff',
//   },
//   container: {
//     flex: 1,
//     justifyContent: 'center',
//     padding: 24,
//   },
//   content: {
//     alignItems: 'center',
//   },
//   icon: {
//     marginBottom: 24,
//   },
//   title: {
//     fontSize: 24,
//     fontWeight: 'bold',
//     color: '#003366',
//     marginBottom: 8,
//     textAlign: 'center',
//   },
//   subtitle: {
//     fontSize: 16,
//     color: '#666',
//     textAlign: 'center',
//     marginBottom: 32,
//     lineHeight: 24,
//     paddingHorizontal: 16,
//   },
//   logoutButton: {
//     backgroundColor: '#003366',
//     padding: 16,
//     borderRadius: 8,
//     width: '100%',
//     maxWidth: 280,
//     marginBottom: 16,
//   },
//   logoutAllButton: {
//     padding: 12,
//   },
//   logoutAllButtonText: {
//     color: '#003366',
//     fontSize: 14,
//     textDecorationLine: 'underline',
//   },
//   disabledButton: {
//     opacity: 0.6,
//   },
//   logoutButtonText: {
//     color: '#fff',
//     fontSize: 18,
//     fontWeight: '600',
//     textAlign: 'center',
//   },
//   loadingContainer: {
//     alignItems: 'center',
//     marginVertical: 16,
//   },
//   loadingText: {
//     marginTop: 12,
//     color: '#666',
//     fontSize: 14,
//   },
// });

// export default LogoutScreen;