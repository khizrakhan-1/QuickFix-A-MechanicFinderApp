import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  Image, 
  Alert,
  Platform,
  PermissionsAndroid,
  Linking,
  ActivityIndicator,
  Modal,
  TextInput,
  RefreshControl
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/ApiService';
import PasswordStrengthMeter from '../../auth/components/PasswordStrengthMeter';

const ProfileScreen = ({ navigation }) => {
  const { 
    user: authUser, 
    logout, 
    updateUser, 
    deleteAccount,
    callApiWithRefresh 
  } = useAuth();

  const [user, setUser] = useState(authUser || {});
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [hasGalleryPermission, setHasGalleryPermission] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [changePasswordModalVisible, setChangePasswordModalVisible] = useState(false);
  const [password, setPassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    checkPermissions();
    fetchUserProfile();
  }, []);

  useEffect(() => {
    if (authUser) {
      setUser(authUser);
    }
  }, [authUser]);

  const fetchUserProfile = useCallback(async () => {
    try {
      setLoading(true);
      
      const response = await callApiWithRefresh(async () => {
        return await authAPI.getCurrentUser();
      });
      
      if (response.data.success) {
        const userData = response.data.data.user;
        setUser(userData);
        updateUser(userData);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      
      if (error.message.includes('Session expired')) {
        Alert.alert('Session Expired', 'Please log in again', [
          { text: 'OK', onPress: () => navigation.replace('Login') }
        ]);
      } else {
        Alert.alert('Error', 'Failed to load profile data. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [callApiWithRefresh, updateUser]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchUserProfile();
    setRefreshing(false);
  }, [fetchUserProfile]);

  const checkPermissions = async () => {
    if (Platform.OS === 'android') {
      await checkGalleryPermission();
      await checkCameraPermission();
    } else {
      setHasGalleryPermission(true);
      setHasCameraPermission(true);
    }
  };

  const checkGalleryPermission = async () => {
    try {
      let permission;
      if (Platform.Version >= 33) {
        permission = PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES;
      } else {
        permission = PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
      }
      const hasPermission = await PermissionsAndroid.check(permission);
      setHasGalleryPermission(hasPermission);
      return hasPermission;
    } catch (err) {
      console.error('Gallery permission check error:', err);
      return false;
    }
  };

  const checkCameraPermission = async () => {
    try {
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.CAMERA
      );
      setHasCameraPermission(hasPermission);
      return hasPermission;
    } catch (err) {
      console.error('Camera permission check error:', err);
      return false;
    }
  };

  const requestAndroidPermission = async (permissionType) => {
    try {
      if (permissionType === 'gallery') {
        let permission;
        if (Platform.Version >= 33) {
          permission = PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES;
        } else {
          permission = PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
        }
        const result = await PermissionsAndroid.request(permission, {
          title: 'Media Access Needed',
          message: 'App needs access to your media to select photos',
          buttonPositive: 'OK',
          buttonNegative: 'Cancel'
        });
        setHasGalleryPermission(result === PermissionsAndroid.RESULTS.GRANTED);
        return result === PermissionsAndroid.RESULTS.GRANTED;
      } else if (permissionType === 'camera') {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'App needs camera access to take photos',
            buttonPositive: 'OK',
            buttonNegative: 'Cancel'
          }
        );
        setHasCameraPermission(result === PermissionsAndroid.RESULTS.GRANTED);
        return result === PermissionsAndroid.RESULTS.GRANTED;
      }
    } catch (err) {
      console.error('Permission request error:', err);
      return false;
    }
  };

  const showPermissionDeniedAlert = (permissionType) => {
    const message = permissionType === 'gallery' 
      ? 'Please allow access to photos in settings to select images' 
      : 'Please allow camera access in settings to take photos';

    Alert.alert(
      'Permission required', 
      message,
      [
        {
          text: 'Open Settings',
          onPress: () => Linking.openSettings()
        },
        {
          text: 'Cancel',
          style: 'cancel'
        }
      ]
    );
  };

  const uploadProfileImage = async (imageUri) => {
    try {
      setImageLoading(true);
      const formData = new FormData();
      formData.append('image', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'profile.jpg'
      });

      const response = await callApiWithRefresh(async () => {
        return await authAPI.uploadProfileImage(formData);
      });
      
      if (response.data.success) {
        const updatedUser = response.data.data.user;
        setUser(updatedUser);
        updateUser(updatedUser);
        Alert.alert('Success', 'Profile image updated successfully');
      } else {
        throw new Error(response.data.message || 'Failed to upload image');
      }
    } catch (error) {
      console.error('Image upload error:', error);
      
      if (error.message.includes('Session expired')) {
        Alert.alert('Session Expired', 'Please log in again', [
          { text: 'OK', onPress: () => navigation.replace('Login') }
        ]);
      } else {
        Alert.alert('Error', error.message || 'Failed to upload profile image');
      }
    } finally {
      setImageLoading(false);
    }
  };

  const selectImage = async (source) => {
    try {
      if (Platform.OS === 'android') {
        if (source === 'gallery' && !hasGalleryPermission) {
          const granted = await requestAndroidPermission('gallery');
          if (!granted) {
            showPermissionDeniedAlert('gallery');
            return;
          }
        } else if (source === 'camera' && !hasCameraPermission) {
          const granted = await requestAndroidPermission('camera');
          if (!granted) {
            showPermissionDeniedAlert('camera');
            return;
          }
        }
      }

      const options = {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 800,
        maxHeight: 800,
        includeBase64: false,
      };

      if (source === 'camera') {
        options.saveToPhotos = true;
      }

      const launchFunction = source === 'gallery' ? launchImageLibrary : launchCamera;
      const result = await launchFunction(options);

      if (result.didCancel) return;
      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage || 'Failed to select image');
        return;
      }

      if (result.assets && result.assets.length > 0) {
        await uploadProfileImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to open image picker');
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      'Profile Photo',
      'Choose an option',
      [
        {
          text: 'Take Photo',
          onPress: () => selectImage('camera'),
        },
        {
          text: 'Choose from Gallery',
          onPress: () => selectImage('gallery'),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const handleChangePassword = async () => {
    const { currentPassword, newPassword, confirmPassword } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all password fields');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Error', 'New password must be at least 6 characters long');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    try {
      setPasswordLoading(true);
      
      const response = await callApiWithRefresh(async () => {
        return await authAPI.changePassword(currentPassword, newPassword);
      });
      
      if (response.data.success) {
        Alert.alert('Success', 'Password changed successfully. A confirmation email has been sent to your email address.');
        setChangePasswordModalVisible(false);
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        throw new Error(response.data.message || 'Failed to change password');
      }
    } catch (error) {
      console.error('Change password error:', error);
      
      if (error.response?.data?.message) {
        Alert.alert('Error', error.response.data.message);
      } else {
        Alert.alert('Error', error.message || 'Failed to change password');
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              navigation.replace('Login');
            } catch (error) {
              console.error('Logout error:', error);
              navigation.replace('Login');
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = async () => {
    if (!password.trim()) {
      Alert.alert('Error', 'Please enter your password to confirm account deletion');
      return;
    }

    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleteLoading(true);
              
              const response = await callApiWithRefresh(async () => {
                return await authAPI.deleteAccount(password);
              });
              
              if (response.data.success) {
                Alert.alert('Success', 'Your account has been deleted successfully', [
                  { text: 'OK', onPress: () => navigation.replace('Login') }
                ]);
              } else {
                throw new Error(response.data.message || 'Failed to delete account');
              }
            } catch (error) {
              console.error('Delete account error:', error);
              
              if (error.response?.data?.message) {
                Alert.alert('Error', error.response.data.message);
              } else {
                Alert.alert('Error', error.message || 'Failed to delete account');
              }
            } finally {
              setDeleteLoading(false);
              setDeleteModalVisible(false);
              setPassword('');
            }
          },
        },
      ]
    );
  };

  const openDeleteModal = () => {
    setDeleteModalVisible(true);
    setPassword('');
  };

  const openChangePasswordModal = () => {
    setChangePasswordModalVisible(true);
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const getAccountStatusDisplay = () => {
    const status = user?.accountStatus || 'unknown';
    const colors = {
      'active': '#27ae60',
      'pending': '#f39c12',
      'suspended': '#e74c3c',
      'banned': '#c0392b',
      'unknown': '#7f8c8d'
    };
    
    return {
      text: status.charAt(0).toUpperCase() + status.slice(1),
      color: colors[status] || colors.unknown
    };
  };

  const getMechanicStatusDisplay = () => {
    if (user?.userType !== 'mechanic') return null;
    
    const mechanicStatus = user?.mechanicStatus || 'not_submitted';
    const statusMap = {
      'not_submitted': { text: 'Not Submitted', color: '#7f8c8d' },
      'pending': { text: 'Under Review', color: '#f39c12' },
      'approved': { text: 'Approved', color: '#27ae60' },
      'rejected': { text: 'Rejected', color: '#e74c3c' }
    };
    
    return statusMap[mechanicStatus] || statusMap.not_submitted;
  };

  if (loading && !user._id) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#003366" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  const accountStatus = getAccountStatusDisplay();
  const mechanicStatus = getMechanicStatusDisplay();

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.scrollContainer}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#003366']}
        />
      }
    >
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <TouchableOpacity 
          style={styles.avatarContainer}
          onPress={showImageOptions}
          disabled={imageLoading}
        >
          {imageLoading ? (
            <View style={styles.avatarPlaceholder}>
              <ActivityIndicator size="small" color="white" />
            </View>
          ) : user?.profileImage ? (
            <Image 
              source={{ uri: user.profileImage }} 
              style={styles.profileImage} 
            />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <FontAwesome name="user" size={50} color="white" />
            </View>
          )}
          <View style={styles.cameraIcon}>
            <MaterialIcons name="camera-alt" size={20} color="white" />
          </View>
        </TouchableOpacity>
        
        <Text style={styles.userName}>{user?.fullName || 'User'}</Text>
        <Text style={styles.userEmail}>{user?.email || 'No email'}</Text>
        
        <View style={styles.statusContainer}>
          <View style={[styles.statusBadge, { backgroundColor: accountStatus.color }]}>
            <Text style={styles.statusText}>{accountStatus.text}</Text>
          </View>
          
          {mechanicStatus && (
            <View style={[styles.statusBadge, { backgroundColor: mechanicStatus.color }]}>
              <Text style={styles.statusText}>Mechanic: {mechanicStatus.text}</Text>
            </View>
          )}
        </View>
        
        <Text style={styles.userType}>{user?.userType?.toUpperCase() || 'USER'}</Text>
      </View>

      {/* Account Info Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Information</Text>
        
        <View style={styles.infoItem}>
          <MaterialIcons name="person" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Username</Text>
            <Text style={styles.infoValue}>{user?.username || 'Not set'}</Text>
          </View>
        </View>
        
        <View style={styles.infoItem}>
          <MaterialIcons name="phone" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Phone</Text>
            <Text style={styles.infoValue}>{user?.phone || 'Not provided'}</Text>
          </View>
        </View>
        
        <View style={styles.infoItem}>
          <MaterialIcons name="email" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{user?.email || 'Not provided'}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <Ionicons name="shield-checkmark-outline" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Email Verification</Text>
            <Text style={[styles.infoValue, { 
              color: user?.isEmailVerified ? '#27ae60' : '#e74c3c'
            }]}>
              {user?.isEmailVerified ? 'Verified' : 'Not Verified'}
            </Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <MaterialIcons name="access-time" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Member Since</Text>
            <Text style={styles.infoValue}>
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
            </Text>
          </View>
        </View>
      </View>

      {/* Settings Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Settings</Text>
        
        <TouchableOpacity 
          style={styles.infoItem}
          onPress={() => navigation.navigate('EditProfile')}
        >
          <Ionicons name="person-outline" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Edit Profile</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#777" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.infoItem}
          onPress={openChangePasswordModal}
        >
          <Ionicons name="lock-closed-outline" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Change Password</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#777" />
        </TouchableOpacity>
      </View>

      {/* Support Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
        
        <TouchableOpacity 
          style={styles.infoItem}
          onPress={() => navigation.navigate('Recommendation')}
        >
          <Ionicons name="thumbs-up-outline" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Recommendations</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#777" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.infoItem}
          onPress={() => navigation.navigate('Report')}
        >
          <Ionicons name="alert-circle-outline" size={24} color="#003366" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Report an Issue</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#777" />
        </TouchableOpacity>
      </View>

      {/* Account Actions Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Actions</Text>
        
        <TouchableOpacity 
          style={[styles.infoItem, styles.deleteItem]}
          onPress={openDeleteModal}
        >
          <Ionicons name="trash-outline" size={24} color="#e74c3c" />
          <View style={styles.infoContent}>
            <Text style={[styles.infoLabel, styles.deleteText]}>Delete Account</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#777" />
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <TouchableOpacity 
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Text style={styles.logoutButtonText}>Log Out</Text>
      </TouchableOpacity>

      {/* Delete Account Modal */}
       <Modal
        visible={deleteModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Account</Text>
            <Text style={styles.modalSubtitle}>
              This action cannot be undone. Please enter your password to confirm account deletion.
            </Text>
            
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                secureTextEntry={!showDeletePassword}
                value={password}
                onChangeText={setPassword}
                placeholderTextColor="#999"
                autoCapitalize="none"
              />
              <TouchableOpacity 
                style={styles.eyeIcon}
                onPress={() => setShowDeletePassword(!showDeletePassword)}
              >
                <Ionicons 
                  name={showDeletePassword ? "eye-outline" : "eye-off-outline"} 
                  size={20} 
                  color="#999" 
                />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setDeleteModalVisible(false);
                  setPassword('');
                  setShowDeletePassword(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.deleteButton]}
                onPress={handleDeleteAccount}
                disabled={deleteLoading}
              >
                {deleteLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.deleteButtonText}>Delete Account</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={changePasswordModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setChangePasswordModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, styles.changePasswordModal]}>
            <Text style={styles.modalTitle}>Change Password</Text>
            
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Current Password"
                secureTextEntry={!showCurrentPassword}
                value={passwordData.currentPassword}
                onChangeText={(text) => setPasswordData(prev => ({...prev, currentPassword: text}))}
                placeholderTextColor="#999"
                autoCapitalize="none"
              />
              <TouchableOpacity 
                style={styles.eyeIcon}
                onPress={() => setShowCurrentPassword(!showCurrentPassword)}
              >
                <Ionicons 
                  name={showCurrentPassword ? "eye-outline" : "eye-off-outline"} 
                  size={20} 
                  color="#999" 
                />
              </TouchableOpacity>
            </View>
            
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="New Password"
                secureTextEntry={!showNewPassword}
                value={passwordData.newPassword}
                onChangeText={(text) => setPasswordData(prev => ({...prev, newPassword: text}))}
                placeholderTextColor="#999"
                autoCapitalize="none"
              />
              <TouchableOpacity 
                style={styles.eyeIcon}
                onPress={() => setShowNewPassword(!showNewPassword)}
              >
                <Ionicons 
                  name={showNewPassword ? "eye-outline" : "eye-off-outline"} 
                  size={20} 
                  color="#999" 
                />
              </TouchableOpacity>
            </View>

            {passwordData.newPassword && (
              <PasswordStrengthMeter password={passwordData.newPassword} />
            )}
            
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Confirm New Password"
                secureTextEntry={!showConfirmPassword}
                value={passwordData.confirmPassword}
                onChangeText={(text) => setPasswordData(prev => ({...prev, confirmPassword: text}))}
                placeholderTextColor="#999"
                autoCapitalize="none"
              />
              <TouchableOpacity 
                style={styles.eyeIcon}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <Ionicons 
                  name={showConfirmPassword ? "eye-outline" : "eye-off-outline"} 
                  size={20} 
                  color="#999" 
                />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setChangePasswordModalVisible(false);
                  setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  setShowCurrentPassword(false);
                  setShowNewPassword(false);
                  setShowConfirmPassword(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.primaryButton]}
                onPress={handleChangePassword}
                disabled={passwordLoading}
              >
                {passwordLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.primaryButtonText}>Change Password</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
  },
  loadingText: {
    marginTop: 10,
    color: '#003366',
    fontSize: 16,
  },
  scrollContainer: {
    paddingBottom: 30,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: 'white',
    marginBottom: 10,
  },
  avatarContainer: {
    marginBottom: 15,
    position: 'relative',
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#003366',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraIcon: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: '#075E54',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  userName: {
    fontSize: 22,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 14,
    color: '#777',
    marginBottom: 10,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    margin: 3,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  userType: {
    fontSize: 14,
    color: '#003366',
    fontWeight: '600',
    backgroundColor: '#e6f2ff',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  section: {
    backgroundColor: 'white',
    marginBottom: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginHorizontal: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#075E54',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  deleteItem: {
    borderBottomWidth: 0,
  },
  infoContent: {
    flex: 1,
    marginLeft: 15,
  },
  infoLabel: {
    fontSize: 16,
    color: '##333',
    fontWeight: '500',
  },
  deleteText: {
    color: '#333',
  },
  infoValue: {
    fontSize: 14,
    color: '#777',
    marginTop: 3,
  },
  logoutButton: {
    marginTop: 20,
    marginHorizontal: 15,
    padding: 15,
    backgroundColor: 'white',
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#003366',
  },
  logoutButtonText: {
    color: '#003366',
    fontSize: 16,
    fontWeight: '600',
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  changePasswordModal: {
    maxWidth: 450,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 10,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  passwordInputContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  passwordInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    paddingRight: 45,
    fontSize: 16,
  },
  eyeIcon: {
    position: 'absolute',
    right: 12,
    top: 12,
    padding: 4,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  changePasswordButtons: {
    flexDirection: 'column',
    gap: 10,
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  deleteButton: {
    backgroundColor: '#003366',
  },
  primaryButton: {
    backgroundColor: '#003366',
  },
  blueDeleteButton: {
    backgroundColor: '#003366',
    marginTop: 10,
  },
  cancelButtonText: {
    color: '#333',
    fontWeight: '600',
  },
  deleteButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  primaryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  blueDeleteButtonText: {
    color: 'white',
    fontWeight: '600',
  },
});

export default ProfileScreen;