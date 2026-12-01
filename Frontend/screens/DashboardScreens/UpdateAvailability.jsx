import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Picker } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from "axios";


const API_URL = "http://192.168.100.15:5000:5000/api/availability"; // 🔧 Replace with your backend

const UpdateAvailability = ({ navigation }) => {
  const [availability, setAvailability] = useState([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);


useEffect(() => {
  const fetchAvailability = async () => {
    setLoading(true);
    try {
      const res = await axios.get("http://YOUR_BACKEND_URL/api/mechanics/" + mechanicId, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAvailability(res.data.availability || []);
    } catch (err) {
      console.error("Error fetching availability:", err);
    } finally {
      setLoading(false);
    }
  };

  fetchAvailability();
}, []);

  // Generate time options
  const timeOptions = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      timeOptions.push(time);
    }
  }

  const toggleDayAvailability = (index) => {
    const updatedAvailability = [...availability];
    updatedAvailability[index].available = !updatedAvailability[index].available;
    setAvailability(updatedAvailability);
  };

  const updateTime = (index, field, value) => {
    const updatedAvailability = [...availability];
    updatedAvailability[index][field] = value;
    setAvailability(updatedAvailability);
  };

  const toggleGlobalAvailability = () => {
    const newStatus = !isAvailable;
    setIsAvailable(newStatus);

    if (newStatus) {
      Alert.alert("Available", "You are now available to receive service requests.");
    } else {
      Alert.alert(
        "Not Available",
        "You will not receive new service requests until you make yourself available again.",
        [
          { text: "Cancel", style: "cancel", onPress: () => setIsAvailable(true) },
          { text: "Confirm", style: "destructive" }
        ]
      );
    }
  };

const saveAvailability = async () => {
  setSaving(true);
  try {
    await axios.put(
      "http://YOUR_BACKEND_URL/api/mechanics/availability",
      { availability },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    Alert.alert("Success", "Your availability has been updated successfully!");
    navigation.goBack();
  } catch (error) {
    console.error("Save availability error:", error);
    Alert.alert("Error", "Failed to update availability. Please try again.");
  } finally {
    setSaving(false);
  }
};


  return (
    <View style={styles.container}>
      {/* Header */}
      {/* <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Update Availability</Text>
        <View style={styles.headerRight} />
      </View> */}

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Global Availability Toggle */}
        <View style={styles.globalAvailability}>
          <View style={styles.globalToggleContainer}>
            <Text style={styles.globalToggleLabel}>
              {isAvailable ? 'Available for Work' : 'Not Available'}
            </Text>
            <Switch
              value={isAvailable}
              onValueChange={toggleGlobalAvailability}
              trackColor={{ false: '#64748B', true: '#003366' }}
              thumbColor="#FFFFFF"
            />
          </View>
          <Text style={styles.globalToggleDescription}>
            {isAvailable 
              ? 'You will receive service requests during your available hours'
              : 'You will not receive any new service requests'}
          </Text>
        </View>

        {isAvailable && (
          <>
            {/* Weekly Schedule */}
            <View style={styles.scheduleContainer}>
              <Text style={styles.sectionTitle}>Weekly Schedule</Text>
              <Text style={styles.sectionSubtitle}>
                Set your available days and working hours
              </Text>

              {availability.map((day, index) => (
                <View key={day.day} style={styles.dayCard}>
                  <View style={styles.dayHeader}>
                    <View style={styles.dayInfo}>
                      <Switch
                        value={day.available}
                        onValueChange={() => toggleDayAvailability(index)}
                        trackColor={{ false: '#64748B', true: '#003366' }}
                        thumbColor="#FFFFFF"
                      />
                      <Text style={[
                        styles.dayName,
                        !day.available && styles.dayNameDisabled
                      ]}>
                        {day.day}
                      </Text>
                    </View>
                  </View>
                  {day.available && (
                    <View style={styles.timeContainer}>
                      <View style={styles.timePicker}>
                        <Text style={styles.timeLabel}>From:</Text>
                        <View style={styles.pickerContainer}>
                          <Picker
                            selectedValue={day.startTime}
                            onValueChange={(value) => updateTime(index, 'startTime', value)}
                            style={styles.picker}
                            enabled={day.available}
                            dropdownIconColor="#003366"
                          >
                            {timeOptions.map(time => (
                              <Picker.Item key={time} label={time} value={time} />
                            ))}
                          </Picker>
                        </View>
                      </View>

                      <View style={styles.timePicker}>
                        <Text style={styles.timeLabel}>To:</Text>
                        <View style={styles.pickerContainer}>
                          <Picker
                            selectedValue={day.endTime}
                            onValueChange={(value) => updateTime(index, 'endTime', value)}
                            style={styles.picker}
                            enabled={day.available}
                            dropdownIconColor="#003366"
                          >
                            {timeOptions.map(time => (
                              <Picker.Item key={time} label={time} value={time} />
                            ))}
                          </Picker>
                        </View>
                      </View>
                    </View>
                  )}
                </View>
              ))}
            </View>

            {/* Quick Actions */}
            <View style={styles.quickActions}>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              <View style={styles.actionButtons}>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.availableButton]}
                  onPress={() => {
                    const updatedAvailability = availability.map(day => ({
                      ...day,
                      available: true
                    }));
                    setAvailability(updatedAvailability);
                  }}
                >
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  <Text style={styles.actionButtonText}>Available All Week</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.actionButton, styles.unavailableButton]}
                  onPress={() => {
                    const updatedAvailability = availability.map(day => ({
                      ...day,
                      available: false
                    }));
                    setAvailability(updatedAvailability);
                  }}
                >
                  <Ionicons name="close-circle" size={20} color="#EF4444" />
                  <Text style={styles.actionButtonText}>Unavailable All Week</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {/* Save Button */}
        <TouchableOpacity 
          style={[styles.saveButton, !isAvailable && styles.saveButtonDisabled]}
          onPress={saveAvailability}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="save-outline" size={20} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>
                {isAvailable ? 'Save Availability' : 'Save Status'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    backgroundColor: '#002244',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  headerRight: { width: 32 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  globalAvailability: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
  },
  globalToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  globalToggleLabel: { fontSize: 18, fontWeight: '600', color: '#002244' },
  globalToggleDescription: { fontSize: 14, color: '#64748B', lineHeight: 20 },
  scheduleContainer: { marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#002244', marginBottom: 8 },
  sectionSubtitle: { fontSize: 14, color: '#64748B', marginBottom: 16 },
  dayCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
  },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  dayInfo: { flexDirection: 'row', alignItems: 'center' },
  dayName: { fontSize: 16, fontWeight: '600', color: '#1E293B', marginLeft: 12 },
  dayNameDisabled: { color: '#94A3B8' },
  timeContainer: { flexDirection: 'row', justifyContent: 'space-between' },
  timePicker: { flex: 1, marginHorizontal: 4 },
  timeLabel: { fontSize: 14, color: '#64748B', marginBottom: 6 },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  picker: { height: 50, color: '#000000' },
  quickActions: { marginBottom: 24 },
  actionButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    elevation: 1,
  },
  availableButton: { borderWidth: 1, borderColor: '#10B981' },
  unavailableButton: { borderWidth: 1, borderColor: '#EF4444' },
  actionButtonText: { marginLeft: 8, fontSize: 14, fontWeight: '500', color: '#1E293B' },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#002244',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  saveButtonDisabled: { backgroundColor: '#94A3B8' },
  saveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', marginLeft: 8 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});

