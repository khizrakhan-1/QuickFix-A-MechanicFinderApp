import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  StyleSheet, 
  TouchableOpacity,
  ActivityIndicator,
  Alert
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { serviceRequestAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const RequestHistoryScreen = () => {
  const [activeTab, setActiveTab] = useState('completed');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchServiceRequests();
  }, [activeTab]);

  const fetchServiceRequests = async () => {
    try {
      setLoading(true);
      const response = await serviceRequestAPI.getAll(activeTab);
      setRequests(response.data.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load service requests');
      console.error('Error fetching service requests:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter requests based on active tab
  const filteredRequests = requests.filter(request => {
    if (activeTab === 'completed') return request.status === 'completed';
    if (activeTab === 'scheduled') return request.status === 'scheduled';
    return request.status === 'rejected' || request.status === 'cancelled';
  });

  // Render request card
  const renderRequestCard = (request) => (
    <View key={request._id} style={styles.serviceCard}>
      <View style={styles.serviceHeader}>
        <Text style={styles.serviceType}>{request.serviceId.name}</Text>
        <View style={[
          styles.statusBadge,
          request.status === 'completed' && styles.completedBadge,
          request.status === 'scheduled' && styles.scheduledBadge,
          (request.status === 'rejected' || request.status === 'cancelled') && styles.rejectedBadge,
        ]}>
          <Text style={styles.statusText}>
            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
          </Text>
        </View>
      </View>
      
      <View style={styles.serviceDetailRow}>
        <Icon name="directions-car" size={18} color="#666" />
        <Text style={styles.detailText}>
          Vehicle: {request.vehicleId?.name || `${request.vehicleId?.make} ${request.vehicleId?.model}`}
        </Text>
      </View>
      
      {request.mechanicId && (
        <View style={styles.serviceDetailRow}>
          <Icon name="person" size={18} color="#666" />
          <Text style={styles.detailText}>Mechanic: {request.mechanicId.fullName}</Text>
        </View>
      )}
      
      <View style={styles.serviceDetailRow}>
        <Icon name="event" size={18} color="#666" />
        <Text style={styles.detailText}>
          Date: {new Date(request.createdAt).toLocaleDateString()} at {new Date(request.createdAt).toLocaleTimeString()}
        </Text>
      </View>
      
      <View style={styles.serviceDetailRow}>
        <Icon name="location-on" size={18} color="#666" />
        <Text style={styles.detailText}>Location: {request.location}</Text>
      </View>
      
      <View style={styles.priceContainer}>
        <Text style={styles.priceText}>PKR {request.price}</Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#003366" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'completed' && styles.activeTab]}
          onPress={() => setActiveTab('completed')}
        >
          <Text style={[styles.tabText, activeTab === 'completed' && styles.activeTabText]}>
            Completed
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'scheduled' && styles.activeTab]}
          onPress={() => setActiveTab('scheduled')}
        >
          <Text style={[styles.tabText, activeTab === 'scheduled' && styles.activeTabText]}>
            Scheduled
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tabButton, (activeTab === 'rejected' || activeTab === 'cancelled') && styles.activeTab]}
          onPress={() => setActiveTab('rejected')}
        >
          <Text style={[styles.tabText, (activeTab === 'rejected' || activeTab === 'cancelled') && styles.activeTabText]}>
            Rejected/Cancelled
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Request List */}
      <ScrollView style={styles.scrollContainer}>
        {filteredRequests.length > 0 ? (
          filteredRequests.map(request => renderRequestCard(request))
        ) : (
          <View style={styles.emptyContainer}>
            <Icon name="history" size={48} color="#999" />
            <Text style={styles.emptyText}>No {activeTab} requests found</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 3,
    borderBottomColor: '#003366',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#003366',
    fontWeight: '600',
  },
  scrollContainer: {
    flex: 1,
    padding: 16,
  },
  serviceCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  serviceType: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  completedBadge: {
    backgroundColor: '#e6f7ee',
  },
  scheduledBadge: {
    backgroundColor: '#fff8e6',
  },
  rejectedBadge: {
    backgroundColor: '#ffebee',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  serviceDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  priceContainer: {
    marginTop: 12,
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#003366',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
});

export default RequestHistoryScreen;