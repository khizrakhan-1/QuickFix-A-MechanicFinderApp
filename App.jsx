import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar, View, Text, TouchableOpacity, Alert } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import 'react-native-gesture-handler';

// stripe setup
import { StripeProvider } from '@stripe/stripe-react-native';
import { STRIPE_PUBLISHABLE_KEY } from './Frontend/config';

// Providers
import AuthProvider, { useAuth } from './Frontend/context/AuthContext';
import { CustomerProvider } from './Frontend/context/CustomerContext';
import { UserProvider } from './Frontend/context/UserContext';

// Auth Screens
import ForgotPasswordScreen from './Frontend/auth/screens/ForgotPasswordScreen';
import OTPVerificationScreen from './Frontend/auth/screens/OTPVerificationScreen';
import ResetPasswordScreen from './Frontend/auth/screens/ResetPasswordScreen';
import LoginScreen from './Frontend/auth/screens/LoginScreen';
import MechanicEligibilityScreen from './Frontend/auth/screens/MechanicEligibilityScreen';
import PendingApprovalScreen from './Frontend/auth/screens/PendingApprovalScreen';
import SignUpScreen from './Frontend/auth/screens/SignUpScreen';
import OnboardingScreen from './Frontend/screens/OnboardingScreen';

// Main App Screens (Customer)
import CustomerDashboard from './Frontend/screens/customer/CustomerDashboard';
import ChatNavigation from './Frontend/screens/customer/ChatNavigation';
import ProfileScreen from './Frontend/screens/customer/ProfileScreen';
import ServicesAndVehiclesScreen from './Frontend/screens/customer/ServicesAndVehiclesScreen';
import NearbyMechanicScreen from './Frontend/screens/customer/NearbyMechanicScreen';
import ServiceRequestScreen from './Frontend/screens/customer/ServiceRequestScreen';
import VehicleDetailsFormScreen from './Frontend/screens/customer/VehicleDetailsFormScreen';
import BookingServiceScreen from './Frontend/screens/customer/BookingServiceScreen';
import FeedbacksScreen from './Frontend/screens/customer/FeedbacksScreen';
import PaymentScreen from './Frontend/screens/customer/PaymentScreen';
import RequestHistoryScreen from './Frontend/screens/customer/RequestHistoryScreen';
import LogoutScreen from './Frontend/screens/customer/LogoutScreen';
import EditProfileScreen from './Frontend/screens/customer/EditProfileScreen';
import RecommendationScreen from './Frontend/screens/customer/RecommendationScreen';
import NearbyMechanicsListScreen from './Frontend/screens/customer/NearbyMechanicsListScreen';
import ReportScreen from './Frontend/screens/customer/ReportScreen';
import ServiceDetailScreen from './Frontend/screens/customer/ServiceDetailScreen';

// Admin Portal Screens
import AdminDashboard from './Frontend/screens/AdminScreen/AdminDashboard';
import MechanicDashboard from './Frontend/screens/DashboardScreens/MechanicDashboard';
import AdminProfile from './Frontend/screens/AdminScreen/AdminProfile';
import AdminPaymentManagement from './Frontend/screens/AdminScreen/AdminPaymentManagement';
import HelpSupport from './Frontend/screens/AdminScreen/HelpSupport';
import AdminPersonalInfo from './Frontend/screens/AdminScreen/AdminPersonalInfo';
import AboutQuickFix from './Frontend/screens/AdminScreen/AboutQuickFix';
import ApproveMechanics from './Frontend/screens/AdminScreen/MechanicsManagement/ApproveMechanics';
import RejectedMechanics from './Frontend/screens/AdminScreen/MechanicsManagement/RejectedMechanics';
import PendingMechanics from './Frontend/screens/AdminScreen/MechanicsManagement/PendingMechanics';
import SuspendedMechanics from './Frontend/screens/AdminScreen/MechanicsManagement/SuspendedMechanics';
import ComplaintsManagement from './Frontend/screens/AdminScreen/ComplaintsManagement';
import RegisteredCustomers from './Frontend/screens/AdminScreen/CustomersManagement/RegisteredCustomers';