export default UpdateAvailability;



// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   TouchableOpacity,
//   StyleSheet,
//   ScrollView,
//   Switch,
//   Alert,
//   ActivityIndicator
// } from 'react-native';
// import Ionicons from 'react-native-vector-icons/Ionicons';
// import { Picker } from '@react-native-picker/picker';
// import AsyncStorage from '@react-native-async-storage/async-storage';

// const API_URL = "http://192.168.100.15:5000:5000/api/availability"; // 🔧 Replace with your backend

// const UpdateAvailability = ({ navigation }) => {
//   const [availability, setAvailability] = useState([]);
//   const [isAvailable, setIsAvailable] = useState(true);
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);

// useEffect(() => {
//   const fetchAvailability = async () => {
//     try {
//       setLoading(true);
//       const response = await fetch("http://192.168.100.15:5000/api/availability/USER_ID"); 
//       // NOTE: use 10.0.2.2 for Android emulator, or your machine IP if using real device
//       const data = await response.json();

//       if (data.success && data.data) {
//         setIsAvailable(data.data.isAvailable);
//         setAvailability(data.data.schedule);
//       } else {
//         // If user has no availability saved, use default
//         setAvailability([
//           { day: "Monday", available: true, startTime: "09:00", endTime: "17:00" },
//           { day: "Tuesday", available: true, startTime: "09:00", endTime: "17:00" },
//           { day: "Wednesday", available: true, startTime: "09:00", endTime: "17:00" },
//           { day: "Thursday", available: true, startTime: "09:00", endTime: "17:00" },
//           { day: "Friday", available: true, startTime: "09:00", endTime: "17:00" },
//           { day: "Saturday", available: false, startTime: "10:00", endTime: "15:00" },
//           { day: "Sunday", available: false, startTime: "10:00", endTime: "15:00" }
//         ]);
//       }
//     } catch (error) {
//       console.error("Error fetching availability:", error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   fetchAvailability();
// }, []);

