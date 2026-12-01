import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const PasswordStrengthMeter = ({ password = '' }) => {
  const calculateStrength = () => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return strength;
  };

  const strength = calculateStrength();
  const strengthLabels = ['Very Weak', 'Weak', 'Good', 'Strong', 'Very Strong'];
  const strengthColors = ['#ff4444', '#ffbb33', '#ffbb33', '#00C851', '#00C851'];

  return (
    <View style={styles.container}>
      <View style={styles.meter}>
        {[1, 2, 3, 4, 5].map((level) => (
          <View
            key={level}
            style={[
              styles.bar,
              level <= strength && { backgroundColor: strengthColors[strength - 1] }
            ]}
          />
        ))}
      </View>
      {password.length > 0 && (
        <Text style={styles.text}>
          Strength: {strengthLabels[strength - 1] || 'None'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 8
  },
  meter: {
    flexDirection: 'row',
    height: 4,
    backgroundColor: '#eee',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 5
  },
  bar: {
    flex: 1,
    marginRight: 2,
    backgroundColor: '#eee'
  },
  text: {
    fontSize: 12,
    color: '#666'
  }
});

export default PasswordStrengthMeter;