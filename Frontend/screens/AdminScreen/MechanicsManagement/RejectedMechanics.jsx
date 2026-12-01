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

const RejectedMechanics = ({ navigation }) => {
  const [mechanics, setMechanics] = useState([]);
  const [filteredMechanics, setFilteredMechanics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMechanic, setSelectedMechanic] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const { callApiWithRefresh } = useAuth();

  const fetchRejectedMechanics = async () => {
    try {
      setLoading(true);
      const response = await callApiWithRefresh(() => 
        mechanicAPI.getAdminMechanics('rejected', 1, 50)
      );
      
      if (response.data.success) {
        setMechanics(response.data.data.mechanics || []);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to fetch rejected mechanics');
      }
    } catch (error) {
      console.error('Fetch rejected mechanics error:', error);
      Alert.alert('Error', error.message || 'Failed to fetch rejected mechanics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRejectedMechanics();
  }, []);

  useEffect(() => {
    filterMechanics();
  }, [searchQuery, mechanics]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRejectedMechanics();
  };

  const filterMechanics = () => {
    let filtered = mechanics;

    // Apply search filter by name only
    if (searchQuery) {
      filtered = filtered.filter(mechanic => {
        const user = mechanic.userId || {};
        return user.fullName?.toLowerCase().includes(searchQuery.toLowerCase());
      });
    }

    setFilteredMechanics(filtered);
  };

  const viewMechanicDetails = (mechanic) => {
    setSelectedMechanic(mechanic);
    setDetailModalVisible(true);
  };

  const viewImage = (imageBase64, title) => {
    setSelectedImage({ uri: imageBase64, title });
    setImageModalVisible(true);
  };

  const approveMechanic = async (mechanicId) => {
    Alert.alert(
      "Approve Mechanic",
      "Are you sure you want to approve this mechanic?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: async () => {
            try {
              const response = await callApiWithRefresh(() => 
                mechanicAPI.updateAdminMechanicStatus(mechanicId, 'approved', 'Application approved after rejection')
              );
              
              if (response.data.success) {
                Alert.alert("Success", "Mechanic has been approved");
                setMechanics(prev => prev.filter(m => m._id !== mechanicId));
                setDetailModalVisible(false);
              } else {
                Alert.alert("Error", response.data.message || "Failed to approve mechanic");
              }
            } catch (error) {
              Alert.alert("Error", error.message || "Failed to approve mechanic");
            }
          }
        }
      ]
    );
  };

  const renderMechanicItem = ({ item }) => {
    const user = item.userId || {};
    
    return (
      <TouchableOpacity
        style={styles.mechanicCard}
        onPress={() => viewMechanicDetails(item)}
      >
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user.fullName ? user.fullName.split(' ').map(n => n[0]).join('') : 'M'}
            </Text>
          </View>
          <View style={styles.mechanicInfo}>
            <Text style={styles.name}>{user.fullName || 'Unknown'}</Text>
            <View style={[styles.statusBadge, styles.rejectedBadge]}>
              <Text style={styles.statusText}>Rejected</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#002244" />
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
            <Ionicons name="calendar-outline" size={16} color="#666" />
            <Text style={styles.infoText}>
              Rejected on: {item.reviewedAt 
                ? new Date(item.reviewedAt).toLocaleDateString() 
                : 'N/A'
              }
            </Text>
          </View>

          {item.reviewNotes && (
            <View style={styles.infoRow}>
              <Ionicons name="alert-circle-outline" size={16} color="#666" />
              <Text style={styles.infoText}>Reason: {item.reviewNotes}</Text>
            </View>
          )}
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
            <Text style={styles.modalTitle}>Mechanic Details</Text>
            <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          {selectedMechanic && (
            <ScrollView style={styles.modalBody}>
              <View style={styles.detailSection}>
                <View style={styles.detailAvatar}>
                  <Text style={styles.detailAvatarText}>
                    {selectedMechanic.userId?.fullName 
                      ? selectedMechanic.userId.fullName.split(' ').map(n => n[0]).join('')
                      : 'M'
                    }
                  </Text>
                </View>
                <Text style={styles.detailName}>
                  {selectedMechanic.userId?.fullName || 'Unknown'}
                </Text>
                <View style={[styles.statusBadge, styles.rejectedBadge, styles.detailStatus]}>
                  <Text style={styles.statusText}>Rejected</Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Contact Information</Text>
                <View style={styles.detailRow}>
                  <Ionicons name="mail-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    {selectedMechanic.userId?.email || 'No email'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="call-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    {selectedMechanic.userId?.phone || 'No phone'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    {selectedMechanic.address || 'No address'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="card-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    CNIC: {selectedMechanic.cnicNumber || 'Not provided'}
                  </Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Professional Information</Text>
                <View style={styles.detailRow}>
                  <Ionicons name="briefcase-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    {selectedMechanic.experience || 0} years of experience
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="build-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    Services: {selectedMechanic.services?.join(', ') || 'None specified'}
                  </Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Document Verification</Text>
                
                <View style={styles.documentImages}>
                  <TouchableOpacity 
                    style={styles.documentImageContainer}
                    onPress={() => viewImage(selectedMechanic.cnicFront, 'CNIC Front')}
                  >
                    <Text style={styles.documentLabel}>CNIC Front</Text>
                    {selectedMechanic.cnicFront ? (
                      <Image 
                        source={{ uri: selectedMechanic.cnicFront }} 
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
                    onPress={() => viewImage(selectedMechanic.cnicBack, 'CNIC Back')}
                  >
                    <Text style={styles.documentLabel}>CNIC Back</Text>
                    {selectedMechanic.cnicBack ? (
                      <Image 
                        source={{ uri: selectedMechanic.cnicBack }} 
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
                <Text style={styles.sectionTitle}>Rejection Details</Text>
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={20} color="#002244" />
                  <Text style={styles.detailText}>
                    Rejected on: {selectedMechanic.reviewedAt 
                      ? new Date(selectedMechanic.reviewedAt).toLocaleDateString() 
                      : 'N/A'
                    }
                  </Text>
                </View>
                {selectedMechanic.reviewNotes && (
                  <View style={styles.detailRow}>
                    <Ionicons name="document-text-outline" size={20} color="#002244" />
                    <Text style={styles.detailText}>
                      Reason: {selectedMechanic.reviewNotes}
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>
          )}

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setDetailModalVisible(false)}
            >
              <Text style={styles.secondaryButtonText}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => approveMechanic(selectedMechanic._id)}
            >
              <Text style={styles.primaryButtonText}>Approve Mechanic</Text>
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
        <Text style={styles.loadingText}>Loading rejected mechanics...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
{/* 
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Rejected Mechanics</Text>
        <View style={styles.headerRight} />
      </View> */}

      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name..."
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
        data={filteredMechanics}
        renderItem={renderMechanicItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="construct-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No rejected mechanics found</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery
                ? "Try adjusting your search query"
                : "All mechanics are currently approved or pending review"}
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
  mechanicCard: {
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
  mechanicInfo: {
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
  rejectedBadge: {
    backgroundColor: '#FF3B30',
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
  secondaryButton: {
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    flex: 1,
    marginRight: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#333',
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: '#259b43ff',
    padding: 15,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: 'white',
    fontWeight: '600',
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

export default RejectedMechanics;