//   // Generate time options
//   const timeOptions = [];
//   for (let hour = 0; hour < 24; hour++) {
//     for (let minute = 0; minute < 60; minute += 30) {
//       const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
//       timeOptions.push(time);
//     }
//   }

//   const toggleDayAvailability = (index) => {
//     const updatedAvailability = [...availability];
//     updatedAvailability[index].available = !updatedAvailability[index].available;
//     setAvailability(updatedAvailability);
//   };

//   const updateTime = (index, field, value) => {
//     const updatedAvailability = [...availability];
//     updatedAvailability[index][field] = value;
//     setAvailability(updatedAvailability);
//   };

//   const toggleGlobalAvailability = () => {
//     const newStatus = !isAvailable;
//     setIsAvailable(newStatus);

//     if (newStatus) {
//       Alert.alert("Available", "You are now available to receive service requests.");
//     } else {
//       Alert.alert(
//         "Not Available",
//         "You will not receive new service requests until you make yourself available again.",
//         [
//           { text: "Cancel", style: "cancel", onPress: () => setIsAvailable(true) },
//           { text: "Confirm", style: "destructive" }
//         ]
//       );
//     }
//   };

//   const saveAvailability = async () => {
//   setSaving(true);
//   try {
//     const response = await fetch("http://192.168.100.15:5000/api/availability/save", //Replace with device IP
//       {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify({
//         userId: "USER_ID",   // replace with actual logged-in user id
//         isAvailable,
//         schedule: availability,
//       }),
//     });

//     const data = await response.json();

//     if (data.success) {
//       Alert.alert("Success", "Your availability has been updated successfully!");
//       navigation.goBack();
//     } else {
//       Alert.alert("Error", "Failed to update availability.");
//     }
//   } catch (error) {
//     console.error("Save error:", error);
//     Alert.alert("Error", "Failed to update availability. Please try again.");
//   } finally {
//     setSaving(false);
//   }
// };

//   return (
//     <View style={styles.container}>
//       {/* Header */}
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
//           <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
//         </TouchableOpacity>
//         <Text style={styles.title}>Update Availability</Text>
//         <View style={styles.headerRight} />
//       </View>

