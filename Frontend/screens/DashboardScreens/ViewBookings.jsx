import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const MechanicBookingSchedule = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookings, setBookings] = useState([]);

  // Fetch bookings from backend
  const fetchBookings = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token"); // mechanic's JWT from login
      const response = await fetch("http://192.168.100.15:5000/api/bookings/my", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.ok) {
        setBookings(data);
      } else {
        Alert.alert("Error", data.message || "Failed to fetch bookings");
      }
    } catch (error) {
      Alert.alert("Error", "Could not load bookings");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const updateBookingStatus = async (bookingId, newStatus) => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");

      const response = await fetch(`http://192.168.100.15:5000/api/bookings/${bookingId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (response.ok) {
        setBookings(prev =>
          prev.map(b => (b._id === bookingId ? { ...b, status: newStatus } : b))
        );
        Alert.alert("Success", `Booking marked as ${newStatus}`);
      } else {
        Alert.alert("Error", data.message || "Failed to update booking");
      }
    } catch (error) {
      Alert.alert("Error", "Could not update booking");
    } finally {
      setLoading(false);
    }
  };

  // Filter confirmed/upcoming bookings
  const upcomingBookings = bookings.filter(b => b.status === "confirmed");

  const renderBookingItem = ({ item }) => (
    <View style={[styles.bookingCard, styles.confirmedCard]}>
      <View style={styles.bookingHeader}>
        <View style={styles.serviceInfo}>
          <Text style={styles.serviceName}>{item.serviceId?.serviceName}</Text>
          <View style={[styles.statusBadge, styles.confirmedBadge]}>
            <Text style={[styles.statusText, styles.confirmedText]}>Upcoming</Text>
          </View>
        </View>
        <Text style={styles.price}>${item.serviceId?.price}</Text>
      </View>

      <View style={styles.bookingDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="person-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>{item.customerId?.name}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="car-sport-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>
            {item.vehicleId?.make} {item.vehicleId?.model} {item.vehicleId?.year}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>
            {new Date(item.date).toLocaleDateString()} at {item.time}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="location-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>{item.address}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="call-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>{item.customerId?.phone}</Text>
        </View>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.completeButton]}
          onPress={() => updateBookingStatus(item._id, "completed")}
        >
          <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Mark Complete</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.cancelButton]}
          onPress={() => updateBookingStatus(item._id, "cancelled")}
        >
          <Ionicons name="close-circle" size={16} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      {/* <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>My Schedule</Text>
        <View style={styles.headerRight} />
      </View> */}

      {/* Bookings List */}
      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#003366" />
          <Text style={styles.loadingText}>Loading bookings...</Text>
        </View>
      ) : upcomingBookings.length > 0 ? (
        <FlatList
          data={upcomingBookings}
          renderItem={renderBookingItem}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="calendar-outline" size={60} color="#D1D5DB" />
          <Text style={styles.emptyText}>No upcoming bookings</Text>
          <Text style={styles.emptySubtext}>
            You don't have any upcoming appointments
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
   container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: '#002244',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerRight: {
    width: 32,
  },
 
  navButton: {
    padding: 8,
  },
  
  todayText: {
    fontSize: 12,
    color: '#64748B',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
  listContainer: {
    padding: 16,
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  confirmedCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#0EA5E9',
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  confirmedBadge: {
    backgroundColor: '#E0F2FE',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  confirmedText: {
    color: '#0EA5E9',
  },
  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#003366',
  },
  bookingDetails: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#374151',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  completeButton: {
    backgroundColor: '#10B981',
  },
  cancelButton: {
    backgroundColor: '#EF4444',
  },
  actionButtonText: {
    marginLeft: 8,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
export default MechanicBookingSchedule;


// with dummy booking data.......
// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   ActivityIndicator,
//   FlatList,
//   RefreshControl
// } from 'react-native';
// import Ionicons from 'react-native-vector-icons/Ionicons';
// import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// const MechanicBookingSchedule = ({ navigation }) => {
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [bookings, setBookings] = useState([]);

//   // Sample booking data - only upcoming bookings
//   const sampleBookings = [
//     {
//       id: '1',
//       customerName: 'John Smith',
//       vehicle: 'Toyota Camry 2018',
//       service: 'Oil Change',
//       date: '2023-10-15',
//       time: '10:00 AM',
//       status: 'confirmed',
//       duration: '1 hour',
//       price: '$50',
//       address: '123 Main St, Cityville',
//       phone: '+1 (555) 123-4567'
//     },
//     {
//       id: '2',
//       customerName: 'Sarah Johnson',
//       vehicle: 'Honda Civic 2020',
//       service: 'Brake Service',
//       date: '2023-10-15',
//       time: '2:30 PM',
//       status: 'confirmed',
//       duration: '2 hours',
//       price: '$120',
//       address: '456 Oak Ave, Townsville',
//       phone: '+1 (555) 987-6543'
//     },
//     {
//       id: '3',
//       customerName: 'Mike Thompson',
//       vehicle: 'Ford F-150 2019',
//       service: 'Tire Rotation',
//       date: '2023-10-16',
//       time: '9:00 AM',
//       status: 'confirmed',
//       duration: '45 mins',
//       price: '$35',
//       address: '789 Pine Rd, Villagetown',
//       phone: '+1 (555) 456-7890'
//     },
//   ];

//   // Fetch bookings from API
//   const fetchBookings = async () => {
//     try {
//       setLoading(true);
      
//       // Simulate API call with timeout
//       await new Promise(resolve => setTimeout(resolve, 1000));
      
//       // For demo purposes, using sample data with only upcoming bookings
//       setBookings(sampleBookings);
//     } catch (error) {
//       Alert.alert("Error", "Failed to fetch bookings. Please try again.");
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   useEffect(() => {
//     fetchBookings();
//   }, []);

//   const onRefresh = () => {
//     setRefreshing(true);
//     fetchBookings();
//   };

//   const updateBookingStatus = async (bookingId, newStatus) => {
//     try {
//       setLoading(true);
      
//       // Simulate API call with timeout
//       await new Promise(resolve => setTimeout(resolve, 800));
      
//       // Update local state for demo
//       const updatedBookings = bookings.map(booking => 
//         booking.id === bookingId ? { ...booking, status: newStatus } : booking
//       );
      
//       setBookings(updatedBookings);
//       Alert.alert("Success", `Booking status updated to ${newStatus}`);
//     } catch (error) {
//       Alert.alert("Error", "Failed to update booking status. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Filter to show only upcoming (confirmed) bookings
//   const upcomingBookings = bookings.filter(booking => booking.status === 'confirmed');

//   const renderBookingItem = ({ item }) => (
//     <View style={[styles.bookingCard, styles.confirmedCard]}>
//       <View style={styles.bookingHeader}>
//         <View style={styles.serviceInfo}>
//           <Text style={styles.serviceName}>{item.service}</Text>
//           <View style={[styles.statusBadge, styles.confirmedBadge]}>
//             <Text style={[styles.statusText, styles.confirmedText]}>Upcoming</Text>
//           </View>
//         </View>
//         <Text style={styles.price}>{item.price}</Text>
//       </View>
      
//       <View style={styles.bookingDetails}>
//         <View style={styles.detailRow}>
//           <Ionicons name="person-outline" size={16} color="#64748B" />
//           <Text style={styles.detailText}>{item.customerName}</Text>
//         </View>
        
//         <View style={styles.detailRow}>
//           <Ionicons name="car-sport-outline" size={16} color="#64748B" />
//           <Text style={styles.detailText}>{item.vehicle}</Text>
//         </View>
        
//         <View style={styles.detailRow}>
//           <Ionicons name="calendar-outline" size={16} color="#64748B" />
//           <Text style={styles.detailText}>{item.date} at {item.time}</Text>
//         </View>
        
//         <View style={styles.detailRow}>
//           <Ionicons name="time-outline" size={16} color="#64748B" />
//           <Text style={styles.detailText}>{item.duration}</Text>
//         </View>
        
//         <View style={styles.detailRow}>
//           <Ionicons name="location-outline" size={16} color="#64748B" />
//           <Text style={styles.detailText}>{item.address}</Text>
//         </View>
        
//         <View style={styles.detailRow}>
//           <Ionicons name="call-outline" size={16} color="#64748B" />
//           <Text style={styles.detailText}>{item.phone}</Text>
//         </View>
//       </View>
      
//       <View style={styles.actionButtons}>
//         <TouchableOpacity 
//           style={[styles.actionButton, styles.completeButton]}
//           onPress={() => updateBookingStatus(item.id, 'completed')}
//         >
//           <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
//           <Text style={styles.actionButtonText}>Mark Complete</Text>
//         </TouchableOpacity>
        
//         <TouchableOpacity 
//           style={[styles.actionButton, styles.cancelButton]}
//           onPress={() => updateBookingStatus(item.id, 'cancelled')}
//         >
//           <Ionicons name="close-circle" size={16} color="#FFFFFF" />
//           <Text style={styles.actionButtonText}>Cancel</Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );

//   return (
//     <View style={styles.container}>
//       {/* Header */}
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
//           <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
//         </TouchableOpacity>
//         <Text style={styles.title}>My Schedule</Text>
//         <View style={styles.headerRight} />
//       </View>

//       {/* Bookings List */}
//       {loading && !refreshing ? (
//         <View style={styles.centerContainer}>
//           <ActivityIndicator size="large" color="#002244" />
//           <Text style={styles.loadingText}>Loading bookings...</Text>
//         </View>
//       ) : upcomingBookings.length > 0 ? (
//         <FlatList
//           data={upcomingBookings}
//           renderItem={renderBookingItem}
//           keyExtractor={item => item.id}
//           contentContainerStyle={styles.listContainer}
//           refreshControl={
//             <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//           }
//         />
//       ) : (
//         <View style={styles.centerContainer}>
//           <Ionicons name="calendar-outline" size={60} color="#D1D5DB" />
//           <Text style={styles.emptyText}>No upcoming bookings</Text>
//           <Text style={styles.emptySubtext}>
//             You don't have any upcoming appointments
//           </Text>
//         </View>
//       )}
//     </View>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F1F5F9',
//   },
//   header: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     padding: 10,
//     backgroundColor: '#002244',
//     borderBottomWidth: 1,
//     borderBottomColor: '#E2E8F0',
//   },
//   backButton: {
//     padding: 4,
//   },
//   title: {
//     fontSize: 20,
//     fontWeight: 'bold',
//     color: '#FFFFFF',
//   },
//   headerRight: {
//     width: 32,
//   },
 
//   navButton: {
//     padding: 8,
//   },
  
//   todayText: {
//     fontSize: 12,
//     color: '#64748B',
//   },
//   centerContainer: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 20,
//   },
//   loadingText: {
//     marginTop: 12,
//     fontSize: 16,
//     color: '#64748B',
//   },
//   emptyText: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: '#6B7280',
//     marginTop: 16,
//   },
//   emptySubtext: {
//     fontSize: 14,
//     color: '#9CA3AF',
//     textAlign: 'center',
//     marginTop: 8,
//   },
//   listContainer: {
//     padding: 16,
//   },
//   bookingCard: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 12,
//     padding: 16,
//     marginBottom: 16,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   confirmedCard: {
//     borderLeftWidth: 4,
//     borderLeftColor: '#0EA5E9',
//   },
//   bookingHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-start',
//     marginBottom: 12,
//   },
//   serviceInfo: {
//     flex: 1,
//   },
//   serviceName: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     color: '#002244',
//     marginBottom: 8,
//   },
//   statusBadge: {
//     alignSelf: 'flex-start',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   confirmedBadge: {
//     backgroundColor: '#E0F2FE',
//   },
//   statusText: {
//     fontSize: 12,
//     fontWeight: '600',
//     textTransform: 'capitalize',
//   },
//   confirmedText: {
//     color: '#0EA5E9',
//   },
//   price: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     color: '#002244',
//   },
//   bookingDetails: {
//     marginBottom: 16,
//   },
//   detailRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 8,
//   },
//   detailText: {
//     marginLeft: 8,
//     fontSize: 14,
//     color: '#374151',
//   },
//   actionButtons: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//   },
//   actionButton: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 12,
//     borderRadius: 8,
//     marginHorizontal: 4,
//   },
//   completeButton: {
//     backgroundColor: '#10B981',
//   },
//   cancelButton: {
//     backgroundColor: '#EF4444',
//   },
//   actionButtonText: {
//     marginLeft: 8,
//     color: '#FFFFFF',
//     fontWeight: '600',
//   },
// });

// export default MechanicBookingSchedule;