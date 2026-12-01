import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  ActivityIndicator,
  Image
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { authAPI } from '../../services/ApiService';
import customerAPI from '../../services/CustomerService';

const ReportScreen = ({ route, navigation }) => {
  const { mechanic } = route.params || {};
  const [userProfile, setUserProfile] = useState(null);
  const [report, setReport] = useState({
    issueType: '',
    description: '',
    rating: 0
  });

  const [formValid, setFormValid] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    navigation.setOptions({ 
      title: 'Report Mechanic',
      headerBackTitle: 'Back'
    });
    loadUserProfile();
    
    // Log the received mechanic object for debugging
    console.log('Received mechanic object:', mechanic);
  }, []);

  useEffect(() => {
    const isValid = (
      report.issueType.trim() !== '' && 
      report.description.trim() !== '' && 
      report.rating > 0
    );
    setFormValid(isValid);
  }, [report]);

  const loadUserProfile = async () => {
    try {
      if (!authAPI || typeof authAPI.getCurrentUser !== 'function') {
        console.error('authAPI.getCurrentUser is not available');
        return;
      }
      
      const response = await authAPI.getCurrentUser();
      if (response.data.success) {
        const user = response.data.data.user;
        setUserProfile(user || {});
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const handleSubmitReport = async () => {
    if (!formValid) {
      Alert.alert(
        'Incomplete Form', 
        'Please fill all required fields before submitting',
        [{ text: 'OK' }]
      );
      return;
    }

    if (!mechanic) {
      Alert.alert(
        'Error', 
        'Mechanic information is missing',
        [{ text: 'OK' }]
      );
      return;
    }

    // Extract mechanic ID correctly based on the object structure
    let mechanicId;
    
    // Check different possible locations for the mechanic ID
    if (mechanic._id) {
      mechanicId = mechanic._id;
    } else if (mechanic.id) {
      mechanicId = mechanic.id;
    } else if (mechanic.userId?._id) {
      mechanicId = mechanic.userId._id;
    } else if (mechanic.userId?.id) {
      mechanicId = mechanic.userId.id;
    } else {
      Alert.alert('Error', 'Invalid mechanic object structure');
      return;
    }

    console.log('Extracted mechanic ID:', mechanicId);

    setSubmitting(true);

    try {
      const reportData = {
        mechanicId: mechanicId,
        issueType: report.issueType,
        description: report.description,
        rating: report.rating
      };

      console.log('Submitting report:', reportData);
      
      // Use the customerAPI service to submit the report
      const response = await customerAPI.submitReport(reportData);

      if (response.data.success) {
        Alert.alert(
          'Report Submitted',
          'Thank you for your feedback. We will review your report shortly.',
          [
            { 
              text: 'OK', 
              onPress: () => navigation.goBack() 
            }
          ]
        );
      } else {
        throw new Error(response.data.message || 'Failed to submit report');
      }
    } catch (error) {
      console.error('Report submission error:', error.response?.data || error.message);
      Alert.alert(
        'Submission Failed',
        error.response?.data?.message || error.message || 'There was a problem submitting your report. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitting) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#003366" />
        <Text style={styles.loadingText}>Submitting your report...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* User Profile Section */}
      {userProfile && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Profile</Text>
          <View style={styles.profileContainer}>
            {userProfile.profileImage ? (
              <Image 
                source={{ uri: userProfile.profileImage }} 
                style={styles.profileImage}
              />
            ) : (
              <View style={styles.profileIcon}>
                <Icon name="person" size={32} color="#003366" />
              </View>
            )}
            <View style={styles.profileDetails}>
              <Text style={styles.profileName}>{userProfile.fullName || 'User'}</Text>
              {userProfile.phone && (
                <Text style={styles.profilePhone}>{userProfile.phone}</Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Mechanic Info Section */}
      {mechanic && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mechanic Being Reported</Text>
          <View style={styles.mechanicInfo}>
            {mechanic.profileImage ? (
              <Image 
                source={{ uri: mechanic.profileImage }} 
                style={styles.mechanicImage}
              />
            ) : mechanic.userId?.profileImage ? (
              <Image 
                source={{ uri: mechanic.userId.profileImage }} 
                style={styles.mechanicImage}
              />
            ) : (
              <View style={styles.mechanicIcon}>
                <Icon name="car-repair" size={32} color="#003366" />
              </View>
            )}
            <View style={styles.mechanicDetails}>
              <Text style={styles.mechanicName}>
                {mechanic.businessName || mechanic.name || mechanic.userId?.fullName || mechanic.fullName || 'Mechanic'}
              </Text>
              <Text style={styles.mechanicRating}>
                <Icon name="star" size={16} color="#FFD700" />
                {mechanic.rating || mechanic.userId?.rating || '4.5'}
              </Text>
              {mechanic.specialization && (
                <Text style={styles.mechanicSpecialization}>
                  {mechanic.specialization}
                </Text>
              )}
            </View>
          </View>
        </View>
      )}

      <View style={styles.header}>
        <Text style={styles.title}>Service Report</Text>
        <Text style={styles.subtitle}>
          Please provide details about your experience with this mechanic
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Issue Type *</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Enter the type of issue (e.g., Poor Service, Overcharging, etc.)"
          placeholderTextColor="#999"
          value={report.issueType}
          onChangeText={(text) => setReport(prev => ({ ...prev, issueType: text }))}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Description *</Text>
        <TextInput
          style={[styles.textInput, styles.multilineInput]}
          multiline
          numberOfLines={5}
          placeholder="Describe the issue in detail. Include dates, times, and specific details about what happened..."
          placeholderTextColor="#999"
          value={report.description}
          onChangeText={(text) => setReport(prev => ({ ...prev, description: text }))}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Service Rating *</Text>
        <View style={styles.ratingContainer}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity 
              key={star} 
              onPress={() => setReport(prev => ({ ...prev, rating: star }))}
              activeOpacity={0.7}
              disabled={submitting}
            >
              <Ionicons
                name={star <= report.rating ? 'star' : 'star-outline'}
                size={32}
                color={star <= report.rating ? '#003366' : '#CCCCCC'}
              />
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.ratingHelpText}>
          1 = Very Poor, 5 = Excellent
        </Text>
      </View>

      <TouchableOpacity 
        style={[styles.submitButton, !formValid && styles.disabledButton]} 
        onPress={handleSubmitReport}
        disabled={!formValid || submitting}
        activeOpacity={0.8}
      >
        {submitting ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.submitButtonText}>Submit Report</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.noteText}>
        Note: Your report will be reviewed by our admin team. You may be contacted for additional information.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  contentContainer: {
    padding: 15,
    paddingBottom: 30,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#003366',
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#003366',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
    textAlign: 'center',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 10,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e6f2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  profilePhone: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  mechanicInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mechanicIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e6f2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  mechanicImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  mechanicDetails: {
    flex: 1,
  },
  mechanicName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  mechanicRating: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  mechanicSpecialization: {
    fontSize: 14,
    color: '#64748B',
    fontStyle: 'italic',
    marginTop: 2,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 5,
    padding: 12,
    color: '#333',
    fontSize: 16,
  },
  multilineInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
  },
  ratingHelpText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 5,
  },
  submitButton: {
    backgroundColor: '#003366',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginVertical: 10,
    elevation: 2,
  },
  disabledButton: {
    backgroundColor: '#CCCCCC',
    opacity: 0.6,
  },
  submitButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },
  noteText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
    fontStyle: 'italic',
  },
});

export default ReportScreen;