//       <ScrollView contentContainerStyle={styles.scrollContent}>
//         {/* Global Availability Toggle */}
//         <View style={styles.globalAvailability}>
//           <View style={styles.globalToggleContainer}>
//             <Text style={styles.globalToggleLabel}>
//               {isAvailable ? 'Available for Work' : 'Not Available'}
//             </Text>
//             <Switch
//               value={isAvailable}
//               onValueChange={toggleGlobalAvailability}
//               trackColor={{ false: '#64748B', true: '#002244' }}
//               thumbColor="#FFFFFF"
//             />
//           </View>
//           <Text style={styles.globalToggleDescription}>
//             {isAvailable 
//               ? 'You will receive service requests during your available hours'
//               : 'You will not receive any new service requests'}
//           </Text>
//         </View>

//         {isAvailable && (
//           <>
//             {/* Weekly Schedule */}
//             <View style={styles.scheduleContainer}>
//               <Text style={styles.sectionTitle}>Weekly Schedule</Text>
//               <Text style={styles.sectionSubtitle}>
//                 Set your available days and working hours
//               </Text>

//               {availability.map((day, index) => (
//                 <View key={day.day} style={styles.dayCard}>
//                   <View style={styles.dayHeader}>
//                     <View style={styles.dayInfo}>
//                       <Switch
//                         value={day.available}
//                         onValueChange={() => toggleDayAvailability(index)}
//                         trackColor={{ false: '#64748B', true: '#002244' }}
//                         thumbColor="#FFFFFF"
//                       />
//                       <Text style={[
//                         styles.dayName,
//                         !day.available && styles.dayNameDisabled
//                       ]}>
//                         {day.day}
//                       </Text>
//                     </View>
//                   </View>
//                   {day.available && (
//                     <View style={styles.timeContainer}>
//                       <View style={styles.timePicker}>
//                         <Text style={styles.timeLabel}>From:</Text>
//                         <View style={styles.pickerContainer}>
//                           <Picker
//                             selectedValue={day.startTime}
//                             onValueChange={(value) => updateTime(index, 'startTime', value)}
//                             style={styles.picker}
//                             enabled={day.available}
//                             dropdownIconColor="#002244"
//                           >
//                             {timeOptions.map(time => (
//                               <Picker.Item key={time} label={time} value={time} />
//                             ))}
//                           </Picker>
//                         </View>
//                       </View>

//                       <View style={styles.timePicker}>
//                         <Text style={styles.timeLabel}>To:</Text>
//                         <View style={styles.pickerContainer}>
//                           <Picker
//                             selectedValue={day.endTime}
//                             onValueChange={(value) => updateTime(index, 'endTime', value)}
//                             style={styles.picker}
//                             enabled={day.available}
//                             dropdownIconColor="#002244"
//                           >
//                             {timeOptions.map(time => (
//                               <Picker.Item key={time} label={time} value={time} />
//                             ))}
//                           </Picker>
//                         </View>
//                       </View>
//                     </View>
//                   )}
//                 </View>
//               ))}
//             </View>

//             {/* Quick Actions */}
//             <View style={styles.quickActions}>
//               <Text style={styles.sectionTitle}>Quick Actions</Text>
//               <View style={styles.actionButtons}>
//                 <TouchableOpacity 
//                   style={[styles.actionButton, styles.availableButton]}
//                   onPress={() => {
//                     const updatedAvailability = availability.map(day => ({
//                       ...day,
//                       available: true
//                     }));
//                     setAvailability(updatedAvailability);
//                   }}
//                 >
//                   <Ionicons name="checkmark-circle" size={20} color="#10B981" />
//                   <Text style={styles.actionButtonText}>Available All Week</Text>
//                 </TouchableOpacity>
                
