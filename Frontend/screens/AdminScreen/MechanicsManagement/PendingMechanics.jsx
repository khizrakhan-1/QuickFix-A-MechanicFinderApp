import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Modal,
  ScrollView,
  Alert,
  Image,
  StatusBar,
  Dimensions
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../../context/AuthContext';
import { mechanicAPI } from '../../../services/ApiService';

const { width } = Dimensions.get('window');

const PendingMechanics = ({ navigation }) => {
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const { callApiWithRefresh } = useAuth();

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const response = await callApiWithRefresh(() => 
       mechanicAPI.getAdminMechanics('pending', 1, 50)
      );
      
      if (response.data.success) {
        setApplications(response.data.data.mechanics || []);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to fetch applications');
      }
    } catch (error) {
      console.error('Fetch applications error:', error);
      Alert.alert('Error', error.message || 'Failed to fetch applications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    filterApplications();
  }, [searchQuery, sortBy, applications]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchApplications();
  };

  const filterApplications = () => {
    let filtered = applications;

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(app => {
        const user = app.userId || {};
        return (
          user.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          app.address?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      });
    }

    // Apply sorting
    if (sortBy === 'newest') {
      filtered = [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      filtered = [...filtered].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'experience') {
      filtered = [...filtered].sort((a, b) => b.experience - a.experience);
    }

    setFilteredApplications(filtered);
  };

  const viewApplicationDetails = (application) => {
    setSelectedApplication(application);
    setDetailModalVisible(true);
  };

  const viewImage = (imageBase64, title) => {
    setSelectedImage({ uri: imageBase64, title });
    setImageModalVisible(true);
  };

  const approveApplication = async (applicationId) => {
    try {
      const response = await callApiWithRefresh(() => 
        mechanicAPI.updateAdminMechanicStatus(applicationId, 'approved', 'Application approved')
      );
      
      if (response.data.success) {
        Alert.alert("Success", "Mechanic application has been approved");
        setApplications(prev => prev.filter(app => app._id !== applicationId));
        setDetailModalVisible(false);
      } else {
        Alert.alert("Error", response.data.message || "Failed to approve application");
      }
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to approve application");
    }
  };

  const rejectApplication = async (applicationId) => {
    Alert.alert(
      "Reject Application",
      "Are you sure you want to reject this mechanic application?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          onPress: async () => {
            try {
              const response = await callApiWithRefresh(() => 
                mechanicAPI.updateAdminMechanicStatus(applicationId, 'rejected', 'Application rejected')
              );
              
              if (response.data.success) {
                Alert.alert("Application Rejected", "The mechanic application has been rejected");
                setApplications(prev => prev.filter(app => app._id !== applicationId));
                setDetailModalVisible(false);
              } else {
                Alert.alert("Error", response.data.message || "Failed to reject application");
              }
            } catch (error) {
              Alert.alert("Error", error.message || "Failed to reject application");
            }
          }
        }
      ]
    );
  };

  const getDocumentStatus = (application) => {
    const hasCnicFront = !!application.cnicFront;
    const hasCnicBack = !!application.cnicBack;
    return `${hasCnicFront && hasCnicBack ? '2/2' : '1/2'} documents submitted`;
  };

  const getDocumentStatusColor = (application) => {
    const hasCnicFront = !!application.cnicFront;
    const hasCnicBack = !!application.cnicBack;
    
    if (hasCnicFront && hasCnicBack) return '#34C759';
    if (hasCnicFront || hasCnicBack) return '#FFCC00';
    return '#FF3B30';
  };

  const renderApplicationItem = ({ item }) => {
    const user = item.userId || {};
    
    return (
      <TouchableOpacity
        style={styles.applicationCard}
        onPress={() => viewApplicationDetails(item)}
      >
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user.fullName ? user.fullName.split(' ').map(n => n[0]).join('') : 'M'}
            </Text>
          </View>
          <View style={styles.applicationInfo}>
            <Text style={styles.name}>{user.fullName || 'Unknown'}</Text>
            <View style={[styles.statusBadge, styles.pendingStatus]}>
              <Text style={styles.statusText}>Pending Review</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#ccc" />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={16} color="#666" />
            <Text style={styles.infoText}>{user.email || 'No email'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={16} color="#666" />
            <Text style={styles.infoText}>{item.address || 'No address'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="briefcase-outline" size={16} color="#666" />
            <Text style={styles.infoText}>{item.experience || 0} years experience</Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="build-outline" size={16} color="#666" />
            <Text style={styles.infoText}>
              {item.services && item.services.length > 0 
                ? item.services.join(', ') 
                : 'No services specified'
              }
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={16} color="#666" />
            <Text style={styles.infoText}>
              Applied on: {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>

          <View style={styles.documentsRow}>
            <Ionicons name="document-text-outline" size={16} color="#666" />
            <Text style={[styles.documentsText, { color: getDocumentStatusColor(item) }]}>
              {getDocumentStatus(item)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderImageModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={imageModalVisible}
      onRequestClose={() => setImageModalVisible(false)}
    >
      <View style={styles.imageModalContainer}>
        <TouchableOpacity 
          style={styles.imageModalBackground}
          onPress={() => setImageModalVisible(false)}
        >
          <View style={styles.imageModalContent}>
            <Text style={styles.imageModalTitle}>{selectedImage?.title}</Text>
            {selectedImage && (
              <Image 
                source={{ uri: selectedImage.uri }} 
                style={styles.modalImage}
                resizeMode="contain"
              />
            )}
            <TouchableOpacity
              style={styles.closeImageButton}
              onPress={() => setImageModalVisible(false)}
            >
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </View>
    </Modal>
  );

  const renderDetailModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={detailModalVisible}
      onRequestClose={() => setDetailModalVisible(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.detailModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Application Details</Text>
            <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          {selectedApplication && (
            <ScrollView style={styles.modalBody}>
              <View style={styles.detailSection}>
                <View style={styles.detailAvatar}>
                  <Text style={styles.detailAvatarText}>
                    {selectedApplication.userId?.fullName 
                      ? selectedApplication.userId.fullName.split(' ').map(n => n[0]).join('')
                      : 'M'
                    }
                  </Text>
                </View>
                <Text style={styles.detailName}>
                  {selectedApplication.userId?.fullName || 'Unknown'}
                </Text>
                <View style={[styles.statusBadge, styles.pendingStatus, styles.detailStatus]}>
                  <Text style={styles.statusText}>Pending Review</Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Contact Information</Text>
                <View style={styles.detailRow}>
                  <Ionicons name="mail-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    {selectedApplication.userId?.email || 'No email'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="call-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    {selectedApplication.userId?.phone || 'No phone'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    {selectedApplication.address || 'No address'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="card-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    CNIC: {selectedApplication.cnicNumber || 'Not provided'}
                  </Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Professional Information</Text>
                <View style={styles.detailRow}>
                  <Ionicons name="briefcase-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    {selectedApplication.experience || 0} years of experience
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="build-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    Services: {selectedApplication.services?.join(', ') || 'None specified'}
                  </Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Document Verification</Text>
                
                <View style={styles.documentImages}>
                  <TouchableOpacity 
                    style={styles.documentImageContainer}
                    onPress={() => viewImage(selectedApplication.cnicFront, 'CNIC Front')}
                  >
                    <Text style={styles.documentLabel}>CNIC Front</Text>
                    {selectedApplication.cnicFront ? (
                      <Image 
                        source={{ uri: selectedApplication.cnicFront }} 
                        style={styles.documentThumbnail}
                      />
                    ) : (
                      <View style={styles.missingDocument}>
                        <Ionicons name="close-circle" size={24} color="#FF3B30" />
                        <Text style={styles.missingDocumentText}>Missing</Text>
                      </View>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.documentImageContainer}
                    onPress={() => viewImage(selectedApplication.cnicBack, 'CNIC Back')}
                  >
                    <Text style={styles.documentLabel}>CNIC Back</Text>
                    {selectedApplication.cnicBack ? (
                      <Image 
                        source={{ uri: selectedApplication.cnicBack }} 
                        style={styles.documentThumbnail}
                      />
                    ) : (
                      <View style={styles.missingDocument}>
                        <Ionicons name="close-circle" size={24} color="#FF3B30" />
                        <Text style={styles.missingDocumentText}>Missing</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Application Details</Text>
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    Applied on: {new Date(selectedApplication.createdAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </ScrollView>
          )}

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.rejectButton}
              onPress={() => rejectApplication(selectedApplication._id)}
            >
              <Ionicons name="close" size={20} color="white" />
              <Text style={styles.rejectButtonText}>Reject</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.approveButton}
              onPress={() => approveApplication(selectedApplication._id)}
            >
              <Ionicons name="checkmark" size={20} color="white" />
              <Text style={styles.approveButtonText}>Approve</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading applications...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search applications..."
            placeholderTextColor='#64748B'
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#ccc" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={filteredApplications}
        renderItem={renderApplicationItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No applications found</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery
                ? "Try adjusting your search query"
                : "All applications have been processed"}
            </Text>
          </View>
        }
      />

      {renderDetailModal()}
      {renderImageModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  searchSection: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
  },
  list: {
    padding: 16,
  },
  applicationCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#002244',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  applicationInfo: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pendingStatus: {
    backgroundColor: '#FFCC00',
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  cardBody: {
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    marginLeft: 8,
    color: '#666',
    fontSize: 14,
  },
  documentsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  documentsText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#666',
    fontSize: 16,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    color: '#999',
    fontSize: 16,
    fontWeight: '500',
  },
  emptySubtext: {
    marginTop: 8,
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  detailModalContent: {
    width: '95%',
    backgroundColor: 'white',
    borderRadius: 8,
    maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    padding: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  detailSection: {
    marginBottom: 24,
  },
  detailAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#002244',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  detailAvatarText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  detailName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  detailStatus: {
    alignSelf: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  documentImages: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  documentImageContainer: {
    alignItems: 'center',
    width: '48%',
  },
  documentLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    color: '#333',
  },
  documentThumbnail: {
    width: 120,
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  missingDocument: {
    width: 120,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FF3B30',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  missingDocumentText: {
    marginTop: 4,
    color: '#FF3B30',
    fontSize: 12,
  },
  rejectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#af2821ff',
    padding: 16,
    borderRadius: 8,
    flex: 1,
    marginRight: 12,
  },
  rejectButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
  },
  approveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#259b43ff',
    padding: 16,
    borderRadius: 8,
    flex: 1,
  },
  approveButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
  },
  imageModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  imageModalBackground: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalContent: {
    width: '90%',
    alignItems: 'center',
  },
  imageModalTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  modalImage: {
    width: width * 0.9,
    height: width * 0.7,
    borderRadius: 8,
  },
  closeImageButton: {
    position: 'absolute',
    top: -40,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
});

export default PendingMechanics;