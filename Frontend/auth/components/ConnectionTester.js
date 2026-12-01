// components/ConnectionTester.js
import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { testBackendConnection, testAllEndpoints, API_BASE_URL } from '../services/ApiService';

const ConnectionTester = () => {
  const [testResults, setTestResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detailedResults, setDetailedResults] = useState(null);

  const runConnectionTest = async () => {
    setLoading(true);
    setTestResults(null);
    setDetailedResults(null);
    
    try {
      const results = await testBackendConnection();
      setTestResults(results);
      
      if (results.success) {
        Alert.alert('✅ Connection Successful', `Connected to: ${API_BASE_URL}`);
      } else {
        Alert.alert('❌ Connection Failed', results.message);
      }
    } catch (error) {
      setTestResults({
        success: false,
        message: error.message,
        error: error
      });
      Alert.alert('❌ Test Error', error.message);
    }
    
    setLoading(false);
  };

  const runDetailedTest = async () => {
    setLoading(true);
    setDetailedResults(null);
    
    try {
      const results = await testAllEndpoints();
      setDetailedResults(results);
      
      if (results.success) {
        Alert.alert('✅ All Tests Passed', 'All API endpoints are working correctly');
      } else {
        Alert.alert('⚠️ Some Tests Failed', results.error);
      }
    } catch (error) {
      setDetailedResults({
        success: false,
        error: error.message
      });
      Alert.alert('❌ Detailed Test Error', error.message);
    }
    
    setLoading(false);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>🔗 Backend Connection Tester</Text>
      <Text style={styles.subtitle}>Testing connection to: {API_BASE_URL}</Text>

      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]} 
          onPress={runConnectionTest}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Test Basic Connection</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.secondaryButton]} 
          onPress={runDetailedTest}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Test All Endpoints</Text>
        </TouchableOpacity>
      </View>

      {loading && <Text style={styles.loading}>Testing... Please wait</Text>}

      {testResults && (
        <View style={styles.results}>
          <Text style={styles.resultTitle}>Connection Test Results:</Text>
          <Text style={testResults.success ? styles.success : styles.error}>
            Status: {testResults.success ? '✅ SUCCESS' : '❌ FAILED'}
          </Text>
          <Text>Message: {testResults.message}</Text>
          {testResults.error && (
            <Text>Error: {JSON.stringify(testResults.error, null, 2)}</Text>
          )}
        </View>
      )}

      {detailedResults && (
        <View style={styles.results}>
          <Text style={styles.resultTitle}>Detailed Test Results:</Text>
          <Text style={detailedResults.success ? styles.success : styles.error}>
            Overall: {detailedResults.success ? '✅ SUCCESS' : '❌ FAILED'}
          </Text>
          <Text>Results: {JSON.stringify(detailedResults.results, null, 2)}</Text>
        </View>
      )}

      <View style={styles.troubleshooting}>
        <Text style={styles.troubleTitle}>🔧 Troubleshooting Tips:</Text>
        <Text>• Ensure backend is running on {API_BASE_URL}</Text>
        <Text>• Check if devices are on same network</Text>
        <Text>• Verify firewall isn't blocking port 5000</Text>
        <Text>• For emulators, try: 10.0.2.2 (Android) or localhost (iOS)</Text>
      </View>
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
    marginBottom: 10,
    textAlign: 'center',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
    color: '#666',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  loading: {
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
    fontStyle: 'italic',
  },
  results: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  resultTitle: {
    fontWeight: 'bold',
    marginBottom: 10,
    fontSize: 16,
  },
  success: {
    color: 'green',
    fontWeight: 'bold',
  },
  error: {
    color: 'red',
    fontWeight: 'bold',
  },
  troubleshooting: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  troubleTitle: {
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#856404',
  },
});

export default ConnectionTester;