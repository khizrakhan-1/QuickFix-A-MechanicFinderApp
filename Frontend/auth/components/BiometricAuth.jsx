import React from 'react';
import { TouchableOpacity, Text, StyleSheet, Platform } from 'react-native';
import ReactNativeBiometrics from 'react-native-biometrics';
import Icon from 'react-native-vector-icons/MaterialIcons';

const rnBiometrics = new ReactNativeBiometrics();

const BiometricAuth = ({ 
  onSuccess, 
  onError,
  buttonStyle,
  textStyle,
  iconSize = 24,
  iconColor = '#003366'
}) => {
  const handleBiometricAuth = async () => {
    try {
      const { available } = await rnBiometrics.isSensorAvailable();
      if (!available) {
        onError?.('Biometric authentication not available');
        return;
      }

      const { success } = await rnBiometrics.simplePrompt({
        promptMessage: 'Authenticate to login',
        cancelButtonText: 'Cancel'
      });

      if (success) {
        onSuccess?.();
      }
    } catch (error) {
      onError?.(error.message || 'Biometric authentication failed');
    }
  };

  return (
    <TouchableOpacity 
      onPress={handleBiometricAuth}
      style={[styles.container, buttonStyle]}
    >
      <Icon 
        name={Platform.OS === 'ios' ? 'face' : 'fingerprint'} 
        size={iconSize} 
        color={iconColor} 
      />
      <Text style={[styles.text, textStyle]}>
        {Platform.OS === 'ios' ? 'Use Face ID' : 'Use Fingerprint'}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  text: {
    marginLeft: 8,
    color: '#003366',
    fontWeight: '500',
  }
});

export default BiometricAuth;