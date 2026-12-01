import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
  RefreshControl,
  SafeAreaView,
  Image,
  Dimensions,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const MechanicDashboard = ({ route }) => {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalJobs: 45,
    completedJobs: 42,
    pendingJobs: 3,
    earnings: 15750,
    rating: 4.8,
  });

  // Get status from route params or user data
  const mechanicStatus = route?.params?.status || user?.mechanicStatus || user?.accountStatus;
  const statusMessage = route?.params?.message;

  useEffect(() => {
    // Simulate fetching mechanic stats
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Simulate API call to fetch mechanic dashboard data
      setRefreshing(true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock data - in real app, this would come from API
      setStats({
        totalJobs: Math.floor(Math.random() * 100) + 20,
        completedJobs: Math.floor(Math.random() * 80) + 15,
        pendingJobs: Math.floor(Math.random() * 10),
        earnings: Math.floor(Math.random() * 20000) + 5000,
        rating: (Math.random() * 2 + 3).toFixed(1),
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              console.error('Logout error:', error);
            }
          }
        }
      ]
    );
  };

  const renderStatusCard = () => {
    let statusColor, statusIcon, statusText, statusDesc;

    switch (mechanicStatus) {
      case 'pending':
        statusColor = '#FF9800';
        statusIcon = 'time-outline';
        statusText = 'Application Under Review';
        statusDesc = 'Your mechanic application is being reviewed by our team. You will be notified once approved.';
        break;
      case 'approved':
        statusColor = '#4CAF50';
        statusIcon = 'checkmark-circle-outline';
        statusText = 'Account Approved';
        statusDesc = 'Your mechanic account is approved and active. You can now receive service requests.';
        break;
      case 'rejected':
        statusColor = '#F44336';
        statusIcon = 'close-circle-outline';
        statusText = 'Application Rejected';
        statusDesc = 'Your application has been rejected. Please contact support for more information.';
        break;
      default:
        statusColor = '#2196F3';
        statusIcon = 'information-circle-outline';
        statusText = 'Account Active';
        statusDesc = 'Your mechanic account is active and ready to receive requests.';
    }

    return (
      <View style={[styles.statusCard, { borderLeftColor: statusColor }]}>
        <View style={styles.statusHeader}>
          <Ionicons name={statusIcon} size={24} color={statusColor} />
          <Text style={[styles.statusTitle, { color: statusColor }]}>
            {statusText}
          </Text>
        </View>
        <Text style={styles.statusDesc}>
          {statusMessage || statusDesc}
        </Text>
      </View>
    );
  };

  const renderStatsCard = (icon, title, value, color = '#003366') => (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color }]}>
        <Ionicons name={icon} size={24} color="#fff" />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
    </View>
  );

  const menuItems = [
    { icon: 'list-outline', title: 'Service Requests', screen: 'ServiceRequests' },
    { icon: 'calendar-outline', title: 'My Schedule', screen: 'Schedule' },
    { icon: 'wallet-outline', title: 'Earnings', screen: 'Earnings' },
    { icon: 'star-outline', title: 'Reviews', screen: 'Reviews' },
    { icon: 'location-outline', title: 'Service Areas', screen: 'ServiceAreas' },
    { icon: 'settings-outline', title: 'Settings', screen: 'Settings' },
    { icon: 'help-circle-outline', title: 'Help & Support', screen: 'Support' },
    { icon: 'log-out-outline', title: 'Logout', action: handleLogout },
  ];

  const handleMenuPress = (item) => {
    if (item.action) {
      item.action();
    } else if (mechanicStatus === 'approved') {
      // Only allow navigation for approved mechanics
      navigation.navigate(item.screen);
    } else {
      Alert.alert(
        'Access Restricted',
        'This feature will be available once your account is approved.',
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#003366" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.profileSection}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'M'}
              </Text>
            </View>
            <View style={styles.welcomeText}>
              <Text style={styles.welcomeTitle}>Welcome back,</Text>
              <Text style={styles.userName}>
                {user?.fullName || user?.username || 'Mechanic'}
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.notificationButton}
            onPress={() => Alert.alert('Notifications', 'No new notifications')}
          >
            <Ionicons name="notifications-outline" size={24} color="#fff" />
            <View style={styles.notificationBadge}>
              <Text style={styles.badgeText}>3</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadDashboardData} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Status Card */}
        {renderStatusCard()}

        {/* Stats Cards */}
        {mechanicStatus === 'approved' && (
          <>
            <Text style={styles.sectionTitle}>Dashboard Overview</Text>
            <View style={styles.statsContainer}>
              <View style={styles.statsRow}>
                {renderStatsCard('briefcase-outline', 'Total Jobs', stats.totalJobs)}
                {renderStatsCard('checkmark-circle-outline', 'Completed', stats.completedJobs, '#4CAF50')}
              </View>
              <View style={styles.statsRow}>
                {renderStatsCard('time-outline', 'Pending', stats.pendingJobs, '#FF9800')}
                {renderStatsCard('cash-outline', 'Earnings', `₹${stats.earnings}`, '#2196F3')}
              </View>
              <View style={styles.statsRow}>
                <View style={[styles.statCard, { flex: 1 }]}>
                  <View style={[styles.statIcon, { backgroundColor: '#FF5722' }]}>
                    <Ionicons name="star" size={24} color="#fff" />
                  </View>
                  <Text style={styles.statValue}>{stats.rating}</Text>
                  <Text style={styles.statTitle}>Rating</Text>
                </View>
                <View style={{ flex: 1 }} />
              </View>
            </View>
          </>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.menuGrid}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={() => handleMenuPress(item)}
            >
              <View style={styles.menuIcon}>
                <Ionicons name={item.icon} size={24} color="#003366" />
              </View>
              <Text style={styles.menuTitle}>{item.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Activity */}
        {mechanicStatus === 'approved' && (
          <>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <View style={styles.activityCard}>
              <View style={styles.activityItem}>
                <View style={styles.activityIcon}>
                  <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                </View>
                <View style={styles.activityContent}>
                  <Text style={styles.activityTitle}>Service Completed</Text>
                  <Text style={styles.activityDesc}>Car engine repair for John D.</Text>
                  <Text style={styles.activityTime}>2 hours ago</Text>
                </View>
              </View>
              
              <View style={styles.activityItem}>
                <View style={styles.activityIcon}>
                  <Ionicons name="star" size={20} color="#FF9800" />
                </View>
                <View style={styles.activityContent}>
                  <Text style={styles.activityTitle}>New Review</Text>
                  <Text style={styles.activityDesc}>5-star rating from Sarah M.</Text>
                  <Text style={styles.activityTime}>5 hours ago</Text>
                </View>
              </View>
              
              <View style={styles.activityItem}>
                <View style={styles.activityIcon}>
                  <Ionicons name="cash" size={20} color="#2196F3" />
                </View>
                <View style={styles.activityContent}>
                  <Text style={styles.activityTitle}>Payment Received</Text>
                  <Text style={styles.activityDesc}>₹850 for brake service</Text>
                  <Text style={styles.activityTime}>1 day ago</Text>
                </View>
              </View>
            </View>
          </>
        )}
        
        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#003366',
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  welcomeText: {
    flex: 1,
  },
  welcomeTitle: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.8,
  },
  userName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  notificationButton: {
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FF5252',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 20,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  statusDesc: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    marginTop: 10,
  },
  statsContainer: {
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flex: 1,
    marginHorizontal: 5,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  menuItem: {
    width: (width - 60) / 3,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 5,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  menuIcon: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(0,51,102,0.1)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  menuTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  activityCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  activityItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  activityIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  activityDesc: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  activityTime: {
    fontSize: 12,
    color: '#999',
  },
  bottomSpace: {
    height: 20,
  },
});

export default MechanicDashboard;