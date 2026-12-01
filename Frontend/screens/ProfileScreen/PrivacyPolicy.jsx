import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const PrivacyPolicy = ({ navigation }) => {
  const openEmail = () => {
    Linking.openURL('mailto:privacy@quickfix.com').catch(err => console.error('Failed to open email:', err));
  };

  const openWebsite = () => {
    Linking.openURL('https://www.quickfix.com/privacy').catch(err => console.error('Failed to open website:', err));
  };

  const privacySections = [
    {
      title: '1. Information We Collect',
      content: `We collect information to provide better services to our users. This includes:

• Personal Information: Name, email address, phone number, profile photo
• Vehicle Information: Make, model, year, VIN, service history
• Location Data: To connect you with nearby mechanics
• Payment Information: Securely processed through our payment partners
• Service Details: Repair requests, quotes, and service completion data
• Communications: Messages between users and mechanics`
    },
    {
      title: '2. How We Use Your Information',
      content: `We use the information we collect for the following purposes:

• Service Provision: To connect you with mechanics and facilitate repairs
• Communication: To send service updates, confirmations, and notifications
• Payment Processing: To handle transactions securely
• Improvement: To enhance our services and user experience
• Safety & Security: To verify identities and prevent fraud
• Customer Support: To resolve issues and provide assistance`
    },
    {
      title: '3. Information Sharing',
      content: `We may share your information with:

• Certified Mechanics: Necessary information to provide services
• Payment Processors: To complete transactions
• Service Providers: Companies that help us operate our platform
• Legal Authorities: When required by law or to protect rights
• Business Transfers: In case of merger, acquisition, or sale

We never sell your personal information to third parties.`
    },
    {
      title: '4. Data Security',
      content: `We implement robust security measures:

• Encryption: All data is encrypted in transit and at rest
• Access Controls: Strict role-based access to personal information
• Regular Audits: Security assessments and vulnerability testing
• Employee Training: Privacy and security awareness programs
• Incident Response: Procedures for handling data breaches`
    },
    {
      title: '5. Your Rights',
      content: `You have the right to:

• Access your personal information
• Correct inaccurate data
• Delete your account and data
• Export your data
• Opt-out of marketing communications
• Withdraw consent for data processing

Contact us to exercise these rights.`
    },
    {
      title: '6. Data Retention',
      content: `We retain your information for:

• Active Accounts: Until you delete your account
• Service Records: 7 years for legal and tax purposes
• Inactive Accounts: 2 years of inactivity before deletion
• Backup Data: Securely stored and automatically purged

You can request early deletion of your data.`
    },
    {
      title: '7. Cookies & Tracking',
      content: `We use technologies to improve our services:

• Essential Cookies: For app functionality and security
• Analytics: To understand usage patterns and improve services
• Performance: To monitor and enhance app performance
• Preferences: To remember your settings and choices

You can control cookies through your device settings.`
    },
    {
      title: '8. Children\'s Privacy',
      content: `Our services are not intended for children under 16. We do not knowingly collect information from children. If you believe we have collected information from a child, please contact us immediately.`
    },
    // {
    //   title: '9. International Data Transfers',
    //   content: `Your information may be transferred to and processed in countries other than your own. We ensure appropriate safeguards are in place and comply with applicable data protection laws.`
    // },
    {
      title: '9. Changes to This Policy',
      content: `We may update this policy periodically. We will notify you of significant changes through the app or email. Continued use of our services constitutes acceptance of the updated policy.`
    }
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Privacy Policy</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Last Updated */}
      <View style={styles.updateSection}>
        <Ionicons name="time-outline" size={20} color="#64748B" />
        <Text style={styles.updateText}>Last updated: January 15, 2024</Text>
      </View>

      {/* Introduction */}
      <View style={styles.section}>
        <Text style={styles.introText}>
          At QuickFix, we take your privacy seriously. This Privacy Policy explains how we collect, 
          use, disclose, and safeguard your information when you use our mechanic finder app and services.
        </Text>
      </View>

      {/* Quick Summary */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Quick Summary</Text>
        <View style={styles.summaryItem}>
          <Ionicons name="checkmark-circle" size={20} color="#10B981" />
          <Text style={styles.summaryText}>We don't sell your data</Text>
        </View>
        {/* <View style={styles.summaryItem}>
          <Ionicons name="checkmark-circle" size={20} color="#10B981" />
          <Text style={styles.summaryText}>End-to-end encryption</Text>
        </View> */}
        <View style={styles.summaryItem}>
          <Ionicons name="checkmark-circle" size={20} color="#10B981" />
          <Text style={styles.summaryText}>You control your data</Text>
        </View>
        <View style={styles.summaryItem}>
          <Ionicons name="checkmark-circle" size={20} color="#10B981" />
          <Text style={styles.summaryText}>Transparent practices</Text>
        </View>
      </View>

      {/* Privacy Sections */}
      <View style={styles.policySections}>
        {privacySections.map((section, index) => (
          <View key={index} style={styles.policySection}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionContent}>{section.content}</Text>
          </View>
        ))}
      </View>

      {/* Contact Information */}
      <View style={styles.contactSection}>
        <Text style={styles.contactTitle}>Contact Us</Text>
        <Text style={styles.contactText}>
          If you have any questions about this Privacy Policy or our data practices, please contact our Privacy Team:
        </Text>
        
        <TouchableOpacity style={styles.contactButton} onPress={openEmail}>
          <Ionicons name="mail-outline" size={20} color="#002244" />
          <Text style={styles.contactButtonText}>privacy@quickfix.com</Text>
        </TouchableOpacity>

        {/* <TouchableOpacity style={styles.contactButton} onPress={openWebsite}>
          <Ionicons name="earth-outline" size={20} color="#002244" />
          <Text style={styles.contactButtonText}>www.quickfix.com/privacy</Text>
        </TouchableOpacity> */}
      </View>

      {/* Legal Disclaimer */}
      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          This Privacy Policy is provided for informational purposes only and does not constitute legal advice. 
          For specific legal questions, please consult with a qualified attorney.
        </Text>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>© 2024 QuickFix Technologies</Text>
        <Text style={styles.footerText}>All rights reserved</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  scrollContainer: {
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: '#002244',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerRight: {
    width: 32,
  },
  updateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFF',
    padding: 20,
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: 10
  },
  updateText: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 8,
  },
  section: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    backgroundColor: '#FFF',
    padding: 20,
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: 10
  },
  introText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    // textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginTop: 1,
    marginBottom: 20,
    backgroundColor: '#FFF',
    padding: 20,
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: 10
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 15,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  summaryText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 10,
  },
  policySections: {
    marginBottom: 20,
    backgroundColor: '#FFF',
    padding: 20,
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: 10
  },
  policySection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 12,
  },
  sectionContent: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  contactSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 20,
    backgroundColor: '#FFF',
    padding: 20,
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: 10
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 12,
  },
  contactText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 15,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    marginBottom: 10,
  },
  contactButtonText: {
    fontSize: 14,
    color: '#002244',
    marginLeft: 10,
  },
  disclaimer: {
    backgroundColor: '#FFFBEB',
    padding: 20,
    margin: 20,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  disclaimerText: {
    fontSize: 12,
    color: '#92400E',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  footer: {
    alignItems: 'center',
    padding: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 4,
  },
});

export default PrivacyPolicy;
