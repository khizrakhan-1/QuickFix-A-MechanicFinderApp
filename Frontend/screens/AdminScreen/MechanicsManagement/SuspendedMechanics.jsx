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
  Alert,
  StatusBar
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../../context/AuthContext';
import { mechanicAPI } from '../../../services/ApiService';

const SuspendedMechanics = ({ navigation }) => {
  const [mechanics, setMechanics] = useState([]);
  const [filteredMechanics, setFilteredMechanics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { callApiWithRefresh } = useAuth();

  const fetchSuspendedMechanics = async () => {
    try {
      setLoading(true);
      const response = await callApiWithRefresh(() => 
        mechanicAPI.getAdminMechanics('suspended', 1, 50)
      );
      
      if (response.data.success) {
        setMechanics(response.data.data.mechanics || []);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to fetch suspended mechanics');
      }
    } catch (error) {
      console.error('Fetch suspended mechanics error:', error);
      Alert.alert('Error', error.message || 'Failed to fetch suspended mechanics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSuspendedMechanics();
  }, []);

  useEffect(() => {
    filterMechanics();
  }, [searchQuery, mechanics]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSuspendedMechanics();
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

  const reinstateMechanic = async (mechanicId) => {
    Alert.alert(
      "Reinstate Mechanic",
      "Are you sure you want to reinstate this mechanic?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reinstate",
          onPress: async () => {
            try {
              const response = await callApiWithRefresh(() => 
                mechanicAPI.reinstateMechanic(mechanicId)
              );
              
              if (response.data.success) {
                Alert.alert("Success", "Mechanic has been reinstated");
                setMechanics(prev => prev.filter(m => m._id !== mechanicId));
              } else {
                Alert.alert("Error", response.data.message || "Failed to reinstate mechanic");
              }
            } catch (error) {
              Alert.alert("Error", error.message || "Failed to reinstate mechanic");
            }
          }
        }
      ]
    );
  };

  const deleteMechanic = async (mechanicId) => {
    Alert.alert(
      "Delete Mechanic",
      "Are you sure you want to permanently delete this mechanic? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await callApiWithRefresh(() => 
                mechanicAPI.deleteMechanic(mechanicId)
              );
              
              if (response.data.success) {
                Alert.alert("Success", "Mechanic has been deleted");
                setMechanics(prev => prev.filter(m => m._id !== mechanicId));
              } else {
                Alert.alert("Error", response.data.message || "Failed to delete mechanic");
              }
            } catch (error) {
              Alert.alert("Error", error.message || "Failed to delete mechanic");
            }
          }
        }
      ]
    );
  };

  const renderMechanicItem = ({ item }) => {
    const user = item.userId || {};
    
    return (
      <View style={styles.mechanicCard}>
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user.fullName ? user.fullName.split(' ').map(n => n[0]).join('') : 'M'}
            </Text>
          </View>
          <View style={styles.mechanicInfo}>
            <Text style={styles.name}>{user.fullName || 'Unknown'}</Text>
            <View style={[styles.statusBadge, styles.suspendedBadge]}>
              <Text style={styles.statusText}>Suspended</Text>
            </View>
          </View>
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
            <Ionicons name="calendar-outline" size={16} color="#666" />
            <Text style={styles.infoText}>
              Suspended on: {item.reviewedAt 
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

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.reinstateButton}
            onPress={() => reinstateMechanic(item._id)}
          >
            <Ionicons name="play-circle-outline" size={16} color="white" />
            <Text style={styles.buttonText}>Reinstate</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteMechanic(item._id)}
          >
            <Ionicons name="trash-outline" size={16} color="white" />
            <Text style={styles.buttonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading suspended mechanics...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Suspended Mechanics</Text>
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
            <Text style={styles.emptyText}>No suspended mechanics found</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery
                ? "Try adjusting your search query"
                : "No mechanics are currently suspended"}
            </Text>
          </View>
        }
      />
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
  suspendedBadge: {
    backgroundColor: '#FF9500',
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  cardBody: {
    marginBottom: 12,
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
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  reinstateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#259b43ff',
    padding: 12,
    borderRadius: 8,
    marginRight: 8,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF3B30',
    padding: 12,
    borderRadius: 8,
    marginLeft: 8,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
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
});

export default SuspendedMechanics;