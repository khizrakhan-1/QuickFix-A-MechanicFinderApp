import React, { useState, useContext, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  SafeAreaView, TextInput, Modal, Pressable, Alert,
  ActivityIndicator
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useCustomer } from '../../context/CustomerContext';
import { useAuth } from '../../context/AuthContext';

const COLORS = {
  primary: '#003366',
  secondary: '#f8f9fa',
  white: '#fff',
  black: '#000',
  text: '#333',
  subText: '#555',
  border: '#ddd',
  error: '#ff4444',
  rating: '#FFD700',
  shadow: 'rgba(0,0,0,0.1)',
  overlay: 'rgba(0,0,0,0.5)',
  background: '#f9f9f9',
  starInactive: '#ccc',
};

const SIZES = {
  padding: 20,
  margin: 20,
  borderRadius: 12,
  inputBorderRadius: 8,
  buttonBorderRadius: 8,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
  starSize: 40,
  iconSize: 60,
};

const StarRating = ({ rating, onRatingChange, size = SIZES.starSize, disabled = false }) => {
  return (
    <View style={styles.starContainer}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity
          key={star}
          onPress={() => !disabled && onRatingChange(star)}
          activeOpacity={0.7}
          disabled={disabled}
        >
          <Icon
            name={star <= rating ? 'star' : 'star-border'}
            size={size}
            color={star <= rating ? COLORS.rating : COLORS.starInactive}
            style={styles.star}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
};

const FeedbacksScreen = ({ route, navigation }) => {
  const { mechanicId, serviceRequestId, mechanicName } = route.params || {};
  const { user } = useAuth();
  const { submitFeedback, loading, error, clearError } = useCustomer();
  
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [showThankYou, setShowThankYou] = useState(false);
  const [errors, setErrors] = useState({});
  const [hasSubmitted, setHasSubmitted] = useState(false);

  useEffect(() => {
    if (error) {
      Alert.alert('Error', error);
      clearError();
    }
  }, [error, clearError]);

  const handleSubmit = async () => {
    const newErrors = {};
    
    if (rating === 0) {
      newErrors.rating = 'Please provide a rating';
    }
    
    if (comment.trim() === '') {
      newErrors.comment = 'Please enter your feedback';
    }
    
    if (!mechanicId) {
      newErrors.general = 'Mechanic information is missing';
    }
    
    if (!serviceRequestId) {
      newErrors.general = 'Service request information is missing';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setErrors({});
    
    try {
      await submitFeedback({
        mechanicId,
        serviceRequestId,
        rating,
        comment: comment.trim()
      });
      
      setShowThankYou(true);
      setHasSubmitted(true);
      
    } catch (error) {
      Alert.alert('Error', 'Failed to submit feedback. Please try again.');
    }
  };

  if (!mechanicId || !serviceRequestId) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Icon name="error" size={50} color={COLORS.error} />
          <Text style={styles.errorText}>
            {!mechanicId ? 'Mechanic information is required' : 'Service request information is required'} to submit feedback
          </Text>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (hasSubmitted) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.secondary }]}>
        <View style={styles.successContainer}>
          <Icon name="check-circle" size={80} color={COLORS.primary} />
          <Text style={styles.successTitle}>Thank You!</Text>
          <Text style={styles.successText}>
            Your feedback has been submitted successfully.
          </Text>
          <TouchableOpacity 
            style={styles.successButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.successButtonText}>Return to Bookings</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.secondary }]}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={[styles.card, { 
          backgroundColor: COLORS.white,
          borderRadius: SIZES.borderRadius,
          margin: SIZES.margin,
          shadowColor: COLORS.black,
          shadowOffset: SIZES.shadowOffset,
          shadowOpacity: 0.1,
          shadowRadius: SIZES.shadowRadius,
          elevation: SIZES.elevation,
        }]}>
          
          {mechanicName && (
            <View style={styles.mechanicInfo}>
              <Text style={styles.mechanicLabel}>Feedback for:</Text>
              <Text style={styles.mechanicName}>{mechanicName}</Text>
            </View>
          )}
          
          <Text style={[styles.cardTitle, { color: COLORS.text }]}>
            How was your service experience?
          </Text>
          
          <View style={styles.ratingContainer}>
            <StarRating
              rating={rating}
              onRatingChange={setRating}
            />
            {errors.rating && <Text style={styles.errorText}>{errors.rating}</Text>}
          </View>
          
          <View style={styles.commentContainer}>
            <Text style={[styles.label, { color: COLORS.subText }]}>
              Your Feedback (Required)
            </Text>
            <TextInput
              style={[
                styles.input, 
                { 
                  borderColor: COLORS.border,
                  borderRadius: SIZES.inputBorderRadius,
                  backgroundColor: COLORS.background,
                },
                errors.comment && styles.inputError
              ]}
              multiline
              numberOfLines={5}
              placeholder="Tell us about your experience with the service... What did you like? What could be improved?"
              value={comment}
              onChangeText={setComment}
              editable={!loading}
            />
            {errors.comment && <Text style={styles.errorText}>{errors.comment}</Text>}
          </View>
          
          {errors.general && (
            <Text style={[styles.errorText, styles.generalError]}>
              {errors.general}
            </Text>
          )}
          
          <TouchableOpacity 
            style={[
              styles.submitButton,
              {
                backgroundColor: COLORS.primary,
                borderRadius: SIZES.buttonBorderRadius,
                opacity: loading ? 0.7 : 1
              }
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.submitButtonText}>
                Submit Feedback
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        transparent={true}
        visible={showThankYou}
        onRequestClose={() => setShowThankYou(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: COLORS.overlay }]}>
          <View style={[
            styles.modalContainer,
            {
              backgroundColor: COLORS.white,
              borderRadius: SIZES.borderRadius,
            }
          ]}>
            <Icon name="check-circle" size={SIZES.iconSize} color={COLORS.primary} />
            <Text style={[styles.modalTitle, { color: COLORS.text }]}>Thank You!</Text>
            <Text style={[styles.modalText, { color: COLORS.subText }]}>
              Your feedback has been submitted successfully.
            </Text>
            <Pressable
              style={[
                styles.modalButton,
                {
                  backgroundColor: COLORS.primary,
                  borderRadius: SIZES.buttonBorderRadius,
                }
              ]}
              onPress={() => {
                setShowThankYou(false);
                navigation.goBack();
              }}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    paddingBottom: 30,
  },
  card: {
    padding: 20,
  },
  mechanicInfo: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  mechanicLabel: {
    fontSize: 14,
    color: COLORS.subText,
    marginBottom: 5,
  },
  mechanicName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  ratingContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },
  starContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  star: {
    marginHorizontal: 5,
  },
  commentContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    padding: 15,
    fontSize: 16,
    textAlignVertical: 'top',
    minHeight: 120,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 14,
    marginTop: 5,
  },
  generalError: {
    textAlign: 'center',
    marginBottom: 15,
  },
  submitButton: {
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '80%',
    padding: 25,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginVertical: 10,
  },
  modalText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
  },
  modalButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: COLORS.white,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginVertical: 15,
  },
  successText: {
    fontSize: 16,
    textAlign: 'center',
    color: COLORS.subText,
    marginBottom: 30,
  },
  successButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  successButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    marginTop: 20,
  },
  backButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default FeedbacksScreen;