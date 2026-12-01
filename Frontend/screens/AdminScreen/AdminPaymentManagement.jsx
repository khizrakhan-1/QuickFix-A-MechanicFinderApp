import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  StatusBar
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

const AdminPaymentManagement = ({ navigation }) => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

   // for getting the payment from backend
  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/payments");
        const data = await response.json();
        setPayments(data);
        setLoading(false);
      } catch (error) {
        Alert.alert("Error", "Failed to load payments");
        setLoading(false);
      }
    };

    fetchPayments();
  }, []);

  const processPayment = async (paymentId) => {
    setProcessing(paymentId);
    try {
      const response = await fetch(`http://localhost:5000/api/payments/process/${paymentId}`, {
        method: "POST",
      });
      const result = await response.json();

      if (result.error) {
        Alert.alert("Error", result.error);
      } else {
        setPayments(prev =>
          prev.map(p => p._id === paymentId ? { ...p, status: "processed" } : p)
        );
        Alert.alert("Success", "Payment processed successfully!");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to process payment");
    } finally {
      setProcessing(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#F59E0B';
      case 'processed': return '#10B981';
      case 'failed': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return 'time-outline';
      case 'processed': return 'checkmark-circle-outline';
      case 'failed': return 'close-circle-outline';
      default: return 'help-circle-outline';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#002244" />
        <Text style={styles.loadingText}>Loading payments...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Payment Management</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Ionicons name="cash-outline" size={24} color="#002244" />
            <Text style={styles.summaryNumber}>${payments.reduce((sum, p) => sum + parseFloat(p.totalAmount), 0).toFixed(2)}</Text>
            <Text style={styles.summaryLabel}>Total Revenue</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="business-outline" size={24} color="#002244" />
            <Text style={styles.summaryNumber}>${payments.reduce((sum, p) => sum + parseFloat(p.adminCommission), 0).toFixed(2)}</Text>
            <Text style={styles.summaryLabel}>Admin Commission</Text>
          </View>
        </View>

        {/* Payments List */}
        <View style={styles.paymentsContainer}>
          <Text style={styles.sectionTitle}>Pending Payments</Text>
          {payments
            .filter(payment => payment.status === 'pending')
            .map(payment => (
              <View key={payment.id} style={styles.paymentCard}>
                <View style={styles.paymentHeader}>
                  <View>
                    <Text style={styles.mechanicName}>{payment.mechanicName}</Text>
                    <Text style={styles.serviceText}>{payment.service}</Text>
                    <Text style={styles.customerText}>Customer: {payment.customerName}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(payment.status) }]}>
                    <Ionicons name={getStatusIcon(payment.status)} size={16} color="white" />
                    <Text style={styles.statusText}>{payment.status}</Text>
                  </View>
                </View>

                <View style={styles.amountContainer}>
                  <View style={styles.amountRow}>
                    <Text style={styles.amountLabel}>Total Amount:</Text>
                    <Text style={styles.amountValue}>${payment.totalAmount}</Text>
                  </View>
                  <View style={styles.amountRow}>
                    <Text style={styles.amountLabel}>Admin Commission (2%):</Text>
                    <Text style={[styles.amountValue, styles.commissionText]}>-${payment.adminCommission}</Text>
                  </View>
                  <View style={styles.amountRow}>
                    <Text style={styles.amountLabel}>Mechanic Receives:</Text>
                    <Text style={[styles.amountValue, styles.mechanicAmount]}>${payment.mechanicAmount}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.processButton}
                  onPress={() => processPayment(payment.id)}
                  disabled={processing === payment.id}
                >
                  {processing === payment.id ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                      <Text style={styles.processButtonText}>Process Payment</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ))}

          {/* Processed Payments */}
          <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Processed Payments</Text>
          {payments
            .filter(payment => payment.status === 'processed')
            .map(payment => (
              <View key={payment.id} style={[styles.paymentCard, styles.processedCard]}>
                <View style={styles.paymentHeader}>
                  <View>
                    <Text style={styles.mechanicName}>{payment.mechanicName}</Text>
                    <Text style={styles.serviceText}>{payment.service}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(payment.status) }]}>
                    <Ionicons name={getStatusIcon(payment.status)} size={16} color="white" />
                    <Text style={styles.statusText}>{payment.status}</Text>
                  </View>
                </View>
                <View style={styles.amountContainer}>
                  <Text style={styles.transactionId}>Transaction: {payment.transactionId}</Text>
                  <Text style={styles.dateText}>Processed on: {payment.date}</Text>
                </View>
              </View>
            ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 6,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  summaryNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#002244',
    marginVertical: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  paymentsContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 16,
  },
  paymentCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  processedCard: {
    opacity: 0.8,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  mechanicName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  serviceText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  customerText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 16,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  amountContainer: {
    marginBottom: 12,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  amountLabel: {
    fontSize: 14,
    color: '#64748B',
  },
  amountValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  commissionText: {
    color: '#EF4444',
  },
  mechanicAmount: {
    color: '#10B981',
    fontSize: 16,
  },
  transactionId: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  processButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#002244',
    padding: 12,
    borderRadius: 8,
  },
  processButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default AdminPaymentManagement;