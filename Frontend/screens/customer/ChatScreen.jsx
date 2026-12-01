import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { format } from 'date-fns';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';

const USER_TYPES = {
  CUSTOMER: 'customer',
  MECHANIC: 'mechanic'
};

const QUICK_REPLIES = {
  [USER_TYPES.MECHANIC]: [
    "I'll diagnose the issue shortly",
    "We have that part in stock",
    "Can you describe the sound?",
    "This usually takes 1-2 hours",
    "Have you checked the fluid levels?",
    "When can you bring it in?",
    "That sounds like a sensor issue",
    "Let me check the service manual"
  ],
  [USER_TYPES.CUSTOMER]: [
    "How much will this cost?",
    "Is this covered under warranty?",
    "What time works for you?",
    "Do I need to bring anything?",
    "How urgent is this repair?",
    "Can you explain the problem?",
    "Thanks for your help!",
    "I'll be there in 30 minutes"
  ]
};

const SERVICE_QUICK_ACTIONS = [
  "Engine light is on",
  "Brakes are squeaking",
  "AC isn't cold",
  "Battery keeps dying",
  "Strange noise when accelerating",
  "Oil change needed",
  "Transmission issues"
];

const ChatScreen = ({ navigation, route }) => {
  const { currentUserType = 'customer', mechanic } = route.params || {};
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef(null);

  // User configuration
  const currentUser = {
    id: currentUserType === USER_TYPES.CUSTOMER ? 'customer1' : mechanic?.id || 'mechanic1',
    name: currentUserType === USER_TYPES.CUSTOMER ? 'You' : mechanic?.name || 'Mechanic',
    type: currentUserType,
    icon: currentUserType === USER_TYPES.CUSTOMER 
      ? 'person-outline' 
      : 'construct-outline'
  };

  const otherUser = {
    id: currentUserType === USER_TYPES.CUSTOMER ? mechanic?.id || 'mechanic1' : 'customer1',
    name: currentUserType === USER_TYPES.CUSTOMER 
      ? mechanic?.name || 'AutoCare Center' 
      : 'Customer',
    icon: currentUserType === USER_TYPES.CUSTOMER 
      ? 'construct-outline'
      : 'person-outline',
    type: currentUserType === USER_TYPES.CUSTOMER ? USER_TYPES.MECHANIC : USER_TYPES.CUSTOMER,
    status: 'Online'
  };

  const chatId = `chat_${[currentUser.id, otherUser.id].sort().join('_')}`;

  // Load messages from storage
  const loadMessages = useCallback(async () => {
    try {
      setIsLoading(true);
      const storedMessages = await AsyncStorage.getItem(chatId);
      
      if (storedMessages) {
        setMessages(JSON.parse(storedMessages));
      } else {
        // Initial message if no history exists
        const initialMessages = [
          {
            id: uuidv4(),
            text: currentUserType === USER_TYPES.CUSTOMER 
              ? `Hi ${otherUser.name}, I need help with my vehicle` 
              : "Hello, how can I assist you today?",
            time: new Date().toISOString(),
            senderId: otherUser.id,
            read: true,
          }
        ];
        setMessages(initialMessages);
        await AsyncStorage.setItem(chatId, JSON.stringify(initialMessages));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load chat history');
    } finally {
      setIsLoading(false);
    }
  }, [chatId, currentUserType, otherUser.name]);

  // Save messages to storage
  const saveMessages = useCallback(async (messagesToSave) => {
    try {
      await AsyncStorage.setItem(chatId, JSON.stringify(messagesToSave));
    } catch (error) {
      console.error('Failed to save messages', error);
    }
  }, [chatId]);

  // Load messages on mount
  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // Save messages when they change
  useEffect(() => {
    if (messages.length > 0 && !isLoading) {
      saveMessages(messages);
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (inputText.trim() === '') return;

    const newMessage = {
      id: uuidv4(),
      text: inputText,
      time: new Date().toISOString(),
      senderId: currentUser.id,
      read: false,
    };

    setMessages(prev => [...prev, newMessage]);
    setInputText('');

    // Auto-scroll to bottom
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    // Simulate typing indicator
    if (currentUserType === USER_TYPES.CUSTOMER) {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        simulateMechanicReply();
      }, 1500 + Math.random() * 2000);
    }
  };

  const simulateMechanicReply = () => {
    const replyMessage = {
      id: uuidv4(),
      text: QUICK_REPLIES[USER_TYPES.MECHANIC][Math.floor(Math.random() * QUICK_REPLIES[USER_TYPES.MECHANIC].length)],
      time: new Date().toISOString(),
      senderId: otherUser.id,
      read: false,
    };
    setMessages(prev => [...prev, replyMessage]);
  };

  const renderMessage = ({ item }) => {
    const isSent = item.senderId === currentUser.id;
    const messageTime = new Date(item.time);
    
    return (
      <View style={[
        styles.messageRow,
        isSent ? styles.sentRow : styles.receivedRow
      ]}>
        {!isSent && (
          <View style={styles.avatar}>
            <Ionicons 
              name={otherUser.icon} 
              size={24} 
              color={isSent ? '#003366' : '#666'} 
            />
          </View>
        )}
        <View style={[
          styles.messageContainer,
          isSent ? styles.sentContainer : styles.receivedContainer
        ]}>
          <Text style={[
            styles.messageText,
            isSent ? styles.sentText : styles.receivedText
          ]}>
            {item.text}
          </Text>
          <View style={styles.timeContainer}>
            <Text style={[
              styles.timeText,
              isSent ? styles.sentTime : styles.receivedTime
            ]}>
              {format(messageTime, 'h:mm a')}
            </Text>
            {isSent && (
              <Ionicons
                name={item.read ? "checkmark-done" : "checkmark"}
                size={16}
                color={item.read ? "#4FC3F7" : "rgba(255,255,255,0.6)"}
                style={styles.readIcon}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderQuickActions = () => {
    if (currentUserType !== USER_TYPES.CUSTOMER) return null;

    return (
      <View style={styles.quickActionsContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickActionsScroll}
        >
          {SERVICE_QUICK_ACTIONS.map((action, index) => (
            <TouchableOpacity
              key={index}
              style={styles.quickActionButton}
              onPress={() => {
                setInputText(action);
                setTimeout(() => {
                  flatListRef.current?.scrollToEnd({ animated: true });
                }, 100);
              }}
            >
              <Text style={styles.quickActionText}>{action}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#003366" />
      
      {/* Chat Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        
        <View style={styles.headerAvatar}>
          <Ionicons 
            name={otherUser.icon} 
            size={24} 
            color="white" 
          />
        </View>
        <View style={styles.userDetails}>
          <Text style={styles.userName}>{otherUser.name}</Text>
          <Text style={styles.userStatus}>
            {isTyping ? 'Typing...' : otherUser.status}
          </Text>
        </View>
        
        <TouchableOpacity 
          style={styles.callButton}
          onPress={() => Alert.alert('Call', `Would you like to call ${otherUser.name}?`)}
        >
          <Ionicons name="call" size={20} color="white" />
        </TouchableOpacity>
      </View>
      
      {/* Chat Messages */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#003366" />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            isTyping ? (
              <View style={[styles.messageRow, styles.receivedRow]}>
                <View style={styles.avatar}>
                  <Ionicons 
                    name={otherUser.icon} 
                    size={24} 
                    color="#666" 
                  />
                </View>
                <View style={[styles.messageContainer, styles.receivedContainer]}>
                  <View style={styles.typingIndicator}>
                    <View style={styles.typingDot} />
                    <View style={styles.typingDot} />
                    <View style={styles.typingDot} />
                  </View>
                </View>
              </View>
            ) : null
          }
        />
      )}
      
      {/* Input Area */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputWrapper}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 85 : 0}
      >
        {renderQuickActions()}
        <View style={styles.inputContainer}>
          <TouchableOpacity 
            style={styles.emojiButton}
            onPress={() => Alert.alert('Emoji Picker', 'Emoji selection would appear here')}
          >
            <Ionicons name="happy-outline" size={24} color="#666" />
          </TouchableOpacity>
          
          {currentUserType === USER_TYPES.MECHANIC && (
            <TouchableOpacity 
              style={styles.attachmentButton}
              onPress={() => Alert.alert('Attachments', 'Service history or estimate would attach here')}
            >
              <Ionicons name="attach" size={24} color="#666" />
            </TouchableOpacity>
          )}
          
          <TextInput
            style={styles.input}
            placeholder={currentUserType === USER_TYPES.CUSTOMER 
              ? "Describe your vehicle issue..." 
              : "Type your response..."}
            placeholderTextColor="#999"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={handleSend}
            multiline
            maxHeight={100}
          />
          
          {inputText ? (
            <TouchableOpacity 
              onPress={handleSend} 
              style={styles.sendButton}
              disabled={isTyping}
            >
              <Ionicons name="send" size={20} color="white" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.voiceButton}
              onPress={() => Alert.alert('Voice Message', 'Voice recording would start here')}
            >
              <Ionicons name="mic-outline" size={24} color="#666" />
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e5e5e5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#003366',
    elevation: 4,
  },
  backButton: {
    padding: 8,
    marginRight: 10,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e0e0e0',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  userStatus: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
  },
  callButton: {
    padding: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagesContainer: {
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 12,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-end',
  },
  sentRow: {
    justifyContent: 'flex-end',
  },
  receivedRow: {
    justifyContent: 'flex-start',
  },
  messageContainer: {
    maxWidth: '80%',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 2,
  },
  sentContainer: {
    backgroundColor: '#003366',
    borderBottomRightRadius: 2,
  },
  receivedContainer: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 2,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  sentText: {
    color: 'white',
  },
  receivedText: {
    color: 'black',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timeText: {
    fontSize: 11,
  },
  sentTime: {
    color: 'rgba(255,255,255,0.7)',
  },
  receivedTime: {
    color: '#999',
  },
  readIcon: {
    marginLeft: 4,
  },
  typingIndicator: {
    flexDirection: 'row',
    padding: 10,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ccc',
    marginHorizontal: 2,
  },
  quickActionsContainer: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#f5f5f5',
  },
  quickActionsScroll: {
    paddingHorizontal: 8,
  },
  quickActionButton: {
    backgroundColor: '#e1f5fe',
    borderRadius: 15,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  quickActionText: {
    fontSize: 14,
    color: '#0288d1',
  },
  inputWrapper: {
    backgroundColor: '#f0f0f0',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingBottom: Platform.OS === 'ios' ? 25 : 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  emojiButton: {
    padding: 8,
  },
  attachmentButton: {
    padding: 8,
  },
  input: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    fontSize: 16,
    marginHorizontal: 8,
    maxHeight: 100,
    minHeight: 40,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#003366',
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceButton: {
    padding: 8,
  },
});

export default ChatScreen;