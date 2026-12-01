// WithdrawFunds.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MechanicAPI } from '../../services/ApiService';
import { useAuth } from '../../context/AuthContext';

const WithdrawFunds = () => {
  const { user } = useAuth(); // user._id comes from AuthContext
  const [mechanic, setMechanic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');

  // ✅ Fetch mechanic profile from backend (wallet, stripeAccountId etc.)
  const fetchMechanic = async () => {
    try {
      const res = await MechanicAPI.get(`/api/mechanics/${user._id}`);
      setMechanic(res.data);
    } catch (err) {
      console.log('Error fetching mechanic profile:', err);
      Alert.alert('Error', 'Unable to load mechanic profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMechanic();
  }, []);

  // ✅ Start Stripe onboarding (backend decides everything)
  const handleConnectStripe = async () => {
    try {
      const res = await MechanicAPI.post('/api/mechanics/stripe/create-account', {
        mechanicId: user._id,
      });

      const { accountId } = res.data;

      const linkRes = await MechanicAPI.post('/api/mechanics/stripe/onboarding-link', {
        accountId,
      });

      const onboardingUrl = linkRes.data.url;

      // Stripe recommends opening in external browser
      Linking.openURL(onboardingUrl);
    } catch (err) {
      console.log('Error connecting Stripe:', err);
      Alert.alert('Error', 'Unable to start Stripe onboarding. Try again.');
    }
  };

  // ✅ Withdraw funds
  const handleWithdraw = async () => {
    if (!amount) return Alert.alert('Enter an amount');
    try {
      const res = await MechanicAPI.post('/api/mechanics/stripe/withdraw', {
        mechanicId: user._id,
        amount: parseInt(amount, 10) * 100, // backend expects cents
      });
      Alert.alert('Success', `Payout initiated: ${res.data.payout.id}`);

      // refresh mechanic profile after withdrawal
      fetchMechanic();
      setAmount('');
    } catch (err) {
      console.log('Withdraw error:', err);
      Alert.alert('Error', err.response?.data?.error || 'Withdrawal failed');
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#003366" />
      </View>
    );
  }

  if (!mechanic) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Could not load mechanic profile.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!mechanic.stripeAccountId ? (
        <>
          <Text style={styles.infoText}>
            To withdraw funds, you need to connect your bank account through
            Stripe. Tap below to open the secure onboarding flow.
            {"\n\n"}
            After finishing onboarding in your browser, please return to the
            QuickFix app and re-open this screen to continue.
          </Text>
          <TouchableOpacity style={styles.connectBtn} onPress={handleConnectStripe}>
            <Text style={styles.btnText}>Connect Stripe Account</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.balanceText}>
            Available Balance: ${mechanic.walletBalance || 0}
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Enter amount"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />
          <TouchableOpacity style={styles.withdrawBtn} onPress={handleWithdraw}>
            <Text style={styles.btnText}>Withdraw</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  infoText: { fontSize: 16, marginBottom: 20, color: '#1E293B' },
  errorText: { fontSize: 16, color: 'red' },
  connectBtn: {
    backgroundColor: '#003366',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  withdrawBtn: {
    backgroundColor: '#0066cc',
    padding: 15,
    borderRadius: 8,
    marginTop: 15,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '600' },
  balanceText: { fontSize: 18, fontWeight: '600', marginBottom: 15 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 6,
    marginBottom: 15,
  },
});

export default WithdrawFunds;