//                 <TouchableOpacity 
//                   style={[styles.actionButton, styles.unavailableButton]}
//                   onPress={() => {
//                     const updatedAvailability = availability.map(day => ({
//                       ...day,
//                       available: false
//                     }));
//                     setAvailability(updatedAvailability);
//                   }}
//                 >
//                   <Ionicons name="close-circle" size={20} color="#EF4444" />
//                   <Text style={styles.actionButtonText}>Unavailable All Week</Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </>
//         )}

//         {/* Save Button */}
//         <TouchableOpacity 
//           style={[styles.saveButton, !isAvailable && styles.saveButtonDisabled]}
//           onPress={saveAvailability}
//           disabled={saving}
//         >
//           {saving ? (
//             <ActivityIndicator size="small" color="#FFFFFF" />
//           ) : (
//             <>
//               <Ionicons name="save-outline" size={20} color="#FFFFFF" />
//               <Text style={styles.saveButtonText}>
//                 {isAvailable ? 'Save Availability' : 'Save Status'}
//               </Text>
//             </>
//           )}
//         </TouchableOpacity>
//       </ScrollView>
//     </View>
//   );
// };

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: '#F1F5F9' },
//   header: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     padding: 13,
//     backgroundColor: '#002244',
//     borderBottomWidth: 1,
//     borderBottomColor: '#E2E8F0',
//   },
//   backButton: { padding: 4 },
//   title: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
//   headerRight: { width: 32 },
//   scrollContent: { padding: 16, paddingBottom: 40 },
//   globalAvailability: {
//     backgroundColor: '#FFFFFF',
//     padding: 20,
//     borderRadius: 12,
//     marginBottom: 20,
//     elevation: 2,
//   },
//   globalToggleContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 8,
//   },
//   globalToggleLabel: { fontSize: 18, fontWeight: '600', color: '#002244' },
//   globalToggleDescription: { fontSize: 14, color: '#64748B', lineHeight: 20 },
//   scheduleContainer: { marginBottom: 20 },
//   sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#002244', marginBottom: 8 },
//   sectionSubtitle: { fontSize: 14, color: '#64748B', marginBottom: 16 },
//   dayCard: {
//     backgroundColor: '#FFFFFF',
//     padding: 16,
//     borderRadius: 12,
//     marginBottom: 12,
//     elevation: 2,
//   },
//   dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
//   dayInfo: { flexDirection: 'row', alignItems: 'center' },
//   dayName: { fontSize: 16, fontWeight: '600', color: '#1E293B', marginLeft: 12 },
//   dayNameDisabled: { color: '#94A3B8' },
//   timeContainer: { flexDirection: 'row', justifyContent: 'space-between' },
//   timePicker: { flex: 1, marginHorizontal: 4 },
//   timeLabel: { fontSize: 14, color: '#64748B', marginBottom: 6 },
//   pickerContainer: {
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     borderRadius: 8,
//     backgroundColor: '#F8FAFC',
//     overflow: 'hidden',
//   },
//   picker: { height: 50, color: '#000000' },
//   quickActions: { marginBottom: 24 },
//   actionButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
//   actionButton: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#FFFFFF',
//     padding: 12,
//     borderRadius: 8,
//     elevation: 1,
//   },
//   availableButton: { borderWidth: 1, borderColor: '#10B981' },
//   unavailableButton: { borderWidth: 1, borderColor: '#EF4444' },
//   actionButtonText: { marginLeft: 8, fontSize: 14, fontWeight: '500', color: '#1E293B' },
//   saveButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#002244',
//     padding: 16,
//     borderRadius: 12,
//     marginBottom: 16,
//   },
//   saveButtonDisabled: { backgroundColor: '#94A3B8' },
//   saveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', marginLeft: 8 },
//   loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' }
// });

// export default UpdateAvailability;


// dummy 
// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   TouchableOpacity,
//   StyleSheet,
//   ScrollView,
//   Switch,
//   Alert,
//   ActivityIndicator
// } from 'react-native';
// import Ionicons from 'react-native-vector-icons/Ionicons';
// import { Picker } from '@react-native-picker/picker';

