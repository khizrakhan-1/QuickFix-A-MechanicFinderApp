import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Image,
  StatusBar,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { authAPI } from '../../../services/ApiService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const RegisteredCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasMoreData, setHasMoreData] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('');
  const navigation = useNavigation();

  // Fetch customers from backend
  const fetchCustomers = async (page = 1, isRefresh = false, status = '', search = '') => {
  try {
    if (page === 1) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    const response = await authAPI.getAdminCustomers(status, page, 10, search);

    if (response.data.success) {
      // FIX: Match backend response structure
const { customers, pagination } = response.data.data;
      
      if (page === 1) {
        setCustomers(customers);
        setFilteredCustomers(customers);
      } else {
        setCustomers(prev => [...prev, ...customers]);
        setFilteredCustomers(prev => [...prev, ...customers]);
      }
      
      setCurrentPage(page);
      setTotalPages(pagination.totalPages);
      setHasMoreData(page < pagination.totalPages);
    } else {
      Alert.alert('Error', response.data.message || 'Failed to fetch customers');
    }
  } catch (error) {
    console.error('Error fetching customers:', error);
    
    // Handle 401 errors with proper session expiration
    if (error.response?.status === 401) {
      if (error.response?.data?.errorCode === 'TOKEN_EXPIRED') {
        // Try to refresh token first
        try {
          const refreshResponse = await authAPI.refreshToken();
          if (refreshResponse.success) {
            // Store the new token
            await AsyncStorage.setItem('@authToken', refreshResponse.token);
            // Retry the original request
            return fetchCustomers(page, isRefresh, status, search);
          }
        } catch (refreshError) {
          console.error('Token refresh failed:', refreshError);
        }
      }
      
      Alert.alert('Session Expired', 'Please log in again', [
        {
          text: 'OK',
          onPress: async () => {
            await AsyncStorage.multiRemove(['@authToken', '@user']);
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          }
        }
      ]);
    } else if (error.response?.status === 403) {
      Alert.alert('Access Denied', 'Admin privileges required');
      navigation.goBack();
    } else {
      Alert.alert('Error', 'Failed to fetch customers. Please try again.');
    }
  } finally {
    setLoading(false);
    setRefreshing(false);
    setLoadingMore(false);
  }
};

  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        const token = await AsyncStorage.getItem('@authToken');
        const userData = await AsyncStorage.getItem('@user');
        const user = userData ? JSON.parse(userData) : null;
        
        if (!user || user?.userType !== 'admin') {
          Alert.alert('Access Denied', 'You need admin privileges to access this page');
          navigation.goBack();
          return;
        }
        
        // If user is admin, proceed to fetch customers
        fetchCustomers(1, false, selectedStatus, searchQuery);
      } catch (error) {
        console.log('Error checking admin status:', error);
        Alert.alert('Error', 'Failed to verify admin privileges');
        navigation.goBack();
      }
    };
    
    checkAdminStatus();
  }, []);

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      if (searchQuery !== '') {
        setCurrentPage(1);
        setHasMoreData(true);
        fetchCustomers(1, false, selectedStatus, searchQuery);
      } else if (searchQuery === '') {
        setCurrentPage(1);
        setHasMoreData(true);
        fetchCustomers(1, false, selectedStatus, '');
      }
    }, 500);

    return () => clearTimeout(delayedSearch);
  }, [searchQuery, selectedStatus]);

  // Fetch customer details by ID
  const fetchCustomerById = async (customerId) => {
    try {
      const response = await authAPI.getAdminCustomerById(customerId);
      
      if (response.data.success) {
        setSelectedCustomer(response.data.data.customer);
        setModalVisible(true);
      } else {
        Alert.alert('Error', 'Failed to fetch customer details');
      }
    } catch (error) {
      console.error('Error fetching customer details:', error);
      Alert.alert('Error', 'Failed to fetch customer details');
    }
  };

  // Update customer status
  const updateCustomerStatus = async (customerId, newStatus) => {
    try {
      const response = await authAPI.updateCustomerStatus(customerId, newStatus);
      
      if (response.data.success) {
        setCustomers(prev => 
          prev.map(customer => 
            customer._id === customerId 
              ? { ...customer, accountStatus: newStatus }
              : customer
          )
        );
        setFilteredCustomers(prev => 
          prev.map(customer => 
            customer._id === customerId 
              ? { ...customer, accountStatus: newStatus }
              : customer
          )
        );
        
        if (selectedCustomer && selectedCustomer._id === customerId) {
          setSelectedCustomer(prev => ({ ...prev, accountStatus: newStatus }));
        }
        
        Alert.alert('Success', response.data.message);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to update customer status');
      }
    } catch (error) {
      console.error('Error updating customer status:', error);
      Alert.alert('Error', 'Failed to update customer status');
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setCurrentPage(1);
    setHasMoreData(true);
    fetchCustomers(1, true, selectedStatus, searchQuery);
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMoreData && currentPage < totalPages) {
      fetchCustomers(currentPage + 1, false, selectedStatus, searchQuery);
    }
  };

  const handleCustomerPress = (customer) => {
    fetchCustomerById(customer._id);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return '#4CAF50';
      case 'suspended': return '#FF9800';
      case 'banned': return '#F44336';
      case 'pending': return '#2196F3';
      default: return '#9E9E9E';
    }
  };

  const handleStatusChange = (customerId, newStatus) => {
    Alert.alert(
      'Update Status',
      `Are you sure you want to change this customer's status to ${newStatus}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Update',
          onPress: () => updateCustomerStatus(customerId, newStatus),
        },
      ]
    );
  };

  const renderCustomerItem = ({ item }) => (
    <TouchableOpacity
      style={styles.customerCard}
      onPress={() => handleCustomerPress(item)}
    >
      <Image 
        source={{ 
          uri: item.profileImage || 'https://randomuser.me/api/portraits/lego/1.jpg' 
        }} 
        style={styles.avatar} 
      />
      <View style={styles.customerInfo}>
        <Text style={styles.customerName}>{item.fullName}</Text>
        <Text style={styles.customerEmail}>{item.email}</Text>
        <Text style={styles.customerPhone}>{item.phone}</Text>
        <View style={styles.statusRow}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.accountStatus) }]}>
            <Text style={styles.statusText}>
              {(item.accountStatus || 'active').toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.statusContainer}>
        <Text style={styles.joinDate}>Joined: {formatDate(item.createdAt)}</Text>
        {item.isEmailVerified ? (
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        ) : (
          <View style={styles.unverifiedBadge}>
            <Ionicons name="alert-circle" size={16} color="#FF9800" />
            <Text style={styles.unverifiedText}>Unverified</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadMoreContainer}>
        <ActivityIndicator size="small" color="#002244" />
        <Text style={styles.loadMoreText}>Loading more customers...</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#002244" />
        <Text style={styles.loadingText}>Loading customers...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Registered Customers</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Search and Filter Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#9E9E9E" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search customers by name, email or phone"
            placeholderTextColor='#64748B'
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#9E9E9E" />
            </TouchableOpacity>
          )}
        </View>
        
        {/* Status Filter */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.filterContainer}
        >
          <TouchableOpacity
            style={[styles.filterButton, selectedStatus === '' && styles.activeFilterButton]}
            onPress={() => setSelectedStatus('')}
          >
            <Text style={[styles.filterText, selectedStatus === '' && styles.activeFilterText]}>
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, selectedStatus === 'active' && styles.activeFilterButton]}
            onPress={() => setSelectedStatus('active')}
          >
            <Text style={[styles.filterText, selectedStatus === 'active' && styles.activeFilterText]}>
              Active
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, selectedStatus === 'suspended' && styles.activeFilterButton]}
            onPress={() => setSelectedStatus('suspended')}
          >
            <Text style={[styles.filterText, selectedStatus === 'suspended' && styles.activeFilterText]}>
              Suspended
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, selectedStatus === 'banned' && styles.activeFilterButton]}
            onPress={() => setSelectedStatus('banned')}
          >
            <Text style={[styles.filterText, selectedStatus === 'banned' && styles.activeFilterText]}>
              Banned
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Customer List */}
      {filteredCustomers.length > 0 ? (
        <FlatList
          data={filteredCustomers}
          renderItem={renderCustomerItem}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.1}
          ListFooterComponent={renderFooter}
        />
      ) : (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={64} color="#E0E0E0" />
          <Text style={styles.emptyStateText}>No customers found</Text>
          <Text style={styles.emptyStateSubtext}>
            {searchQuery || selectedStatus ? 'Try adjusting your search criteria' : 'No customers registered yet'}
          </Text>
        </View>
      )}

      {/* Customer Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.detailModalContent}>
            {selectedCustomer && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Customer Details</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                    <Ionicons name="close" size={24} color="#333" />
                  </TouchableOpacity>
                </View>

                <ScrollView>
                  <View style={styles.customerDetailHeader}>
                    <Image
                      source={{ 
                        uri: selectedCustomer.profileImage || 'https://randomuser.me/api/portraits/lego/1.jpg' 
                      }}
                      style={styles.detailAvatar}
                    />
                    <View>
                      <Text style={styles.detailName}>{selectedCustomer.fullName}</Text>
                      <Text style={styles.detailEmail}>{selectedCustomer.email}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedCustomer.accountStatus) }]}>
                        <Text style={styles.statusText}>
                          {(selectedCustomer.accountStatus || 'active').toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.detailSection}>
                    <Text style={styles.detailSectionTitle}>Contact Information</Text>
                    <View style={styles.detailRow}>
                      <Ionicons name="mail" size={18} color="#666" />
                      <Text style={styles.detailText}>{selectedCustomer.email}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="call" size={18} color="#666" />
                      <Text style={styles.detailText}>{selectedCustomer.phone}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="calendar" size={18} color="#666" />
                      <Text style={styles.detailText}>
                        Joined: {formatDate(selectedCustomer.createdAt)}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="location" size={18} color="#666" />
                      <Text style={styles.detailText}>
                        Country: {selectedCustomer.countryCode || 'N/A'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailSection}>
                    <Text style={styles.detailSectionTitle}>Account Information</Text>
                    <View style={styles.detailRow}>
                      <Ionicons name="at-circle" size={18} color="#666" />
                      <Text style={styles.detailText}>
                        Username: {selectedCustomer.username}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="shield-checkmark" size={18} color="#666" />
                      <Text style={styles.detailText}>
                        Email Verified: {selectedCustomer.isEmailVerified ? 'Yes' : 'No'}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="time" size={18} color="#666" />
                      <Text style={styles.detailText}>
                        Last Updated: {formatDate(selectedCustomer.updatedAt)}
                      </Text>
                    </View>
                  </View>

                  {/* Status Update Actions */}
                  <View style={styles.detailSection}>
                    <Text style={styles.detailSectionTitle}>Actions</Text>
                    <View style={styles.actionButtons}>
                      {selectedCustomer.accountStatus !== 'active' && (
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
                          onPress={() => handleStatusChange(selectedCustomer._id, 'active')}
                        >
                          <Text style={styles.actionButtonText}>Activate</Text>
                        </TouchableOpacity>
                      )}
                      {selectedCustomer.accountStatus !== 'suspended' && (
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: '#FF9800' }]}
                          onPress={() => handleStatusChange(selectedCustomer._id, 'suspended')}
                        >
                          <Text style={styles.actionButtonText}>Suspend</Text>
                        </TouchableOpacity>
                      )}
                      {selectedCustomer.accountStatus !== 'banned' && (
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: '#F44336' }]}
                          onPress={() => handleStatusChange(selectedCustomer._id, 'banned')}
                        >
                          <Text style={styles.actionButtonText}>Ban</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#9E9E9E',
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
  searchContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    margin: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  activeFilterButton: {
    backgroundColor: '#002244',
    borderColor: '#002244',
  },
  filterText: {
    fontSize: 14,
    color: '#666',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 16,
  },
  customerCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 16,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  customerEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  customerPhone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  statusText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  joinDate: {
    fontSize: 12,
    color: '#9E9E9E',
    marginBottom: 4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  verifiedText: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 4,
  },
  unverifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unverifiedText: {
    fontSize: 12,
    color: '#FF9800',
    marginLeft: 4,
  },
  loadMoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadMoreText: {
    marginLeft: 10,
    fontSize: 14,
    color: '#9E9E9E',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#9E9E9E',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9E9E9E',
    marginTop: 8,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  detailModalContent: {
    width: '90%',
    backgroundColor: 'white',
    borderRadius: 8,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    backgroundColor: "#FFFFFF"
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  },
  customerDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  detailAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  detailName: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  detailEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    marginBottom: 8,
  },
  detailSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  detailSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#666',
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default RegisteredCustomers;