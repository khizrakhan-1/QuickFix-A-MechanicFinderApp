// ViewBookings.jsx - UPDATED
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
import Ionicons from 'react-native-vector-icons/Ionicons';
import { mechanicAPI } from '../../services/ApiService';

const MechanicBookingSchedule = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState('upcoming'); // upcoming, in_progress, completed, cancelled

  // Fetch bookings from backend
  const fetchBookings = async () => {
    try {
      setLoading(true);
      
      let statusFilter = 'all';
      if (selectedStatus === 'upcoming') {
        statusFilter = 'confirmed';
      } else if (selectedStatus === 'in_progress') {
        statusFilter = 'in_progress';
      } else if (selectedStatus === 'completed') {
        statusFilter = 'completed';
      } else if (selectedStatus === 'cancelled') {
        statusFilter = 'cancelled';
      }

      const response = await mechanicAPI.getMyBookings(statusFilter);
      
      if (response.data.success) {
        setBookings(response.data.data || []);
      } else {
        Alert.alert("Error", response.data.message || "Failed to fetch bookings");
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
  }, [selectedStatus]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const updateBookingStatus = async (bookingId, newStatus) => {
    try {
      setLoading(true);
      
      const response = await mechanicAPI.updateBookingStatus(bookingId, newStatus);
      
      if (response.data.success) {
        Alert.alert("Success", `Booking marked as ${newStatus}`);
        fetchBookings(); // Refresh the list
      } else {
        Alert.alert("Error", response.data.message || "Failed to update booking");
      }
    } catch (error) {
      Alert.alert("Error", "Could not update booking");
    } finally {
      setLoading(false);
    }
  };

  // Filter bookings based on selected status
  const filteredBookings = bookings.filter(booking => {
    if (selectedStatus === 'upcoming') return booking.status === 'confirmed';
    if (selectedStatus === 'in_progress') return booking.status === 'in_progress';
    if (selectedStatus === 'completed') return booking.status === 'completed';
    if (selectedStatus === 'cancelled') return booking.status === 'cancelled';
    return true;
  });

  const renderBookingItem = ({ item }) => (
    <View style={[styles.bookingCard, styles[`${item.status}Card`]]}>
      <View style={styles.bookingHeader}>
        <View style={styles.serviceInfo}>
          <Text style={styles.serviceName}>{item.serviceId?.name || 'General Service'}</Text>
          <View style={[styles.statusBadge, styles[`${item.status}Badge`]]}>
            <Text style={[styles.statusText, styles[`${item.status}Text`]]}>
              {item.status.replace('_', ' ')}
            </Text>
          </View>
        </View>
        <Text style={styles.price}>${item.serviceId?.price || item.estimatedCost || 'N/A'}</Text>
      </View>

      <View style={styles.bookingDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="person-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>{item.customerId?.fullName || 'Customer'}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="car-sport-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>
            {item.vehicleId ? 
              `${item.vehicleId.make} ${item.vehicleId.model} ${item.vehicleId.year}` : 
              item.vehicleType || 'Vehicle not specified'
            }
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>
            {item.date ? new Date(item.date).toLocaleDateString() : 'Date not specified'} at {item.time || 'Time not specified'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="location-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>{item.location || 'Location not specified'}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="document-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>{item.issueDetail || 'No details provided'}</Text>
        </View>
      </View>

      {item.status === 'confirmed' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.startButton]}
            onPress={() => updateBookingStatus(item._id, "in_progress")}
          >
            <Ionicons name="play-circle" size={16} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Start Service</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton]}
            onPress={() => updateBookingStatus(item._id, "cancelled")}
          >
            <Ionicons name="close-circle" size={16} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {item.status === 'in_progress' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.completeButton]}
            onPress={() => updateBookingStatus(item._id, "completed")}
          >
            <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Complete</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Status Filter Tabs */}
      <View style={styles.filterContainer}>
        {['upcoming', 'in_progress', 'completed', 'cancelled'].map(status => (
          <TouchableOpacity
            key={status}
            style={[styles.filterTab, selectedStatus === status && styles.filterTabActive]}
            onPress={() => setSelectedStatus(status)}
          >
            <Text style={[styles.filterText, selectedStatus === status && styles.filterTextActive]}>
              {status.replace('_', ' ').toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Bookings List */}
      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#003366" />
          <Text style={styles.loadingText}>Loading bookings...</Text>
        </View>
      ) : filteredBookings.length > 0 ? (
        <FlatList
          data={filteredBookings}
          renderItem={renderBookingItem}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="calendar-outline" size={60} color="#D1D5DB" />
          <Text style={styles.emptyText}>No {selectedStatus} bookings</Text>
          <Text style={styles.emptySubtext}>
            You don't have any {selectedStatus.replace('_', ' ')} appointments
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
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 10,
    overflow: 'hidden',
  },
  filterTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  filterTabActive: {
    backgroundColor: '#002244',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterTextActive: {
    color: '#FFFFFF',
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
    elevation: 3,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  price: {
    fontSize: 18,
    fontWeight: '700',
    color: '#002244',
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
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  confirmedBadge: {
    backgroundColor: '#D1FAE5',
  },
  confirmedText: {
    color: '#065F46',
  },
  in_progressBadge: {
    backgroundColor: '#DBEAFE',
  },
  in_progressText: {
    color: '#1E40AF',
  },
  completedBadge: {
    backgroundColor: '#D1FAE5',
  },
  completedText: {
    color: '#065F46',
  },
  cancelledBadge: {
    backgroundColor: '#FEE2E2',
  },
  cancelledText: {
    color: '#B91C1C',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  startButton: {
    backgroundColor: '#3B82F6',
  },
  completeButton: {
    backgroundColor: '#10B981',
  },
  cancelButton: {
    backgroundColor: '#EF4444',
  },
});

export default MechanicBookingSchedule;