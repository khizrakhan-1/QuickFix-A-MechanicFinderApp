import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import ChatScreen from './ChatScreen';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

const Stack = createStackNavigator();

const ChatSelectionScreen = ({ navigation, route }) => {
  const { mechanicId, mechanicName, mechanicImage } = route.params || {};

  // If coming from mechanic selection, go directly to chat
  React.useEffect(() => {
    if (mechanicId) {
      navigation.navigate('ChatScreen', {
        currentUserType: 'customer',
        mechanicId,
        mechanicName,
        mechanicImage
      });
    }
  }, [mechanicId]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>QuickFix Chat</Text>
      <Text style={styles.subtitle}>Select a mechanic to chat with</Text>
      
      {/* Would normally list available mechanics here */}
      <Text style={styles.infoText}>
        Please select a mechanic from the dashboard to start chatting
      </Text>
    </View>
  );
};

export default function ChatNavigation() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false, // This removes the header completely
      }}
    >
      <Stack.Screen 
        name="ChatSelection" 
        component={ChatSelectionScreen} 
      />
      <Stack.Screen 
        name="ChatScreen" 
        component={ChatScreen}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  infoText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginHorizontal: 20,
    lineHeight: 24,
  },
});