// const UpdateAvailability = ({ navigation }) => {
//   const [availability, setAvailability] = useState([]);
//   const [isAvailable, setIsAvailable] = useState(true);
//   const [loading, setLoading] = useState(false);
//   const [saving, setSaving] = useState(false);

//   // Initialize availability data
//   useEffect(() => {
//     const initialAvailability = [
//       { day: 'Monday', available: true, startTime: '09:00', endTime: '17:00' },
//       { day: 'Tuesday', available: true, startTime: '09:00', endTime: '17:00' },
//       { day: 'Wednesday', available: true, startTime: '09:00', endTime: '17:00' },
//       { day: 'Thursday', available: true, startTime: '09:00', endTime: '17:00' },
//       { day: 'Friday', available: true, startTime: '09:00', endTime: '17:00' },
//       { day: 'Saturday', available: false, startTime: '10:00', endTime: '15:00' },
//       { day: 'Sunday', available: false, startTime: '10:00', endTime: '15:00' }
//     ];
//     setAvailability(initialAvailability);
//   }, []);

//   const timeOptions = [];
//   for (let hour = 0; hour < 24; hour++) {
//     for (let minute = 0; minute < 60; minute += 30) {
//       const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
//       timeOptions.push(time);
//     }
//   }

//   const toggleDayAvailability = (index) => {
//     const updatedAvailability = [...availability];
//     updatedAvailability[index].available = !updatedAvailability[index].available;
//     setAvailability(updatedAvailability);
//   };

//   const updateTime = (index, field, value) => {
//     const updatedAvailability = [...availability];
//     updatedAvailability[index][field] = value;
//     setAvailability(updatedAvailability);
//   };

//   const toggleGlobalAvailability = () => {
//     setIsAvailable(!isAvailable);
//     if (!isAvailable) {
//       // If making available, restore previous settings
//       Alert.alert(
//         'Available for Work',
//         'You are now available to receive service requests.'
//       );
//     } else {
//       // If making unavailable, confirm
//       Alert.alert(
//         'Not Available',
//         'You will not receive any new service requests until you make yourself available again.',
//         [
//           { text: 'Cancel', style: 'cancel' },
//           { text: 'Confirm', onPress: () => console.log('Made unavailable') }
//         ]
//       );
//     }
//   };

//   const saveAvailability = async () => {
//     setSaving(true);
//     try {
//       // Simulate API call
//       await new Promise(resolve => setTimeout(resolve, 1500));
//       Alert.alert('Success', 'Your availability has been updated successfully!');
//       navigation.goBack();
//     } catch (error) {
//       Alert.alert('Error', 'Failed to update availability. Please try again.');
//     } finally {
//       setSaving(false);
//     }
//   };

//   return (
//     <View style={styles.container}>
//       {/* Header */}
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
//           <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
//         </TouchableOpacity>
//         <Text style={styles.title}>Update Availability</Text>
//         <View style={styles.headerRight} />
//       </View>

//       <ScrollView contentContainerStyle={styles.scrollContent}>
//         {/* Global Availability Toggle */}
//         <View style={styles.globalAvailability}>
//           <View style={styles.globalToggleContainer}>
//             <Text style={styles.globalToggleLabel}>
//               {isAvailable ? 'Available for Work' : 'Not Available'}
//             </Text>
//             <Switch
//               value={isAvailable}
//               onValueChange={toggleGlobalAvailability}
//               trackColor={{ false: '#64748B', true: '#002244' }}
//               thumbColor={isAvailable ? '#FFFFFF' : '#FFFFFF'}
//             />
//           </View>
//           <Text style={styles.globalToggleDescription}>
//             {isAvailable 
//               ? 'You will receive service requests during your available hours'
//               : 'You will not receive any new service requests'
//             }
//           </Text>
//         </View>

