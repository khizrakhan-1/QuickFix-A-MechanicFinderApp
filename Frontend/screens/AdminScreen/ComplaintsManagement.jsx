import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  Image,
  Alert,
  StatusBar,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { authAPI } from '../../services/ApiService';

const ComplaintsManagement = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notes, setNotes] = useState('');
  const navigation = useNavigation();

  // Fetch complaints from backend
  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const response = await authAPI.getAdminReports(1, 50, statusFilter === 'all' ? '' : statusFilter);
      
      if (response.data.success) {
        // Transform API data to match our component structure
        const transformedComplaints = response.data.data.reports.map((report) => {
          // Extract customer information
          const customerName = report.userId?.fullName || 'Unknown Customer';
          const customerImage = report.userId?.profileImage || null;
          
          // Extract mechanic information - handle different possible structures
          let mechanicName = 'Unknown Mechanic';
          let mechanicImage = null;
          
          if (report.mechanicId) {
            // Check different possible locations for mechanic name
            if (report.mechanicId.businessName) {
              mechanicName = report.mechanicId.businessName;
            } else if (report.mechanicId.name) {
              mechanicName = report.mechanicId.name;
            } else if (report.mechanicId.userId?.fullName) {
              mechanicName = report.mechanicId.userId.fullName;
            } else if (report.mechanicId.fullName) {
              mechanicName = report.mechanicId.fullName;
            }
            
            // Check different possible locations for mechanic image
            if (report.mechanicId.profileImage) {
              mechanicImage = report.mechanicId.profileImage;
            } else if (report.mechanicId.userId?.profileImage) {
              mechanicImage = report.mechanicId.userId.profileImage;
            }
          }

          return {
            id: report._id,
            customerName: customerName,
            customerImage: customerImage,
            mechanicName: mechanicName,
            mechanicImage: mechanicImage,
            mechanicId: report.mechanicId?._id || null,
            date: new Date(report.createdAt).toLocaleDateString(),
            time: new Date(report.createdAt).toLocaleTimeString(),
            service: report.issueType,
            complaint: report.description,
            status: mapStatusToUI(report.status),
            rating: report.rating,
            adminNotes: report.adminNotes || [],
            reviewedBy: report.reviewedBy,
            reviewedAt: report.reviewedAt,
            images: []
          };
        });
        
        setComplaints(transformedComplaints);
      } else {
        throw new Error('Failed to fetch complaints');
      }
    } catch (error) {
      console.error('Error fetching complaints:', error);
      Alert.alert('Error', 'Failed to load complaints. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Map backend status to UI status
  const mapStatusToUI = (status) => {
    const statusMap = {
      'pending': 'pending',
      'under_review': 'in-progress',
      'resolved': 'resolved',
      'dismissed': 'rejected'
    };
    return statusMap[status] || 'pending';
  };

  // Map UI status to backend status
  const mapStatusToBackend = (status) => {
    const statusMap = {
      'pending': 'pending',
      'in-progress': 'under_review',
      'resolved': 'resolved',
      'rejected': 'dismissed'
    };
    return statusMap[status] || 'pending';
  };

  useEffect(() => {
    fetchComplaints();
  }, [statusFilter]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchComplaints();
  };

  const filteredComplaints = complaints.filter(complaint => {
    const matchesStatus = statusFilter === 'all' || complaint.status === statusFilter;
    const matchesSearch = searchQuery === '' ||
      complaint.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      complaint.mechanicName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      complaint.service.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  const handleComplaintPress = (complaint) => {
    setSelectedComplaint(complaint);
    setDetailModalVisible(true);
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const backendStatus = mapStatusToBackend(newStatus);
      const response = await authAPI.updateReportStatus(
        selectedComplaint.id, 
        { status: backendStatus, adminNotes: notes }
      );

      if (response.data.success) {
        const updatedComplaints = complaints.map(complaint =>
          complaint.id === selectedComplaint.id
            ? { ...complaint, status: newStatus }
            : complaint
        );
        setComplaints(updatedComplaints);
        setSelectedComplaint({ ...selectedComplaint, status: newStatus });
        setActionModalVisible(false);
        Alert.alert('Status Updated', `Complaint status changed to ${newStatus}`);
      } else {
        throw new Error('Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      Alert.alert('Error', 'Failed to update status. Please try again.');
    }
  };

  const handleAddNote = async () => {
    if (notes.trim() === '') return;

    try {
      // Update the report with the new note
      const response = await authAPI.updateReportStatus(
        selectedComplaint.id, 
        { 
          status: mapStatusToBackend(selectedComplaint.status), 
          adminNotes: notes 
        }
      );

      if (response.data.success) {
        const updatedComplaints = complaints.map(complaint =>
          complaint.id === selectedComplaint.id
            ? {
              ...complaint,
              adminNotes: complaint.adminNotes ? [...complaint.adminNotes, notes] : [notes]
            }
            : complaint
        );

        setComplaints(updatedComplaints);
        setSelectedComplaint({
          ...selectedComplaint,
          adminNotes: selectedComplaint.adminNotes ? [...selectedComplaint.adminNotes, notes] : [notes]
        });
        setNotes('');
        Alert.alert('Note Added', 'Your note has been added to the complaint');
      } else {
        throw new Error('Failed to add note');
      }
    } catch (error) {
      console.error('Error adding note:', error);
      Alert.alert('Error', 'Failed to add note. Please try again.');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#FF9800';
      case 'in-progress': return '#2196F3';
      case 'resolved': return '#4CAF50';
      case 'rejected': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  const renderComplaintItem = ({ item }) => (
    <TouchableOpacity
      style={styles.complaintCard}
      onPress={() => handleComplaintPress(item)}
    >
      <View style={styles.complaintHeader}>
        <View style={styles.customerInfo}>
          {item.customerImage ? (
            <Image source={{ uri: item.customerImage }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={20} color="#666" />
            </View>
          )}
          <View>
            <Text style={styles.customerName}>{item.customerName}</Text>
            <Text style={styles.mechanicName}>vs. {item.mechanicName}</Text>
          </View>
        </View>
        <View style={styles.statusBadge}>
          <View
            style={[
              styles.statusIndicator,
              { backgroundColor: getStatusColor(item.status) }
            ]}
          />
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <View style={styles.complaintDetails}>
        <Text style={styles.serviceText}>{item.service}</Text>
        <Text style={styles.complaintText} numberOfLines={2}>{item.complaint}</Text>
        {item.rating && (
          <View style={styles.ratingContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name={star <= item.rating ? 'star' : 'star-outline'}
                size={16}
                color={star <= item.rating ? '#FFD700' : '#CCCCCC'}
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.complaintFooter}>
        <Text style={styles.dateText}>{item.date} • {item.time}</Text>
        {item.mechanicId && (
          <Text style={styles.mechanicIdText}>ID: {item.mechanicId}</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.title}>Complaints Management</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.loadingText}>Loading complaints...</Text>
        </View>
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
        <Text style={styles.title}>Complaints Management</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Search and Filter Bar */}
      <View style={styles.filterContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#9E9E9E" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search complaints..."
            placeholderTextColor='#64748B'
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setFilterModalVisible(true)}
        >
          <Ionicons name="filter" size={20} color="#2196F3" />
          <Text style={styles.filterButtonText}>Filter</Text>
        </TouchableOpacity>
      </View>

      {/* Complaints List */}
      <FlatList
        data={filteredComplaints}
        renderItem={renderComplaintItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2196F3']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="alert-circle-outline" size={64} color="#E0E0E0" />
            <Text style={styles.emptyStateText}>No complaints found</Text>
            <Text style={styles.emptyStateSubtext}>
              Try adjusting your filters or search query
            </Text>
          </View>
        }
      />

      {/* Complaint Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={detailModalVisible}
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailModal}>
            {selectedComplaint && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Complaint Details</Text>
                  <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
                    <Ionicons name="close" size={24} color="#333" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalContent}>
                  <View style={styles.detailSection}>
                    <View style={styles.partiesInfo}>
                      <View style={styles.partyInfo}>
                        {selectedComplaint.customerImage ? (
                          <Image
                            source={{ uri: selectedComplaint.customerImage }}
                            style={styles.detailAvatar}
                          />
                        ) : (
                          <View style={styles.detailAvatarPlaceholder}>
                            <Ionicons name="person" size={24} color="#666" />
                          </View>
                        )}
                        <View>
                          <Text style={styles.partyName}>{selectedComplaint.customerName}</Text>
                          <Text style={styles.partyRole}>Customer</Text>
                        </View>
                      </View>

                      <View style={styles.partyInfo}>
                        {selectedComplaint.mechanicImage ? (
                          <Image
                            source={{ uri: selectedComplaint.mechanicImage }}
                            style={styles.detailAvatar}
                          />
                        ) : (
                          <View style={styles.detailAvatarPlaceholder}>
                            <Ionicons name="construct" size={24} color="#666" />
                          </View>
                        )}
                        <View>
                          <Text style={styles.partyName}>{selectedComplaint.mechanicName}</Text>
                          <Text style={styles.partyRole}>Mechanic</Text>
                          {selectedComplaint.mechanicId && (
                            <Text style={styles.mechanicIdText}>ID: {selectedComplaint.mechanicId}</Text>
                          )}
                        </View>
                      </View>
                    </View>
                  </View>

                  <View style={styles.detailSection}>
                    <Text style={styles.sectionTitle}>Service Information</Text>
                    <View style={styles.infoRow}>
                      <Ionicons name="calendar" size={18} color="#666" />
                      <Text style={styles.infoText}>
                        {selectedComplaint.date} • {selectedComplaint.time}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="build" size={18} color="#666" />
                      <Text style={styles.infoText}>{selectedComplaint.service}</Text>
                    </View>
                    {selectedComplaint.rating && (
                      <View style={styles.infoRow}>
                        <Ionicons name="star" size={18} color="#666" />
                        <View style={styles.ratingContainer}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Ionicons
                              key={star}
                              name={star <= selectedComplaint.rating ? 'star' : 'star-outline'}
                              size={16}
                              color={star <= selectedComplaint.rating ? '#FFD700' : '#CCCCCC'}
                            />
                          ))}
                        </View>
                      </View>
                    )}
                    <View style={styles.statusInfo}>
                      <Text style={styles.statusLabel}>Status</Text>
                      <View style={styles.statusValue}>
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: getStatusColor(selectedComplaint.status) }
                          ]}
                        />
                        <Text style={styles.statusText}>{selectedComplaint.status}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.detailSection}>
                    <Text style={styles.sectionTitle}>Complaint Details</Text>
                    <Text style={styles.complaintDetailText}>{selectedComplaint.complaint}</Text>
                  </View>

                  {selectedComplaint.adminNotes && selectedComplaint.adminNotes.length > 0 && (
                    <View style={styles.detailSection}>
                      <Text style={styles.sectionTitle}>Admin Notes</Text>
                      {selectedComplaint.adminNotes.map((note, index) => (
                        <View key={index} style={styles.noteBubble}>
                          <Text style={styles.noteText}>{note}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </ScrollView>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.addNoteButton}
                    onPress={() => {
                      setDetailModalVisible(false);
                      setActionModalVisible(true);
                    }}
                  >
                    <Ionicons name="create-outline" size={18} color="#2196F3" />
                    <Text style={styles.addNoteText}>Add Note</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => {
                      setDetailModalVisible(false);
                      setActionModalVisible(true);
                    }}
                  >
                    <Text style={styles.actionButtonText}>Update Status</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Action Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={actionModalVisible}
        onRequestClose={() => setActionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.actionModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Complaint Status</Text>
              <TouchableOpacity onPress={() => setActionModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <Text style={styles.sectionTitle}>Add Note</Text>
              <TextInput
                style={styles.notesInput}
                placeholder="Add notes about this complaint..."
                placeholderTextColor='#64748B'
                multiline
                numberOfLines={4}
                value={notes}
                onChangeText={setNotes}
              />

              <Text style={styles.sectionTitle}>Change Status</Text>
              <View style={styles.statusOptions}>
                {['pending', 'in-progress', 'resolved', 'rejected'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      selectedComplaint?.status === status && styles.selectedStatusOption
                    ]}
                    onPress={() => handleStatusChange(status)}
                  >
                    <View
                      style={[
                        styles.statusOptionIndicator,
                        { backgroundColor: getStatusColor(status) }
                      ]}
                    />
                    <Text style={styles.statusOptionText}>{status}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.cancelButton]}
                onPress={() => setActionModalVisible(false)}
              >
                <Text style={[styles.actionButtonText, styles.cancelButtonText]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.saveButton]}
                onPress={handleAddNote}
                disabled={notes.trim() === ''}
              >
                <Text style={styles.actionButtonText}>Save Note</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={filterModalVisible}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.filterModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Complaints</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={styles.filterContent}>
              <Text style={styles.sectionTitle}>Status</Text>
              {['all', 'pending', 'in-progress', 'resolved', 'rejected'].map((status) => (
                <TouchableOpacity
                  key={status}
                  style={styles.filterOption}
                  onPress={() => {
                    setStatusFilter(status);
                    setFilterModalVisible(false);
                  }}
                >
                  <View style={styles.filterRadio}>
                    {statusFilter === status && (
                      <View style={styles.filterRadioSelected} />
                    )}
                  </View>
                  <Text style={styles.filterOptionText}>
                    {status === 'all' ? 'All Complaints' : status}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2196F3',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 60,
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
    width: 30,
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: '#1E293B',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterButtonText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
  },
  complaintCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  complaintHeader: {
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
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  mechanicName: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    textTransform: 'capitalize',
  },
  complaintDetails: {
    marginBottom: 12,
  },
  serviceText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2196F3',
    marginBottom: 4,
  },
  complaintText: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  ratingContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  complaintFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  mechanicIdText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  detailModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  actionModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  filterModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  modalContent: {
    padding: 20,
  },
  detailSection: {
    marginBottom: 24,
  },
  partiesInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  partyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  detailAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  partyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  partyRole: {
    fontSize: 14,
    color: '#64748B',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 8,
  },
  statusInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
  },
  statusValue: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  complaintDetailText: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  noteBubble: {
    backgroundColor: '#F1F5F9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  noteText: {
    fontSize: 14,
    color: '#64748B',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  addNoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#2196F3',
    borderRadius: 8,
  },
  addNoteText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '500',
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#2196F3',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  notesInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 20,
    fontSize: 14,
    color: '#1E293B',
  },
  statusOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedStatusOption: {
    backgroundColor: '#F1F5F9',
    borderColor: '#2196F3',
  },
  statusOptionIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusOptionText: {
    fontSize: 14,
    color: '#64748B',
    textTransform: 'capitalize',
  },
  cancelButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 12,
  },
  cancelButtonText: {
    color: '#64748B',
  },
  saveButton: {
    backgroundColor: '#2196F3',
  },
  filterContent: {
    padding: 20,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  filterRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  filterRadioSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2196F3',
  },
  filterOptionText: {
    fontSize: 16,
    color: '#1E293B',
    textTransform: 'capitalize',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default ComplaintsManagement;