import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Alert, ActivityIndicator
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useStripe, CardField } from '@stripe/stripe-react-native';
import { paymentAPI } from '../../services/ApiService';

const CURRENCY = 'usd';

const PaymentScreen = ({ navigation, route = {} }) => {
  const { confirmPayment } = useStripe();

  // Values from route
  const amount = route.params?.amount;
  const mechanicId = route.params?.mechanicId;
  const mechanicName = route.params?.mechanicName;
  const customerName = route.params?.customerName;
  const service = route.params?.service;
  const mechanicAccountId = route.params?.mechanicAccountId;

 const formattedAmount = useMemo(() => {
  return amount?.toLocaleString('en-US', {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: 2
  }) || "$0.00";
}, [amount]);

  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardDetails, setCardDetails] = useState({});

  const handlePayment = async () => {
    if (paymentMethod === 'cash') {
      try {
        setIsProcessing(true);
        await paymentAPI.createCODPayment({
          mechanicId,
          mechanicName,
          customerName,
          service,
          totalAmount: amount
        });
        Alert.alert(
          'Order Confirmed',
          `Cash payment of ${formattedAmount} recorded successfully.`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } catch (err) {
        Alert.alert("Payment Error", err.message);
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    // Online payment
    if (!cardDetails?.complete) {
      Alert.alert("Invalid Card", "Please fill in all card details correctly.");
      return;
    }

    try {
      setIsProcessing(true);

      // 1️⃣ Create PaymentIntent on backend
      const response = await paymentAPI.createPaymentIntent({
        totalAmount: amount,
        currency: CURRENCY,
        mechanicId,
        mechanicName,
        customerName,
        service,
        mechanicAccountId
      });

      const { clientSecret, error } = response.data;
      if (error) throw new Error(error);

      // 2️⃣ Confirm payment with Stripe
      const { paymentIntent, error: confirmError } = await confirmPayment(clientSecret, {
        type: 'Card',
        billingDetails: { name: customerName }
      });

      if (confirmError) {
        Alert.alert("Payment Failed", confirmError.message);
      } else if (paymentIntent) {
        // ✅ Mark payment as successful in DB
        await paymentAPI.updatePaymentStatus(paymentId, "successful");

        Alert.alert(
          "Payment Successful",
          `Your payment of ${formattedAmount} succeeded.`,
          [{ text: "OK", onPress: () => navigation.goBack() }]
        );
      }

    } catch (err) {
      Alert.alert("Payment Error", err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContainer}>
      <View style={styles.totalContainer}>
        <Text style={styles.totalText}>Total Amount</Text>
        <Text style={styles.amount}>{formattedAmount}</Text>
      </View>

      <Text style={styles.sectionTitle}>Choose Payment Method</Text>

      <View style={styles.paymentOptions}>
        {/* Cash Option */}
        <TouchableOpacity
          style={[styles.option, paymentMethod === 'cash' && styles.selectedOption]}
          onPress={() => setPaymentMethod('cash')}
          disabled={isProcessing}
        >
          <View style={styles.optionContent}>
            <FontAwesome name="money" size={24} color={paymentMethod === 'cash' ? '#4CAF50' : '#666'} />
            <Text style={[styles.optionText, paymentMethod === 'cash' && styles.selectedOptionText]}>
              Cash on Service
            </Text>
          </View>
          {paymentMethod === 'cash' && <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />}
        </TouchableOpacity>

        {/* Online Option */}
        <TouchableOpacity
          style={[styles.option, paymentMethod === 'online' && styles.selectedOption]}
          onPress={() => setPaymentMethod('online')}
          disabled={isProcessing}
        >
          <View style={styles.optionContent}>
            <FontAwesome name="credit-card" size={24} color={paymentMethod === 'online' ? '#3F51B5' : '#666'} />
            <Text style={[styles.optionText, paymentMethod === 'online' && styles.selectedOptionText]}>
              Credit/Debit Card
            </Text>
          </View>
          {paymentMethod === 'online' && <Ionicons name="checkmark-circle" size={24} color="#3F51B5" />}
        </TouchableOpacity>
      </View>

      {/* CardField for online payment */}
      {paymentMethod === 'online' && (
        <CardField
          postalCodeEnabled={true}
          placeholder={{
            number: 'Card Number',       // shows as hint
            expiration: 'MM/YY',
            cvc: 'CVC',
            postalCode: 'ZIP'
          }}
          cardStyle={{
            backgroundColor: '#FFFFFF',
            textColor: '#000000',
            borderWidth: 1,
            borderColor: '#ccc',
            borderRadius: 8,
            placeholderColor: '#888888', // light gray hint
          }}
          style={{ width: '100%', height: 50, marginBottom: 20 }}
          onCardChange={card => setCardDetails(card)}
        />
      )}

      {/* Pay Button */}
      <TouchableOpacity
        style={[styles.payButton, isProcessing && styles.processingButton]}
        onPress={handlePayment}
        disabled={isProcessing || (paymentMethod === 'online' && !cardDetails?.complete)}
      >
        {isProcessing ? (
          <View style={styles.buttonContent}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.payButtonText}>Processing...</Text>
          </View>
        ) : (
          <Text style={styles.payButtonText}>
            {paymentMethod === 'cash' ? `Confirm Order` : `Pay ${formattedAmount}`}
          </Text>
        )}
      </TouchableOpacity>

      <View style={styles.securityInfo}>
        <Ionicons name="lock-closed" size={16} color="#4CAF50" />
        <Text style={styles.securityText}>Secure payment processed via Stripe</Text>
      </View>
    </ScrollView>
  );
};

export default PaymentScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  scrollContainer: { padding: 20 },
  totalContainer: { marginBottom: 20, alignItems: "center" },
  totalText: { fontSize: 16, color: "#666" },
  amount: { fontSize: 24, fontWeight: "bold", color: "#000" },
  sectionTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  paymentOptions: { marginBottom: 20 },
  option: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 15,
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 10,
    borderColor: "#ccc",
  },
  selectedOption: { borderColor: "#3F51B5", backgroundColor: "#E8EAF6" },
  optionContent: { flexDirection: "row", alignItems: "center", gap: 10 },
  optionText: { fontSize: 16, color: "#333" },
  selectedOptionText: { fontWeight: "bold", color: "#3F51B5" },
  payButton: {
    backgroundColor: "#3F51B5",
    padding: 15,
    borderRadius: 10,
    alignItems: "center"
  },
  processingButton: { opacity: 0.7 },
  payButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  buttonContent: { flexDirection: "row", alignItems: "center", gap: 10 },
  securityInfo: { marginTop: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  securityText: { fontSize: 14, color: "#4CAF50" }
});