// Mechanic Dashboard Screens
import UpdateAvailability from './Frontend/screens/DashboardScreens/UpdateAvailability';
import AddService from './Frontend/screens/DashboardScreens/AddServices';
import MechanicBookingSchedule from './Frontend/screens/DashboardScreens/ViewBookings';
import MyServices from './Frontend/screens/DashboardScreens/MyServices';
import MechanicServiceHistory from './Frontend/screens/DashboardScreens/MechanicServiceHistory';
import IncomingRequestsScreen from './Frontend/screens/DashboardScreens/IncomingRequestsScreen';
import AcceptedRequest from './Frontend/screens/DashboardScreens/AcceptedRequest';
import MapScreen from './Frontend/screens/DashboardScreens/MapScreen';

// Payment Screens
import WithdrawFunds from './Frontend/screens/PaymentScreen/WithdrawFunds';
import TransactionHistory from './Frontend/screens/PaymentScreen/TransactionHistory';

// Profile Screens
import MyProfile from './Frontend/screens/ProfileScreen/MyProfile';
import EditProfile from './Frontend/screens/ProfileScreen/EditProfile';
import PrivacyPolicy from './Frontend/screens/ProfileScreen/PrivacyPolicy';
import AboutQuickFixMechanic from './Frontend/screens/ProfileScreen/AboutQuickFix';
import MechanicLogout from './Frontend/screens/ProfileScreen/MechanicLogout';
import DeleteAccount from './Frontend/screens/ProfileScreen/DeleteAccount';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Custom Header Component
const CustomHeader = ({ navigation, title, showBackButton = true, rightComponent }) => {
  return (
    <View style={headerStyles.container}>
      <View style={headerStyles.leftContainer}>
        {showBackButton && navigation.canGoBack() && (
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={headerStyles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
        )}
      </View>
      
      <View style={headerStyles.centerContainer}>
        <Text style={headerStyles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      
      <View style={headerStyles.rightContainer}>
        {rightComponent || <View style={{ width: 24 }} />}
      </View>
    </View>
  );
};

// Header styles
const headerStyles = {
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 60,
    backgroundColor: '#003366',
    paddingHorizontal: 15,
  },
  leftContainer: {
    width: 40,
    alignItems: 'flex-start',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
  },
  rightContainer: {
    width: 40,
    alignItems: 'flex-end',
  },
  backButton: {
    padding: 5,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
};

// Common screen options with custom header
const commonStackOptions = ({ navigation, route }) => ({
  header: ({ navigation, route, options }) => (
    <CustomHeader
      navigation={navigation}
      title={options.title || route.name}
      showBackButton={navigation.canGoBack()}
      rightComponent={options.headerRight && options.headerRight()}
    />
  ),
  headerStyle: {
    backgroundColor: '#003366',
    elevation: 0,
    shadowOpacity: 0,
    height: 60,
  },
  headerTintColor: '#fff',
  headerTitleStyle: {
    fontWeight: 'bold',
    fontSize: 18,
  },
  headerBackTitleVisible: false,
});

// Mechanic Stack Navigator
function MechanicStack() {
  return (
    <Stack.Navigator screenOptions={commonStackOptions}>
      <Stack.Screen 
        name="MechanicDashboard" 
        component={MechanicDashboard} 
        options={{ 
          title: 'Mechanic Dashboard',
          headerShown: true,
        }}
      />
      <Stack.Screen 
        name="UpdateAvailability" 
        component={UpdateAvailability} 
        options={{ title: 'Update Availability' }}
      />
      <Stack.Screen 
        name="AddService" 
        component={AddService} 
        options={{ title: 'Add Service' }}
      />
      <Stack.Screen 
        name="MechanicBookingSchedule" 
        component={MechanicBookingSchedule} 
        options={{ title: 'Booking Schedule' }}
      />
      <Stack.Screen 
        name="MyServices" 
        component={MyServices} 
        options={{ title: 'My Services' }}
      />
      <Stack.Screen 
        name="MechanicServiceHistory" 
        component={MechanicServiceHistory} 
        options={{ title: 'Service History' }}
      />
      <Stack.Screen 
        name="IncomingRequestsScreen" 
        component={IncomingRequestsScreen} 
        options={{ title: 'Incoming Requests' }}
      />
      <Stack.Screen 
        name="AcceptedRequest" 
        component={AcceptedRequest} 
        options={{ title: 'Accepted Request' }}
      />
      <Stack.Screen 
        name="MapScreen" 
        component={MapScreen} 
        options={{ title: 'Map' }}
      />
      <Stack.Screen 
        name="TransactionHistory" 
        component={TransactionHistory} 
        options={{ title: 'Transaction History' }}
      />
      <Stack.Screen 
        name="WithdrawFunds" 
        component={WithdrawFunds} 
        options={{ title: 'Withdraw Funds' }}
      />
      <Stack.Screen 
        name="MyProfile" 
        component={MyProfile} 
        options={{ title: 'My Profile' }}
      />
      <Stack.Screen 
        name="EditProfile" 
        component={EditProfile} 
        options={{ title: 'Edit Profile' }}
      />
      <Stack.Screen 
        name="PrivacyPolicy" 
        component={PrivacyPolicy} 
        options={{ title: 'Privacy Policy' }}
      />
      <Stack.Screen 
        name="AboutQuickFixMechanic" 
        component={AboutQuickFixMechanic} 
        options={{ title: 'About QuickFix' }}
      />
      <Stack.Screen 
        name="MechanicLogout" 
        component={MechanicLogout} 
        options={{ title: 'Logout' }}
      />
      <Stack.Screen 
        name="DeleteAccount" 
        component={DeleteAccount} 
        options={{ title: 'Delete Account' }}
      />
    </Stack.Navigator>
  );
}

// Admin Stack Navigator
function AdminStack() {
  return (
    <Stack.Navigator screenOptions={commonStackOptions}>
      <Stack.Screen 
        name="AdminDashboard" 
        component={AdminDashboard} 
        options={{ 
          title: 'Admin Dashboard',
          headerShown: true,
        }}
      />
      <Stack.Screen 
        name="AdminProfile" 
        component={AdminProfile} 
        options={{ title: 'Admin Profile', headerShown: true }}
      />
      <Stack.Screen 
        name="AdminPaymentManagement" 
        component={AdminPaymentManagement} 
        options={{ title: 'Payment Management', headerShown: true }}
      />
      <Stack.Screen 
        name="HelpSupport" 
        component={HelpSupport} 
        options={{ title: 'Help & Support', headerShown: true }}
      />
      <Stack.Screen 
        name="AdminPersonalInfo" 
        component={AdminPersonalInfo} 
        options={{ title: 'Personal Information', headerShown: true }}
      />
      <Stack.Screen 
        name="AboutQuickFix" 
        component={AboutQuickFix} 
        options={{ title: 'About QuickFix', headerShown: true }}
      />
      <Stack.Screen 
        name="ComplaintsManagement" 
        component={ComplaintsManagement} 
        options={{ title: 'Complaints Management', headerShown: true }}
      />
      <Stack.Screen 
        name="ApproveMechanics" 
        component={ApproveMechanics} 
        options={{ title: 'Approved Mechanics', headerShown: true }}
      />
      <Stack.Screen 
        name="RejectedMechanics" 
        component={RejectedMechanics} 
        options={{ title: 'Rejected Mechanics', headerShown: true }}
      />
      <Stack.Screen 
        name="PendingMechanics" 
        component={PendingMechanics} 
        options={{ title: 'Pending Mechanics', headerShown: true }}
      />
      <Stack.Screen 
        name="SuspendedMechanics" 
        component={SuspendedMechanics} 
        options={{ title: 'Suspended Mechanics', headerShown: true }}
      />
      <Stack.Screen 
        name="RegisteredCustomers" 
        component={RegisteredCustomers} 
        options={{ title: 'Registered Customers', headerShown: true }}
      />
    </Stack.Navigator>
  );
}

// Profile Stack Navigator
function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={commonStackOptions}>
      <Stack.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{ 
          title: 'My Profile',
        }}
      />
      <Stack.Screen 
        name="EditProfile" 
        component={EditProfileScreen} 
        options={{ title: 'Edit Profile' }}
      />
      <Stack.Screen 
        name="Recommendation" 
        component={RecommendationScreen} 
        options={{ title: 'Recommendations' }}
      />
      <Stack.Screen 
        name="ServiceDetail" 
        component={ServiceDetailScreen} 
        options={({ route }) => ({ 
          title: route.params?.service?.name || 'Service Details'
        })}
      />
      <Stack.Screen 
        name="VehicleDetails" 
        component={VehicleDetailsFormScreen} 
        options={{ title: 'Your Vehicles' }}
      />
      <Stack.Screen 
        name="Report" 
        component={ReportScreen} 
        options={{ title: 'Report Issue' }}
      />
      <Stack.Screen 
        name="Logout" 
        component={LogoutScreen} 
        options={{ title: 'Logout' }}
      />
    </Stack.Navigator>
  );
}

