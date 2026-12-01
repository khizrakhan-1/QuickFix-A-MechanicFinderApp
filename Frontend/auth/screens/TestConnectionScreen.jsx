// screens/TestConnectionScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { generateDeviceId, testBackendConnection, authAPI } from '../../services/ApiService';

const TestConnectionScreen = () => {
  const [deviceId, setDeviceId] = useState('');
  const [testResults, setTestResults] = useState(null);
  const [loading, setLoading] = useState(false);

  // Generate device ID on component mount
  useEffect(() => {
    const getDeviceId = async () => {
      const id = await generateDeviceId();
      setDeviceId(id);
    };
    getDeviceId();
  }, []);

  const testConnection = async () => {
    setLoading(true);
    try {
      const results = await testBackendConnection();
      setTestResults(results);
      
      if (results.success) {
        Alert.alert('✅ Success', 'Connected to backend successfully!');
      } else {
        Alert.alert('❌ Error', results.message);
      }
    } catch (error) {
      Alert.alert('❌ Connection Failed', error.message);
    }
    setLoading(false);
  };

  const testAuthEndpoint = async () => {
    setLoading(true);
    try {
      const response = await authAPI.checkEmail('test@example.com');
      Alert.alert('✅ Auth API Working', JSON.stringify(response.data, null, 2));
    } catch (error) {
      Alert.alert('❌ Auth API Failed', error.message);
    }
    setLoading(false);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Connection Test</Text>
      
      <Text style={styles.info}>Device ID: {deviceId}</Text>
      
      <TouchableOpacity 
        style={styles.button}
        onPress={testConnection}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Testing...' : 'Test Backend Connection'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.button}
        onPress={testAuthEndpoint}
        disabled={loading}
      >
        <Text style={styles.buttonText}>Test Auth Endpoint</Text>
      </TouchableOpacity>

      {testResults && (
        <View style={styles.results}>
          <Text style={styles.resultTitle}>Test Results:</Text>
          <Text>Status: {testResults.success ? '✅ SUCCESS' : '❌ FAILED'}</Text>
          <Text>Message: {testResults.message}</Text>
          <Text>Base URL: {testResults.baseUrl}</Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  info: {
    fontSize: 14,
    marginBottom: 20,
    color: '#666',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  results: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#e9ecef',
    borderRadius: 8,
  },
  resultTitle: {
    fontWeight: 'bold',
    marginBottom: 10,
  },
});

export default TestConnectionScreen;