//         {isAvailable && (
//           <>
//             {/* Weekly Schedule */}
//             <View style={styles.scheduleContainer}>
//               <Text style={styles.sectionTitle}>Weekly Schedule</Text>
//               <Text style={styles.sectionSubtitle}>
//                 Set your available days and working hours
//               </Text>

//               {availability.map((day, index) => (
//                 <View key={day.day} style={styles.dayCard}>
//                   <View style={styles.dayHeader}>
//                     <View style={styles.dayInfo}>
//                       <Switch
//                         value={day.available}
//                         onValueChange={() => toggleDayAvailability(index)}
//                         trackColor={{ false: '#64748B', true: '#002244' }}
//                         thumbColor={day.available ? '#FFFFFF' : '#FFFFFF'}
//                       />
//                       <Text style={[
//                         styles.dayName,
//                         !day.available && styles.dayNameDisabled
//                       ]}>
//                         {day.day}
//                       </Text>
//                     </View>
//                   </View>
//                   {day.available && (
//                     <View style={styles.timeContainer}>
//                       <View style={styles.timePicker}>
//                         <Text style={styles.timeLabel}>From:</Text>
//                         <View style={styles.pickerContainer}>
//                           <Picker
//                             selectedValue={day.startTime}
//                             onValueChange={(value) => updateTime(index, 'startTime', value)}
//                             style={styles.picker}
//                             enabled={day.available}
//                             dropdownIconColor="#002244"
//                           >
//                             {timeOptions.map(time => (
//                               <Picker.Item 
//                                 key={time} 
//                                 label={time} 
//                                 value={time} 
//                                 color="#FFFFFF" // Changed to black for better visibility
//                               />
//                             ))}
//                           </Picker>
//                         </View>
//                       </View>

//                       <View style={styles.timePicker}>
//                         <Text style={styles.timeLabel}>To:</Text>
//                         <View style={styles.pickerContainer}>
//                           <Picker
//                             selectedValue={day.endTime}
//                             onValueChange={(value) => updateTime(index, 'endTime', value)}
//                             style={styles.picker}
//                             enabled={day.available}
//                             dropdownIconColor="#002244"
//                           >
//                             {timeOptions.map(time => (
//                               <Picker.Item 
//                                 key={time} 
//                                 label={time} 
//                                 value={time} 
//                                 color="#FFFFFF" // Changed to black for better visibility
//                               />
//                             ))}
//                           </Picker>
//                         </View>
//                       </View>
//                     </View>
//                   )}
//                 </View>
//               ))}
//             </View>

//             {/* Quick Actions */}
//             <View style={styles.quickActions}>
//               <Text style={styles.sectionTitle}>Quick Actions</Text>
//               <View style={styles.actionButtons}>
//                 <TouchableOpacity 
//                   style={[styles.actionButton, styles.availableButton]}
//                   onPress={() => {
//                     const updatedAvailability = availability.map(day => ({
//                       ...day,
//                       available: true
//                     }));
//                     setAvailability(updatedAvailability);
//                   }}
//                 >
//                   <Ionicons name="checkmark-circle" size={20} color="#10B981" />
//                   <Text style={styles.actionButtonText}>Available All Week</Text>
//                 </TouchableOpacity>
                
//                 <TouchableOpacity 
//                   style={[styles.actionButton, styles.unavailableButton]}
//                   onPress={() => {
//                     const updatedAvailability = availability.map(day => ({
//                       ...day,
//                       available: false
//                     }));
//                     setAvailability(updatedAvailability);
//                   }}
//                 >
//                   <Ionicons name="close-circle" size={20} color="#EF4444" />
//                   <Text style={styles.actionButtonText}>Unavailable All Week</Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </>
//         )}

//         {/* Save Button */}
//         <TouchableOpacity 
//           style={[styles.saveButton, !isAvailable && styles.saveButtonDisabled]}
//           onPress={saveAvailability}
//           disabled={saving || !isAvailable}
//         >
//           {saving ? (
//             <ActivityIndicator size="small" color="#FFFFFF" />
//           ) : (
//             <>
//               <Ionicons name="save-outline" size={20} color="#FFFFFF" />
//               <Text style={styles.saveButtonText}>
//                 {isAvailable ? 'Save Availability' : 'Save Status'}
//               </Text>
//             </>
//           )}
//         </TouchableOpacity>

