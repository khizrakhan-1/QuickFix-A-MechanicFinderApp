import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import Ionicons from 'react-native-vector-icons/Ionicons';
import SimpleLineIcons from 'react-native-vector-icons/SimpleLineIcons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const AdminDashboard = ({ navigation }) => {
  const dashboardItems = [
    { title: 'Registered Customers ', icon: 'person-circle-outline', screen: 'RegisteredCustomers' },
    { title: 'Approve Mechanics', icon: 'checkmark-done-circle-outline', screen: 'ApproveMechanics' },
    { title: 'Rejected Mechanics', icon: 'close-circle-outline', screen: 'RejectedMechanics' },
    { title: 'pending Application', icon: 'people-outline', screen: 'PendingMechanics' },
    // { title: 'View Feedback', icon: 'chatbox-ellipses-outline', screen: 'Feedback' },
    { title: 'View Suspended Mechanics ', icon: 'chatbox-ellipses-outline', screen: 'SuspendedMechanics' },
    { title: 'Complaints Management', icon: 'alert-outline', screen: 'ComplaintsManagement' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        {/* Removed the topSection header */}

        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeTitle}>Welcome, Administrator!</Text>
          <Text style={styles.welcomeSubtitle}>
            Access and manage all system operations from this dashboard.
          </Text>
        </View>

        <View style={styles.grid}>
          {dashboardItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.card}
              onPress={() => navigation?.navigate(item.screen)}>
              <Ionicons name={item.icon} size={30} color="#002244" />
              <Text style={styles.cardText}>{item.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={() => navigation.navigate('AdminDashboard')}
        >
          <SimpleLineIcons name="home" size={24} color="#002244" />
          <Text style={styles.navText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => navigation.navigate('AdminPaymentManagement')}
        >
          <Ionicons name="card-outline" size={24} color="#002244" />
          <Text style={styles.navText}>Payments</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => navigation.navigate('AdminProfile')}
        >
          <Ionicons name="person-outline" size={24} color="#002244" />
          <Text style={styles.navText}>Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default AdminDashboard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  scrollContainer: {
    paddingBottom: 70, // Add padding to avoid content being hidden behind bottom nav
  },
  welcomeContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    marginTop: 20, // Added margin top to replace the removed header space
  },
  welcomeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002244',
    marginBottom: 5,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#64748B',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: 15
  },
  card: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: 14,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 10,
    color: '#1E293B',
    textAlign: 'center'
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingVertical: 5,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
  },
  navButton: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: 5,
  },
  navText: {
    fontSize: 12,
    color: '#002244',
    marginTop: 4,
  },
});