// // MapScreen.js
// import React, { useState, useEffect } from 'react';
// import { View, StyleSheet, ActivityIndicator } from 'react-native';
// import MapView, { Marker } from 'react-native-maps';
// import Geolocation from '@react-native-community/geolocation';
// import Ionicons from 'react-native-vector-icons/Ionicons';


// const MapScreen = ({ route }) => {
//   const [region, setRegion] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const { showCurrentLocation } = route.params;

//   useEffect(() => {
//     if (showCurrentLocation) {
//       Geolocation.getCurrentPosition(
//         position => {
//           const { latitude, longitude } = position.coords;
//           setRegion({
//             latitude,
//             longitude,
//             latitudeDelta: 0.0922,
//             longitudeDelta: 0.0421,
//           });
//           setLoading(false);
//         },
//         error => {
//           console.error(error);
//           setLoading(false);
//         },
//         { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
//       );
//     } else {
//       setLoading(false);
//     }
//   }, [showCurrentLocation]);

//   if (loading) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color="#002244" />
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>
//       <MapView
//         style={styles.map}
//         region={region}
//         showsUserLocation={showCurrentLocation}
//         followsUserLocation={showCurrentLocation}
//       >
//         {region && showCurrentLocation && (
//           <Marker coordinate={region}>
//             <View style={styles.marker}>
//               <Ionicons name="location" size={24} color="#002244" />
//             </View>
//           </Marker>
//         )}
//       </MapView>
//     </View>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
//   map: {
//     ...StyleSheet.absoluteFillObject,
//   },
//   loadingContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#F1F5F9',
//   },
//   marker: {
//     backgroundColor: 'white',
//     padding: 5,
//     borderRadius: 20,
//   },
// });

// export default MapScreen;


import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    PermissionsAndroid,
    Platform,
    Alert,
    ActivityIndicator,
    TouchableOpacity,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';
import Icon from 'react-native-vector-icons/Ionicons';

const MapScreen = ({ navigation }) => {
    const [location, setLocation] = useState(null);
    const [loading, setLoading] = useState(true); // for UI feedback

    useEffect(() => {
        const requestLocationPermission = async () => {
            try {
                if (Platform.OS === 'android') {
                    const granted = await PermissionsAndroid.request(
                        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
                    );
                    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
                        Alert.alert('Permission Denied', 'Location permission is required to use this feature.');
                        setLoading(false);
                        return;
                    }
                }
                Geolocation.getCurrentPosition(
                    position => {
                        setLocation({
                            latitude: position.coords.latitude,
                            longitude: position.coords.longitude,
                            latitudeDelta: 0.01,
                            longitudeDelta: 0.01,
                        });
                        setLoading(false);
                    },
                    error => {
                        Alert.alert('Error', 'Could not get location');
                        console.log(error);
                        setLoading(false);
                    },
                    { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
                );
            } catch (err) {
                console.warn(err);
                setLoading(false);
            }
        };

        requestLocationPermission();
    }, []);

    return (
        <View style={styles.container}>
            {loading ? (
                <View style={styles.loading}>
                    <ActivityIndicator size="large" color="#003366" />
                    <Text style={styles.loadingText}>Loading map...</Text>
                </View>
            ) : location ? (
                <MapView style={styles.map} region={location} showsUserLocation={true}>
                    <Marker coordinate={location} title="You are here" />
                </MapView>
            ) : (
                <View style={styles.loading}>
                    <Text style={styles.loadingText}>Unable to load location.</Text>
                </View>
            )}
        </View>
    );
};

export default MapScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        flex: 1,
    },
    loading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#333',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        // gap: 10,
        marginTop: 10,
        paddingLeft: 5,
        paddingBottom: 8
    },
});



