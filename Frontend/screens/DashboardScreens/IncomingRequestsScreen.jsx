import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Alert,
  ScrollView,
  TextInput,
  Image
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { mechanicAPI } from '../../services/ApiService';

const IncomingRequestsScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState('requests');
  const [searchQuery, setSearchQuery] = useState('');
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      console.log('Loading incoming requests...');
      const response = await mechanicAPI.getIncomingRequests();
      
      if (response.data.success) {
        const allItems = response.data.data || [];
        console.log('Loaded items:', allItems.length);
        
        // Separate requests and bookings
        const requestsData = allItems.filter(item => item.type === 'request');
        const bookingsData = allItems.filter(item => item.type === 'booking');
        
        console.log('Requests:', requestsData.length, 'Bookings:', bookingsData.length);
        
        setRequests(requestsData);
        setBookings(bookingsData);
      } else {
        console.error('Failed to load requests:', response.data.message);
        Alert.alert("Error", response.data.message || "Failed to fetch requests");
      }
    } catch (error) {
      console.error('Load requests error:', error);
      Alert.alert("Error", error.response?.data?.message || "Failed to fetch requests");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadRequests();
  };

  const filterItems = (items) => {
    if (!searchQuery) return items;
    
    return items.filter(item => 
      item.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.service?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.vehicle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.status?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const handleAccept = async (requestId, type) => {
  try {
    console.log('Attempting to accept:', { requestId, type });
    
    // Show loading indicator
    Alert.alert(
      "Processing", 
      `Accepting ${type}...`,
      [],
      { cancelable: false }
    );
    
    const response = await mechanicAPI.acceptRequest(requestId, type);
    
    // Dismiss loading alert
    Alert.alert("", "");
    
    if (response.data.success) {
      Alert.alert(
        "Success", 
        `${type === 'booking' ? 'Booking' : 'Request'} accepted successfully!`,
        [{ text: "OK", onPress: () => loadRequests() }]
      );
    } else {
      console.error('Accept failed:', response.data.message);
      Alert.alert("Error", response.data.message || "Failed to accept request");
    }
  } catch (error) {
    console.error('Accept error:', error);
    
    // Dismiss any loading alerts
    Alert.alert("", "");
    
    // Handle specific error cases
    if (error.response?.status === 404) {
      Alert.alert(
        "Not Available", 
        "This request is no longer available. It may have been accepted by another mechanic or cancelled by the customer.",
        [{ text: "OK", onPress: () => loadRequests() }]
      );
    } else if (error.response?.status === 400) {
      Alert.alert("Error", error.response.data.message || "Invalid request");
    } else if (error.response?.status === 403) {
      Alert.alert("Access Denied", "You don't have permission to accept requests");
    } else if (error.message === 'Network Error') {
      Alert.alert("Network Error", "Please check your internet connection and try again");
    } else {
      Alert.alert("Error", error.response?.data?.message || "Failed to accept request");
    }
  }
};

  const handleReject = async (requestId, type) => {
    Alert.prompt(
      "Reject Reason",
      "Please provide a reason for rejecting this request:",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Reject",
          onPress: async (reason) => {
            if (!reason || reason.trim() === '') {
              Alert.alert("Error", "Please provide a reason for rejection");
              return;
            }

            try {
              console.log('Attempting to reject:', { requestId, type, reason });
              
              const response = await mechanicAPI.rejectRequest(requestId, type, reason);
              
              if (response.data.success) {
                Alert.alert(
                  "Success", 
                  `${type === 'booking' ? 'Booking' : 'Request'} rejected successfully!`,
                  [{ text: "OK", onPress: () => loadRequests() }]
                );
              } else {
                console.error('Reject failed:', response.data.message);
                Alert.alert("Error", response.data.message || "Failed to reject request");
              }
            } catch (error) {
              console.error('Reject error:', error);
              
              if (error.response?.status === 404) {
                Alert.alert(
                  "Not Available", 
                  "This request is no longer available. It may have been accepted by another mechanic or cancelled by the customer.",
                  [{ text: "OK", onPress: () => loadRequests() }]
                );
              } else if (error.message === 'Network Error') {
                Alert.alert("Network Error", "Please check your internet connection and try again");
              } else {
                Alert.alert("Error", error.response?.data?.message || "Failed to reject request");
              }
            }
          }
        }
      ],
      "plain-text"
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'accepted': return '#0a8059ff';
      case 'completed': return '#0a8059ff';
      case 'confirmed': return '#0a8059ff';
      case 'rejected': return '#EF4444';
      case 'cancelled': return '#EF4444';
      case 'pending': return '#F59E0B';
      case 'in_progress': return '#3B82F6';
      default: return '#6B7280';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'accepted': return 'checkmark-circle';
      case 'completed': return 'checkmark-done-circle';
      case 'confirmed': return 'checkmark-circle';
      case 'rejected': return 'close-circle';
      case 'cancelled': return 'close-circle';
      case 'pending': return 'time';
      case 'in_progress': return 'build';
      default: return 'help-circle';
    }
  };

  const handleCardPress = (item, type) => {
    console.log('Card pressed:', { item: item._id, type, status: item.status });
    
    if (item.status === 'accepted' || item.status === 'confirmed') {
      if (type === 'booking') {
        navigation.navigate('MechanicBookingSchedule', { booking: item });
      } else {
        navigation.navigate('AcceptedRequest', { request: item });
      }
    }
  };

  const RequestCard = ({ item, type }) => {
    // Add debug info for each card
    console.log('Rendering card:', { id: item._id, type, status: item.status });
    
    return (
      <TouchableOpacity 
        onPress={() => handleCardPress(item, type)}
        style={styles.requestCard}
        activeOpacity={(item.status === 'accepted' || item.status === 'confirmed') ? 0.7 : 1}
      >
        <View style={styles.requestHeader}>
          <View style={styles.customerInfo}>
            {item.customerImage ? (
              <Image source={{ uri: item.customerImage }} style={styles.customerImage} />
            ) : (
              <View style={[styles.customerImage, styles.customerImagePlaceholder]}>
                <Ionicons name="person" size={20} color="#64748B" />
              </View>
            )}
            <View>
              <Text style={styles.customerName}>{item.customerName || 'Customer'}</Text>
              <Text style={styles.vehicle}>{item.vehicle || 'Vehicle not specified'}</Text>
              <Text style={styles.requestType}>{type.toUpperCase()}</Text>
              <Text style={styles.requestId}>ID: {item._id.slice(-8)}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Ionicons name={getStatusIcon(item.status)} size={14} color="#FFFFFF" />
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
        </View>

        <View style={styles.serviceDetails}>
          <Text style={styles.service}>{item.service || 'Service not specified'}</Text>
          {item.serviceDetails && (
            <Text style={styles.serviceDescription}>{item.serviceDetails}</Text>
          )}
          {item.issueDescription && (
            <Text style={styles.issueText}>{item.issueDescription}</Text>
          )}
        </View>

        <View style={styles.metaContainer}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar" size={16} color="#64748B" />
            <Text style={styles.metaText}>
              {item.date ? `${item.date}${item.time ? ` at ${item.time}` : ''}` : 'Date not specified'}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="location" size={16} color="#64748B" />
            <Text style={styles.metaText}>{item.location || 'Location not specified'}</Text>
          </View>
          {item.estimatedCost && (
            <View style={styles.metaItem}>
              <Ionicons name="pricetag" size={16} color="#64748B" />
              <Text style={styles.metaText}>Estimated: ${item.estimatedCost}</Text>
            </View>
          )}
        </View>

        <View style={styles.actionButtons}>
          {item.status === "pending" && (
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.acceptButton]}
                onPress={() => handleAccept(item._id, type)}
              >
                <Ionicons name="checkmark-circle" size={16} color="#fff" />
                <Text style={styles.actionButtonText}>Accept</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.rejectButton]}
                onPress={() => handleReject(item._id, type)}
              >
                <Ionicons name="close-circle" size={16} color="#fff" />
                <Text style={styles.actionButtonText}>Reject</Text>
              </TouchableOpacity>
            </>
          )}
          {item.status !== "pending" && (
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <Ionicons name={getStatusIcon(item.status)} size={14} color="#FFFFFF" />
              <Text style={styles.statusText}>{item.status}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const currentData = selectedTab === 'requests' ? requests : bookings;
  const filteredData = filterItems(currentData);

  return (
    <SafeAreaView style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#64748B" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search requests, customers, status..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#94A3B8"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color="#64748B" />
          </TouchableOpacity>
        )}
      </View>

      {/* Tab Selection */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, selectedTab === 'requests' && styles.tabActive]}
          onPress={() => setSelectedTab('requests')}
        >
          <Text style={[styles.tabText, selectedTab === 'requests' && styles.tabTextActive]}>
            Requests ({requests.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, selectedTab === 'bookings' && styles.tabActive]}
          onPress={() => setSelectedTab('bookings')}
        >
          <Text style={[styles.tabText, selectedTab === 'bookings' && styles.tabTextActive]}>
            Bookings ({bookings.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#003366" />
          <Text style={styles.loadingText}>Loading {selectedTab}...</Text>
        </View>
      ) : filteredData.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#002244']}
            />
          }
        >
          {filteredData.map((item) => (
            <RequestCard key={item._id} item={item} type={selectedTab.slice(0, -1)} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.centerContainer}>
          <Ionicons name="calendar-outline" size={60} color="#D1D5DB" />
          <Text style={styles.emptyText}>
            {searchQuery ? 'No matching items found' : `No incoming ${selectedTab}`}
          </Text>
          <Text style={styles.emptySubtext}>
            {selectedTab === 'requests' 
              ? "You don't have any pending service requests"
              : "You don't have any pending bookings"
            }
          </Text>
          <TouchableOpacity style={styles.refreshButton} onPress={loadRequests}>
            <Text style={styles.refreshButtonText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#F1F5F9" 
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#003366",
  },
  backButton: { 
    padding: 4 
  },
  title: { 
    fontSize: 20, 
    fontWeight: "bold", 
    color: "#FFFFFF" 
  },
  headerRight: { 
    width: 32 
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 5
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    color: '#1E293B',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  tabActive: {
    backgroundColor: '#002244',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  centerContainer: { 
    flex: 1, 
    alignItems: "center", 
    justifyContent: "center", 
    padding: 20 
  },
  loadingText: { 
    marginTop: 12, 
    fontSize: 16, 
    color: "#64748B" 
  },
  emptyText: { 
    fontSize: 18, 
    fontWeight: "600", 
    color: "#6B7280", 
    marginTop: 16 
  },
  emptySubtext: { 
    fontSize: 14, 
    color: "#9CA3AF", 
    marginTop: 8, 
    textAlign: "center" 
  },
  refreshButton: {
    backgroundColor: '#003366',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 16,
  },
  refreshButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  listContainer: { 
    padding: 16 
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  customerImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  customerImagePlaceholder: {
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  vehicle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  requestType: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
    fontWeight: 'bold',
  },
  requestId: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
    textTransform: 'capitalize',
  },
  serviceDetails: {
    marginBottom: 12,
  },
  service: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  issueText: {
    fontSize: 14,
    color: '#475569',
    fontStyle: 'italic',
    marginTop: 4,
  },
  metaContainer: {
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 4,
  },
  actionButtons: { 
    flexDirection: "row", 
    justifyContent: "space-between" 
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    padding: 10,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  acceptButton: { 
    backgroundColor: "#0a8059ff" 
  },
  rejectButton: { 
    backgroundColor: "#ab1d1dff" 
  },
  actionButtonText: { 
    marginLeft: 6, 
    color: "#FFFFFF", 
    fontWeight: "600" 
  },
});

export default IncomingRequestsScreen;