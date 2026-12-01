import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Platform
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

const AboutQuickFix = ({ navigation }) => {
  const openStore = () => {
    const storeUrl = Platform.OS === 'ios'
      ? 'https://apps.apple.com/app/id'
      : 'https://play.google.com/store/apps/details?id=com.quickfix.app';

    Linking.openURL(storeUrl).catch(err => console.error('Failed to open store:', err));
  };

  const contactSupport = () => {
    Linking.openURL('mailto:support@quickfix.com').catch(err => console.error('Failed to open email:', err));
  };

  const openWebsite = () => {
    Linking.openURL('https://www.quickfix.com').catch(err => console.error('Failed to open website:', err));
  };
  const handleRateApp = () => {
    // This would typically link to app store
    Linking.openURL('https://www.quickfixapp.com/rate');
  };

  const features = [
    {
      icon: 'car-outline',
      title: 'Instant Mechanic Matching',
      description: 'Connect with trusted mechanics in your area within minutes'
    },
    {
      icon: 'wallet-outline',
      title: 'Transparent Pricing',
      description: 'No hidden fees. See all costs upfront before booking'
    },
    {
      icon: 'shield-checkmark-outline',
      title: 'Verified Professionals',
      description: 'All mechanics are background-checked and trusted'
    },
    // {
    //   icon: 'time-outline',
    //   title: '24/7 Availability',
    //   description: 'Emergency services available round the clock'
    // }
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>About QuickFix</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Hero Section */}
      <View style={styles.heroSection}>
        {/* <View style={styles.logoContainer}>
          <MaterialCommunityIcons name="account-wrench" size={50} color="#002244" />
        </View> */}
        <Text style={styles.appName}>QuickFix</Text>
        <Text style={styles.tagline}>Your Trusted Mechanic Finder App</Text>
        <Text style={styles.version}>Version 2.1.0</Text>
      </View>

      {/* Description */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About QuickFix</Text>
        <Text style={styles.description}>
          QuickFix is your go-to solution for everyday problems. Whether you need immediate help with
          technical issues, home repairs, or personal tasks, our network of verified experts is ready
          to assist you 24/7.
        </Text>
        <Text style={styles.description}>
          With just a few taps, connect with professionals who can provide quick, reliable, and
          affordable solutions tailored to your specific needs.
        </Text>
      </View>

      {/* Features */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Key Features</Text>
        {features.map((feature, index) => (
          <View key={index} style={styles.featureCard}>
            <Ionicons name={feature.icon} size={28} color="#002244" style={styles.featureIcon} />
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureDescription}>{feature.description}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Platform Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Platform</Text>
        <View style={styles.platformInfo}>
          <Ionicons name="phone-portrait-outline" size={24} color="#002244" />
          <Text style={styles.platformText}>Cross-Platform Mobile App</Text>
        </View>
        <View style={styles.platformInfo}>
          <Ionicons name="logo-android" size={24} color="#002244" />
          <Text style={styles.platformText}>Android & iOS Compatible</Text>
        </View>
      </View>

      {/* Contact & Links */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Get in Touch</Text>
        <Text style={styles.description}>
          We'd love to hear from you! Whether you have feedback, questions, or need support,
          our team is here to help.
        </Text>

        <TouchableOpacity style={styles.linkButton} onPress={contactSupport}>
          <Ionicons name="mail-outline" size={24} color="#002244" />
          <Text style={styles.linkText}>Contact Support</Text>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkButton} onPress={handleRateApp}>
          <Ionicons name="star-outline" size={24} color="#002244" />
          <Text style={styles.linkText}>Rate Our App</Text>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </TouchableOpacity>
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
    paddingBottom: 40,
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
  heroSection: {
    alignItems: 'center',
    padding: 5,
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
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
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 60,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 5,
  },
  tagline: {
    fontSize: 16,
    color: '#64748B',
    marginBottom: 10,
    textAlign: 'center',
  },
  version: {
    fontSize: 14,
    color: '#94A3B8',
  },
  section: {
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 12,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  featureIcon: {
    marginRight: 15,
    marginTop: 2,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  platformInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  platformText: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 12,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  linkText: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    marginLeft: 12,
  },
  rateSection: {
    alignItems: 'center',
    padding: 24,
    marginTop: 16,
  },
  rateText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 12,
  },
  rateButton: {
    backgroundColor: '#002244',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  rateButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    marginTop:20
  },
  footerText: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 4,
  },
});

export default AboutQuickFix;