import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DeleteAccount = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState('');
  const [password, setPassword] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);

  const reasons = [
    'I found a better alternative',
    'I\'m not satisfied with the service',
    'Privacy concerns',
    'Too expensive',
    'Technical issues',
    'Other'
  ];

  const API_URL = "http://192.168.100.15:5000/api/mechanics"; // Android emulator (or use your server IP)

const handleDeleteAccount = async () => {
  if (!isConfirmed) {
    Alert.alert('Error', 'Please confirm that you understand the consequences');
    return;
  }

  if (!password) {
    Alert.alert('Error', 'Please enter your password to confirm');
    return;
  }

  setLoading(true);

  try {
    const token = await AsyncStorage.getItem("userToken");

    const res = await axios.delete(`${API_URL}/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { password, reason }  // include reason too if you want
    });

    if (res.data.status === "success") {
      await AsyncStorage.multiRemove([
        "userToken",
        "userData",
        "isLoggedIn",
        "userPreferences"
      ]);

      Alert.alert("Account Deleted", res.data.message, [
        {
          text: "OK",
          onPress: () => {
            navigation.reset({
              index: 0,
              routes: [{ name: "Login" }],
            });
          },
        },
      ]);
    }
  } catch (error) {
    console.error("Delete error:", error.response?.data || error.message);
    Alert.alert("Error", error.response?.data?.message || "Failed to delete account");
  } finally {
    setLoading(false);
  }
};


// const handleDeleteAccount = async () => {
//   if (!isConfirmed) {
//     Alert.alert('Error', 'Please confirm that you understand the consequences');
//     return;
//   }

//   if (!password) {
//     Alert.alert('Error', 'Please enter your password to confirm');
//     return;
//   }

//   setLoading(true);

//   try {
//     const token = await AsyncStorage.getItem("userToken");

//     const res = await axios.delete(`${API_URL}/delete`, {
//       headers: { Authorization: `Bearer ${token}` },
//       data: { password }  // send password for verification
//     });

//     if (res.data.message) {
//       await AsyncStorage.multiRemove([
//         "userToken",
//         "userData",
//         "isLoggedIn",
//         "userPreferences"
//       ]);

//       Alert.alert("Account Deleted", res.data.message, [
//         {
//           text: "OK",
//           onPress: () => {
//             navigation.reset({
//               index: 0,
//               routes: [{ name: "Login" }],
//             });
//           },
//         },
//       ]);
//     }
//   } catch (error) {
//     console.error("Delete error:", error.response?.data || error.message);
//     Alert.alert("Error", error.response?.data?.message || "Failed to delete account");
//   } finally {
//     setLoading(false);
//   }
// };

  const showConfirmation = () => {
    Alert.alert(
      'Permanently Delete Account?',
      'This action cannot be undone. All your data, including service history, payments, and personal information will be permanently erased.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'I Understand, Delete Anyway',
          onPress: () => setIsConfirmed(true),
          style: 'destructive'
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Delete Account</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Warning Section */}
      <View style={styles.warningContainer}>
        <Ionicons name="warning" size={40} color="#9d2020ff" />
        <Text style={styles.warningTitle}>Important Notice</Text>
        <Text style={styles.warningText}>
          Deleting your account is permanent and cannot be undone. All your data will be erased immediately.
        </Text>
      </View>

      {/* Reasons Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Why are you leaving?</Text>
        <Text style={styles.sectionSubtitle}>Help us improve by sharing your reason</Text>
        
        {reasons.map((reasonOption, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.reasonButton,
              reason === reasonOption && styles.reasonButtonSelected
            ]}
            onPress={() => setReason(reasonOption)}
          >
            <Text style={[
              styles.reasonText,
              reason === reasonOption && styles.reasonTextSelected
            ]}>
              {reasonOption}
            </Text>
            {reason === reasonOption && (
              <Ionicons name="checkmark-circle" size={20} color="#002244" />
            )}
          </TouchableOpacity>
        ))}

        {reason === 'Other' && (
          <TextInput
            style={styles.input}
            placeholder="Please specify your reason..."
            value={reason}
            onChangeText={setReason}
            multiline
            numberOfLines={3}
            // placeholderTextColor="#64748B"
          />
        )}
      </View>

      {/* Password Verification */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Verify Your Identity</Text>
        <Text style={styles.sectionSubtitle}>
          Enter your password to confirm account deletion
        </Text>
        
        <TextInput
          style={styles.passwordInput}
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          placeholderTextColor="#64748B"
        />
      </View>

      {/* Consequences Section */}
      <View style={styles.consequencesContainer}>
        <Text style={styles.consequencesTitle}>What will be deleted:</Text>
        <View style={styles.consequenceItem}>
          <Ionicons name="close-circle" size={20} color="#9d2020ff" />
          <Text style={styles.consequenceText}>Personal information and profile</Text>
        </View>
        <View style={styles.consequenceItem}>
          <Ionicons name="close-circle" size={20} color="#9d2020ff" />
          <Text style={styles.consequenceText}>Service history and bookings</Text>
        </View>
        <View style={styles.consequenceItem}>
          <Ionicons name="close-circle" size={20} color="#9d2020ff" />
          <Text style={styles.consequenceText}>Payment information</Text>
        </View>
        <View style={styles.consequenceItem}>
          <Ionicons name="close-circle" size={20} color="#9d2020ff" />
          <Text style={styles.consequenceText}>Chat history and messages</Text>
        </View>
      </View>

      {/* Confirmation Checkbox */}
      <TouchableOpacity
        style={styles.confirmationContainer}
        onPress={() => setIsConfirmed(!isConfirmed)}
      >
        <View style={[styles.checkbox, isConfirmed && styles.checkboxChecked]}>
          {isConfirmed && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
        </View>
        <Text style={styles.confirmationText}>
          I understand that this action is permanent and cannot be undone
        </Text>
      </TouchableOpacity>

      {/* Delete Button */}
      <TouchableOpacity
        style={[
          styles.deleteButton,
          (!isConfirmed || !password) && styles.deleteButtonDisabled
        ]}
        onPress={showConfirmation}
        disabled={!isConfirmed || !password || loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
            <Text style={styles.deleteButtonText}>Permanently Delete Account</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Cancel Button */}
      <TouchableOpacity
        style={styles.cancelButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  scrollContainer: {
    paddingBottom: 40,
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
  warningContainer: {
    backgroundColor: '#FEF2F2',
    padding: 20,
    margin: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#9d2020ff',
    marginTop: 10,
    marginBottom: 5,
  },
  warningText: {
    fontSize: 14,
    color: '#9d2020ff',
    textAlign: 'center',
    lineHeight: 20,
  },
  section: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 5,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 15,
  },
  reasonButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reasonButtonSelected: {
    backgroundColor: '#F1F5F9',
    borderColor: '#002244',
  },
  reasonText: {
    fontSize: 14,
    color: '#64748B',
    flex: 1,
  },
  reasonTextSelected: {
    color: '#002244',
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 15,
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    textAlignVertical: 'top',
  },
  passwordInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 15,
    backgroundColor: '#F8FAFC',
    marginTop: 10,
  },
  consequencesContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
  },
  consequencesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 15,
  },
  consequenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  consequenceText: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 10,
    flex: 1,
  },
  confirmationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 20,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#002244',
    borderColor: '#002244',
  },
  confirmationText: {
    fontSize: 14,
    color: '#64748B',
    flex: 1,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#9d2020ff',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 15,
  },
  deleteButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  cancelButton: {
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 20,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cancelButtonText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default DeleteAccount;