// Chat Stack Navigator
function ChatStack() {
  return (
    <Stack.Navigator screenOptions={commonStackOptions}>
      <Stack.Screen 
        name="ChatMain" 
        component={ChatNavigation} 
        options={{ 
          title: 'Messages',
        }}
      />
    </Stack.Navigator>
  );
}

// Home Stack Navigator
function HomeStack() {
  return (
    <Stack.Navigator screenOptions={commonStackOptions}>
      <Stack.Screen 
        name="CustomerDashboard" 
        component={CustomerDashboard} 
        options={{ 
          title: 'Customer Dashboard',
          headerShown: true,
        }}
      />
      <Stack.Screen 
        name="NearbyMechanic" 
        component={NearbyMechanicScreen} 
        options={({ route, navigation }) => ({ 
          title: route.params?.mechanic?.name || 'Mechanic',
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity 
                onPress={() => {
                  // Navigate to ReportScreen with mechanic data
                  navigation.navigate('Report', {
                    mechanic: route.params?.mechanic,
                    bookingId: route.params?.bookingId
                  });
                }}
                style={{ marginRight: 15 }}
              >
              </TouchableOpacity>
            </View>
          )
        })}
      />
      <Stack.Screen 
        name="NearbyMechanicsList" 
        component={NearbyMechanicsListScreen} 
        options={{ title: 'Nearby Mechanics' }}
      />
      <Stack.Screen 
        name="ServicesAndVehicles" 
        component={ServicesAndVehiclesScreen} 
        options={{ title: 'Services and Vehicles' }}
      />
      <Stack.Screen 
        name="VehicleDetailsForm" 
        component={VehicleDetailsFormScreen} 
        options={{ title: 'Add Vehicle' }}
      />
      <Stack.Screen 
        name="BookingService" 
        component={BookingServiceScreen} 
        options={{ title: 'Book Service' }}
      />
      <Stack.Screen 
        name="Feedbacks" 
        component={FeedbacksScreen} 
        options={{ title: 'Feedback' }}
      />
      <Stack.Screen 
        name="Payment" 
        component={PaymentScreen} 
        options={{ title: 'Payment' }}
      />
      <Stack.Screen 
        name="RequestHistory" 
        component={RequestHistoryScreen} 
        options={{ title: 'Service History' }}
      />
      <Stack.Screen 
        name="ServiceDetail" 
        component={ServiceDetailScreen} 
        options={({ route }) => ({ 
          title: route.params?.service?.title || 'Service Details'
        })}
      />
      <Stack.Screen 
        name="ServiceRequest" 
        component={ServiceRequestScreen} 
        options={({ route }) => ({ 
          title: route.params?.mechanic?.name 
            ? `Service - ${route.params.mechanic.name}`
            : 'Service Request'
        })}
      />
      {/* Add Report screen to HomeStack */}
      <Stack.Screen 
        name="Report" 
        component={ReportScreen} 
        options={{ title: 'Report Issue' }}
      />
    </Stack.Navigator>
  );
}

