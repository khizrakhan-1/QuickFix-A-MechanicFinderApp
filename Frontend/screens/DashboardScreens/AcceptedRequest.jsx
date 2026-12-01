import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { mechanicAPI } from '../../services/ApiService';

const AcceptedRequest = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { request } = route.params;
  const [status, setStatus] = useState(request.status || 'accepted');
  const [loading, setLoading] = useState(false);

  const updateRequestStatus = async (newStatus) => {
    setLoading(true);
    try {
      let response;
      
      if (newStatus === 'completed') {
        response = await mechanicAPI.completeRequest(request._id);
      } else if (newStatus === 'cancelled') {
        response = await mechanicAPI.cancelRequest(request._id);
      }

      if (response.data.success) {
        setStatus(newStatus);
        Alert.alert("Success", `Request ${newStatus} successfully!`);
        
        // Navigate back after a short delay
        setTimeout(() => {
          navigation.navigate('MechanicServiceHistory');
        }, 1000);
      } else {
        Alert.alert("Error", response.data.message || `Failed to update request status to ${newStatus}`);
      }
    } catch (error) {
      console.error('Update status error:', error);
      Alert.alert("Error", error.response?.data?.message || "Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      "Cancel Request",
      "Are you sure you want to cancel this request?",
      [
        { text: "No", style: "cancel" },
        { text: "Yes", onPress: () => updateRequestStatus('cancelled') }
      ]
    );
  };

  const handleComplete = () => {
    Alert.alert(
      "Mark as Completed",
      "Are you sure you want to mark this request as completed?",
      [
        { text: "No", style: "cancel" },
        { text: "Yes", onPress: () => updateRequestStatus('completed') }
      ]
    );
  };

    const getStatusColor = (status) => {
        switch (status) {
            case 'accepted': return '#10B981';
            case 'completed': return '#10B981';
            case 'rejected': return '#EF4444';
            case 'cancelled': return '#EF4444';
            case 'pending': return '#F59E0B';
            default: return '#6B7280';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'accepted': return 'checkmark-circle';
            case 'completed': return 'checkmark-circle';
            case 'rejected': return 'close-circle';
            case 'cancelled': return 'close-circle';
            case 'pending': return 'time';
            default: return 'help-circle';
        }
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            {/* <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.title}>Accepted Request</Text>
                <View style={styles.headerRight} />
            </View> */}

            <ScrollView contentContainerStyle={styles.content}>
                {/* Customer Info */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Customer Information</Text>
                    <View style={styles.customerInfo}>
                        {request.customerImage ? (
                            <Image source={{ uri: request.customerImage }} style={styles.customerImage} />
                        ) : (
                            <View style={[styles.customerImage, styles.customerImagePlaceholder]}>
                                <Ionicons name="person" size={30} color="#64748B" />
                            </View>
                        )}
                        <View style={styles.customerDetails}>
                            <Text style={styles.customerName}>{request.customerName || 'Customer'}</Text>
                            <Text style={styles.vehicle}>{request.vehicle || 'Vehicle not specified'}</Text>
                            <Text style={styles.location}>{request.location || 'Location not specified'}</Text>
                        </View>
                    </View>
                </View>

                {/* Service Details */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Service Details</Text>
                    <Text style={styles.service}>{request.service || 'Service not specified'}</Text>
                    {request.serviceDetails && (
                        <Text style={styles.serviceDescription}>{request.serviceDetails}</Text>
                    )}
                </View>

                {/* Date & Time */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Date & Time</Text>
                    <View style={styles.metaItem}>
                        <Ionicons name="calendar" size={20} color="#64748B" />
                        <Text style={styles.metaText}>
                            {request.date ? `${request.date} at ${request.time || ''}` : 'Date not specified'}
                        </Text>
                    </View>
                </View>

                {/* Status */}
                {/* <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Current Status</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(status) }]}>
                        <Ionicons name={getStatusIcon(status)} size={16} color="#FFFFFF" />
                        <Text style={styles.statusText}>{status}</Text>
                    </View>
                </View> */}

                {/* Action Buttons */}
                {status === 'accepted' && (
                    <View style={styles.actionButtons}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.cancelButton]}
                            onPress={handleCancel}
                            disabled={loading}
                        >
                            <Ionicons name="close-circle" size={20} color="#fff" />
                            <Text style={styles.actionButtonText}>
                                {loading ? 'Processing...' : 'Cancel Request'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.completeButton]}
                            onPress={handleComplete}
                            disabled={loading}
                        >
                            <Ionicons name="checkmark-done" size={20} color="#fff" />
                            <Text style={styles.actionButtonText}>
                                {loading ? 'Processing...' : 'Mark as Completed'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </View>
    );
};
    // Your styles remain the same
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F1F5F9"
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        padding: 10,
        backgroundColor: "#003366",
    },
    backButton: {
        padding: 4
    },
    title: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#FFFFFF"
    },
    headerRight: {
        width: 32
    },
    content: {
        padding: 16,
    },
    section: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#002244',
        marginBottom: 12,
    },
    customerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    customerImage: {
        width: 60,
        height: 60,
        borderRadius: 30,
        marginRight: 16,
    },
    customerImagePlaceholder: {
        backgroundColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerDetails: {
        flex: 1,
    },
    customerName: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1E293B',
        marginBottom: 4,
    },
    vehicle: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 2,
    },
    location: {
        fontSize: 14,
        color: '#64748B',
    },
    service: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1E293B',
        marginBottom: 8,
    },
    serviceDescription: {
        fontSize: 14,
        color: '#64748B',
        lineHeight: 20,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    metaText: {
        fontSize: 14,
        color: '#64748B',
        marginLeft: 8,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    statusText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 6,
        textTransform: 'capitalize',
    },
    actionButtons: {
        marginTop: 16,
    },
    actionButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        borderRadius: 8,
        marginBottom: 12,
    },
    cancelButton: {
        backgroundColor: "#ab1d1dff"
    },
    completeButton: {
        backgroundColor: "#0a8059ff"
    },
    actionButtonText: {
        marginLeft: 8,
        color: "#FFFFFF",
        fontWeight: "600",
        fontSize: 16,
    },
});

export default AcceptedRequest;