// import React, { useEffect, useState } from "react";
// import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
// import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
// import Icon from 'react-native-vector-icons/Ionicons';
// import SimpleLineIcons from 'react-native-vector-icons/SimpleLineIcons';
// import axios from "axios";
// import { SafeAreaView } from "react-native-safe-area-context";

// const MechanicWallet = ({ navigation }) => {
//     const [wallet, setWallet] = useState(null);
//     const [loading, setLoading] = useState(true);

//     useEffect(() => {
//         fetchWallet();
//     }, []);

//     const fetchWallet = async () => {
//         try {
//             const response = await axios.get(`http://your-server-ip:PORT/api/wallet/${mechanicId}`);
//             setWallet(response.data);
//         } catch (error) {
//             console.error("Error fetching wallet:", error.message);
//         } finally {
//             setLoading(false);
//         }
//     };

//     const requestWithdrawal = async () => {
//         try {
//             await axios.post(`http://your-server-ip:PORT/api/wallet/withdraw`, { mechanicId, amount: wallet.balance });
//             fetchWallet(); // refresh wallet after withdrawal
//         } catch (error) {
//             console.error("Error requesting withdrawal:", error.message);
//         }
//     };

//     const renderTransaction = ({ item }) => (
//         <View style={styles.transaction}>
//             <Text style={styles.transText}>{item.description}</Text>
//             <Text style={{ color: item.type === "credit" ? "green" : "red" }}>
//                 {item.type === "credit" ? `+${item.amount}` : `-${item.amount}`} PKR
//             </Text>
//         </View>
//     );

//     if (loading) return <ActivityIndicator size="large" color="#4CAF50" style={{ flex: 1 }} />;

//     return (
//         <SafeAreaView style={styles.container}>

//             <View style={styles.container}>
//                 <View style={styles.topSection}>
//                     <View style={styles.header}>
//                         <TouchableOpacity onPress={() => navigation.goBack()}>
//                             <MaterialCommunityIcons name="arrow-left" size={30} color="#FFFFFF" />
//                         </TouchableOpacity>
//                         <Text style={styles.title}>MY  Wallet</Text>
//                     </View>
//                 </View>

//                 <View style={styles.divider} />

//                 <View style={styles.balanceCard}>
//                     <Text style={styles.label}>Available Balance</Text>
//                     <Text style={styles.amount}>{wallet?.balance} PKR</Text>
//                     <Text style={styles.label}>Pending Withdrawal</Text>
//                     <Text style={styles.pending}>{wallet?.pending} PKR</Text>
//                 </View>

//                 <TouchableOpacity style={styles.button} onPress={requestWithdrawal} disabled={wallet?.balance <= 0}>
//                     <Text style={styles.buttonText}>Request Withdrawal</Text>
//                 </TouchableOpacity>

//                 <Text style={styles.historyTitle}>Transaction History</Text>
//                 <FlatList
//                     data={wallet?.transactions}
//                     keyExtractor={(item, index) => index.toString()}
//                     renderItem={renderTransaction}
//                 />
//             </View>

//             <View style={styles.bottomNav}>
//                 <TouchableOpacity onPress={() => navigation.navigate('MechanicDashboard')}>
//                     <SimpleLineIcons name="home" size={26} color="#002244" />
//                 </TouchableOpacity>
//                 <TouchableOpacity onPress={() => navigation.navigate('MechanicWallet')}>
//                     <Icon name="wallet-outline" size={26} color="#002244" />
//                 </TouchableOpacity>
//                 <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
//                     <Icon name="settings-outline" size={26} color="#002244" />
//                 </TouchableOpacity>
//             </View>
//         </SafeAreaView>
//     );
// };

// export default MechanicWallet;

// const styles = StyleSheet.create({
//     container: {
//         flex: 1,
//         backgroundColor: "#fff",
//     },
//     topSection: {
//         backgroundColor: '#002244',
//         paddingVertical: 13,
//         paddingHorizontal: 18,
//     },
//     header: {
//         flexDirection: 'row',
//         justifyContent: 'space-between',
//         alignItems: 'center',
//     },
//     title: {
//         fontSize: 22,
//         color: '#FFFFFF',
//         paddingRight: 110,
//     },
//     divider: {
//         height: 1,
//         backgroundColor: '#ccc',
//     },
//     balanceCard: {
//         backgroundColor: "#E3F2FD",
//         padding: 20,
//         borderRadius: 12,
//         marginBottom: 20,
//         alignItems: "center",
//         margin: 20

//     },
//     label: { fontSize: 16, color: "#333" },
//     amount: { fontSize: 22, fontWeight: "bold", color: "#4CAF50" },
//     pending: { fontSize: 16, fontWeight: "600", color: "#FF9800" },
//     button: {
//         backgroundColor: "#002244",
//         padding: 12,
//         borderRadius: 10,
//         alignItems: "center",
//         marginBottom: 20,
//         margin: 20
//     },
//     buttonText: {
//         color: "#fff", fontSize: 18, fontWeight: "bold"
//     },
//     historyTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10, marginLeft: 20 },
//     transaction: {
//         flexDirection: "row",
//         justifyContent: "space-between",
//         padding: 12,
//         borderBottomWidth: 1,
//         borderColor: "#ddd",
//     },
//     transText: { fontSize: 16 },
//     bottomNav: {
//         flexDirection: 'row',
//         justifyContent: 'space-around',
//         paddingVertical: 12,
//         borderTopWidth: 1,
//         borderTopColor: '#ccc',
//         backgroundColor: '#fff',
//     },
// });