// Admin Tab Navigator
function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          const iconSize = size - 2;

          switch (route.name) {
            case 'AdminHomeTab':
              iconName = focused ? 'grid' : 'grid-outline';
              break;
            case 'AdminManagementTab':
              iconName = focused ? 'people' : 'people-outline';
              break;
            case 'AdminProfileTab':
              iconName = focused ? 'person' : 'person-outline';
              break;
            default:
              iconName = 'alert-circle';
          }

          return <Ionicons name={iconName} size={iconSize} color={color} />;
        },
        tabBarActiveTintColor: '#003366',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          paddingBottom: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          marginBottom: 4,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="AdminHomeTab" 
        component={AdminStack} 
        options={{ 
          title: 'Dashboard',
          tabBarTestID: 'admin-home-tab',
        }} 
      />
      <Tab.Screen 
        name="AdminManagementTab" 
        component={AdminStack}
        options={{ 
          title: 'Management',
          tabBarTestID: 'admin-management-tab',
        }}
      />
      <Tab.Screen 
        name="AdminProfileTab" 
        component={AdminStack} 
        options={{ 
          title: 'Profile',
          tabBarTestID: 'admin-profile-tab',
        }}
      />
    </Tab.Navigator>
  );
}

// Main Tab Navigator (Customer)
function CustomerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          const iconSize = size - 2;

          switch (route.name) {
            case 'HomeTab':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'ChatTab':
              iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
              break;
            case 'LocationTab':
              iconName = focused ? 'location' : 'location-outline';
              break;
            case 'ProfileTab':
              iconName = focused ? 'person' : 'person-outline';
              break;
            default:
              iconName = 'alert-circle';
          }

          return <Ionicons name={iconName} size={iconSize} color={color} />;
        },
        tabBarActiveTintColor: '#003366',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          paddingBottom: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          marginBottom: 4,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="HomeTab" 
        component={HomeStack} 
        options={{ 
          title: 'Home',
          tabBarTestID: 'home-tab',
        }} 
      />
      <Tab.Screen 
        name="LocationTab" 
        component={MapScreen}
        options={{ 
          title: 'Location',
          tabBarTestID: 'location-tab',
        }}
      />
      <Tab.Screen 
        name="ProfileTab" 
        component={ProfileStack} 
        options={{ 
          title: 'Profile',
          tabBarTestID: 'profile-tab',
        }}
      />
    </Tab.Navigator>
  );
}
// Auth Stack Navigator
const AuthStack = () => {
  return (
    <Stack.Navigator
      initialRouteName="Onboarding"
      screenOptions={({ navigation, route }) => ({
        header: ({ navigation, route, options }) => {
          // Don't show header for specific auth screens
          if (['Login', 'SignUp', 'ForgotPassword'].includes(route.name)) {
            return null;
          }
          
          return (
            <CustomHeader
              navigation={navigation}
              title={options.title || route.name}
              showBackButton={navigation.canGoBack() && route.name !== 'Onboarding'}
            />
          );
        },
        cardStyle: { backgroundColor: '#ffffff' },
        gestureEnabled: true,
        animationEnabled: true,
      })}
    >
      {/* Common Screens */}
      <Stack.Screen 
        name="Onboarding" 
        component={OnboardingScreen} 
        options={{ 
          headerShown: false,
          gestureEnabled: false 
        }}
      />

      {/* Unified Auth Flow */}
      <Stack.Group>
        <Stack.Screen 
          name="Login" 
          component={LoginScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="SignUp" 
          component={SignUpScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="ForgotPassword" 
          component={ForgotPasswordScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="OTPVerification" 
          component={OTPVerificationScreen} 
          options={{ title: 'Verify Code' }}
        />
        <Stack.Screen 
          name="ResetPassword" 
          component={ResetPasswordScreen} 
          options={{ title: 'Reset Password' }}
        />
        <Stack.Screen 
          name="MechanicEligibility" 
          component={MechanicEligibilityScreen}
          options={{
            title: 'Mechanic Verification',
            headerShown: true,
            headerBackTitleVisible: false,
            header: ({ navigation, route, options }) => (
              <CustomHeader
                navigation={navigation}
                title="Mechanic Verification"
                showBackButton={navigation.canGoBack()}
              />
            ),
          }}
        />
        <Stack.Screen 
          name="MechanicDashboard" 
          component={MechanicDashboard}
          options={{
            title: 'Mechanic Dashboard',
            headerShown: true,
            headerBackTitleVisible: false,
            header: ({ navigation, route, options }) => (
              <CustomHeader
                navigation={navigation}
                title="Mechanic Dashboard"
                showBackButton={false} // Don't allow going back to login
              />
            ),
            gestureEnabled: false, // Prevent swipe back
          }}
        />
        <Stack.Screen 
          name="PendingApproval" 
          component={PendingApprovalScreen}
          options={{ 
            title: 'Application Status',
            headerLeft: () => null,
            gestureEnabled: false,
          }}
        />
      </Stack.Group>
    </Stack.Navigator>
  );
};

// Main AppNavigator
const AppNavigator = () => {
  const { isAuthenticated, loginResult, user } = useAuth();

  console.log('AppNavigator - loginResult:', loginResult);
  console.log('AppNavigator - requiresEligibility:', loginResult?.requiresEligibility);
  console.log('AppNavigator - user data:', user);

  // Handle session expiration by redirecting to login
  React.useEffect(() => {
    if (loginResult?.error === 'SESSION_EXPIRED') {
      // Clear auth data and redirect to login
      AsyncStorage.multiRemove(['@authToken', '@user']);
      // You might want to add a navigation reset here
    }
  }, [loginResult?.error]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        // Check if user needs to complete mechanic eligibility
        user?.userType === 'mechanic' && 
        (loginResult?.requiresEligibility || 
         user.mechanicStatus === 'not_submitted' || 
         !user.mechanicEligibilitySubmitted) ? (
          <Stack.Screen 
            name="MechanicEligibilityFlow" 
            component={MechanicEligibilityScreen} 
            options={{ gestureEnabled: false }}
          />
        ) : user?.userType === 'admin' ? (
          <Stack.Screen 
            name="AdminApp" 
            component={AdminStack} 
            options={{ gestureEnabled: false }}
          />
        ) : user?.userType === 'mechanic' ? (
          <Stack.Screen 
            name="MechanicApp" 
            component={MechanicStack} 
            options={{ gestureEnabled: false }}
          />
        ) : (
          <Stack.Screen 
            name="MainApp" 
            component={CustomerTabs} 
            options={{ gestureEnabled: false }}
          />
        )
      ) : (
        <Stack.Screen 
          name="Auth" 
          component={AuthStack} 
          options={{ gestureEnabled: false }}
        />
      )}
    </Stack.Navigator>
  );
};

// Main App Component
export default function App() {
  return (
    <StripeProvider
      publishableKey={STRIPE_PUBLISHABLE_KEY} // Your Stripe publishable key
      urlScheme="quickfix" // required for 3D Secure and bank redirects
    >
      <AuthProvider>
        <UserProvider>
          <CustomerProvider>
            <StatusBar barStyle="light-content" backgroundColor="#003366" />
            <NavigationContainer>
              <AppNavigator />
            </NavigationContainer>
          </CustomerProvider>
        </UserProvider>
      </AuthProvider>
    </StripeProvider>
  );
}




