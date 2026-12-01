import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Linking,
  SafeAreaView,
  StatusBar,
  TextInput,
  Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

const HelpSupport = ({ navigation }) => {
  // const [searchQuery, setSearchQuery] = useState('');
  const [expandedSection, setExpandedSection] = useState(null);
  // const [message, setMessage] = useState('');

  const openEmail = () => {
    Linking.openURL('mailto:privacy@quickfix.com').catch(err => console.error('Failed to open email:', err));
  };

  const contactSupport = () => {
    Linking.openURL('mailto:support@yourapp.com?subject=Support Request');
  };

  const callSupport = () => {
    Linking.openURL('tel:+15551234567');
  };

  const openChat = () => {
    Alert.alert('Live Chat', 'Connecting you with a support agent...');
  };

  const toggleSection = (section) => {
    if (expandedSection === section) {
      setExpandedSection(null);
    } else {
      setExpandedSection(section);
    }
  };

  const faqData = [
    {
      question: "How do I reset my password?",
      answer: "To reset your password, go to the login screen and click 'Forgot Password'. Enter your email address and follow the instructions sent to your inbox."
    },
    {
      question: "How can I update my account information?",
      answer: "You can update your account information from the Profile section in the app. Tap on the field you want to change and save your updates."
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept all major credit cards, PayPal, and bank transfers for premium accounts."
    },
    {
      question: "How do I delete my account?",
      answer: "To delete your account, go to Settings > Account > Delete Account. Please note this action is irreversible."
    }
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />


      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Search Bar */}
        {/* <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for help..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View> */}

        {/* Quick Help Section */}
        <Text style={styles.sectionTitle}>Quick Help</Text>
        <View style={styles.quickHelpContainer}>
          {/* <TouchableOpacity style={styles.quickHelpCard} onPress={() => toggleSection('faq')}>
            <View style={[styles.quickHelpIcon, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="help-circle" size={24} color="#6366F1" />
            </View>
            <Text style={styles.quickHelpText}>FAQs</Text>
          </TouchableOpacity> */}

          <TouchableOpacity style={styles.quickHelpCard} onPress={contactSupport}>
            <View style={[styles.quickHelpIcon, { backgroundColor: '#FFFBEB' }]}>
              <Ionicons name="mail" size={24} color="#F59E0B" />
            </View>
            <Text style={styles.quickHelpText}>Email Us</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickHelpCard} onPress={callSupport}>
            <View style={[styles.quickHelpIcon, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="call" size={24} color="#10B981" />
            </View>
            <Text style={styles.quickHelpText}>Call Support</Text>
          </TouchableOpacity>
        </View>

        {/* FAQs Section */}
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        <View style={styles.faqContainer}>
          {faqData.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.faqItem}
              onPress={() => toggleSection(index)}
            >
              <View style={styles.faqQuestion}>
                <Text style={styles.faqQuestionText}>{item.question}</Text>
                <Ionicons
                  name={expandedSection === index ? "chevron-up" : "chevron-down"}
                  size={20}
                  color="#9CA3AF"
                />
              </View>
              {expandedSection === index && (
                <Text style={styles.faqAnswer}>{item.answer}</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Support Info */}
        <View style={styles.supportInfo}>
          {/* <View style={styles.divider} /> */}

          <Text style={styles.supportInfoTitle}>Emergency Support</Text>
          <View style={styles.supportInfoItem}>
            <Ionicons name="call" size={18} color="#6B7280" />
            <Text style={styles.supportInfoText}>+1 (555) 123-4567</Text>
          </View>

          <View style={styles.supportInfoItem}>
            <Ionicons name="mail" size={18} color="#6B7280" />
            <Text style={styles.supportInfoText}>support@quickfix.com</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 16,
  },
  quickHelpContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  quickHelpCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  quickHelpIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickHelpText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
  faqContainer: {
    marginBottom: 24,
  },
  faqItem: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  faqQuestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
    flex: 1,
    marginRight: 8,
  },
  faqAnswer: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 12,
    lineHeight: 20,
  },
  contactForm: {
    marginBottom: 24,
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    fontSize: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: '#6366F1',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  supportInfo: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  supportInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  supportInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  supportInfoText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
});

export default HelpSupport;