//         {!isAvailable && (
//           <Text style={styles.unavailableNote}>
//             You are currently not available for work. Toggle the switch above to start receiving service requests.
//           </Text>
//         )}
//       </ScrollView>
//     </View>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F1F5F9',
//   },
//   header: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     padding: 15,
//     backgroundColor: '#002244',
//     borderBottomWidth: 1,
//     borderBottomColor: '#E2E8F0',
//   },
//   backButton: {
//     padding: 4,
//   },
//   title: {
//     fontSize: 20,
//     fontWeight: 'bold',
//     color: '#FFFFFF',
//   },
//   headerRight: {
//     width: 32,
//   },
//   scrollContent: {
//     padding: 16,
//     paddingBottom: 40,
//   },
//   globalAvailability: {
//     backgroundColor: '#FFFFFF',
//     padding: 20,
//     borderRadius: 12,
//     marginBottom: 20,
//     elevation: 2,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//   },
//   globalToggleContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 8,
//   },
//   globalToggleLabel: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: '#002244',
//   },
//   globalToggleDescription: {
//     fontSize: 14,
//     color: '#64748B',
//     lineHeight: 20,
//   },
//   scheduleContainer: {
//     marginBottom: 20,
//   },
//   sectionTitle: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     color: '#002244',
//     marginBottom: 8,
//   },
//   sectionSubtitle: {
//     fontSize: 14,
//     color: '#64748B',
//     marginBottom: 16,
//   },
//   dayCard: {
//     backgroundColor: '#FFFFFF',
//     padding: 16,
//     borderRadius: 12,
//     marginBottom: 12,
//     elevation: 2,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//   },
//   dayHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 12,
//   },
//   dayInfo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   dayName: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#1E293B',
//     marginLeft: 12,
//   },
//   dayNameDisabled: {
//     color: '#94A3B8',
//   },
//   applyButton: {
//     padding: 6,
//     borderRadius: 6,
//   },
//   timeContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//   },
//   timePicker: {
//     flex: 1,
//     marginHorizontal: 4,
//   },
//   timeLabel: {
//     fontSize: 14,
//     color: '#64748B',
//     marginBottom: 6,
//   },
//   pickerContainer: {
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     borderRadius: 8,
//     backgroundColor: '#F8FAFC',
//     overflow: 'hidden',
//   },
//   picker: {
//     height: 50,
//     color: '#000000', // Changed to black for better visibility
//   },
//   quickActions: {
//     marginBottom: 24,
//   },
//   actionButtons: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     gap: 12,
//   },
//   actionButton: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#FFFFFF',
//     padding: 12,
//     borderRadius: 8,
//     elevation: 1,
//   },
//   availableButton: {
//     borderWidth: 1,
//     borderColor: '#10B981',
//   },
//   unavailableButton: {
//     borderWidth: 1,
//     borderColor: '#EF4444',
//   },
//   actionButtonText: {
//     marginLeft: 8,
//     fontSize: 14,
//     fontWeight: '500',
//     color: '#1E293B',
//   },
//   saveButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#002244',
//     padding: 16,
//     borderRadius: 12,
//     marginBottom: 16,
//   },
//   saveButtonDisabled: {
//     backgroundColor: '#94A3B8',
//   },
//   saveButtonText: {
//     color: '#FFFFFF',
//     fontSize: 16,
//     fontWeight: '600',
//     marginLeft: 8,
//   },
//   unavailableNote: {
//     textAlign: 'center',
//     color: '#64748B',
//     fontSize: 14,
//     lineHeight: 20,
//   },
// });

// export default UpdateAvailability;
