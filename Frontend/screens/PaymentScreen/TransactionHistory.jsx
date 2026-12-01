import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, SectionList } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
import Ionicons from 'react-native-vector-icons/Ionicons';

const TransactionHistory = ({ navigation }) => {
  const [activeFilter, setActiveFilter] = useState('all');

  // Sample transaction data grouped by date
  const transactionData = [
    {
      title: 'Today',
      data: [
        { id: '1', amount: 150.00, service: 'Oil Change', type: 'credit', time: '10:30 AM' },
        { id: '2', amount: 25.00, service: 'Withdrawal', type: 'debit', time: '2:45 PM' },
      ],
    },
    {
      title: 'Yesterday',
      data: [
        { id: '3', amount: 85.50, service: 'Brake Repair', type: 'credit', time: '9:15 AM' },
        { id: '4', amount: 45.00, service: 'Tire Rotation', type: 'credit', time: '3:30 PM' },
      ],
    },
    {
      title: 'Last Week',
      data: [
        { id: '5', amount: 120.00, service: 'Battery Replacement', type: 'credit', time: 'Jun 12' },
        { id: '6', amount: 30.00, service: 'Withdrawal', type: 'debit', time: 'Jun 10' },
      ],
    },
  ];

  const filteredData = activeFilter === 'all' 
    ? transactionData 
    : transactionData.map(section => ({
        ...section,
        data: section.data.filter(item => item.type === activeFilter)
      })).filter(section => section.data.length > 0);

  const renderTransactionItem = ({ item }) => (
    <View style={styles.transactionItem}>
      <View style={styles.transactionIcon}>
        <Ionicons 
          name={item.type === 'credit' ? 'arrow-down-circle' : 'arrow-up-circle'} 
          size={24} 
          color={item.type === 'credit' ? '#10B981' : '#EF4444'} 
        />
      </View>
      <View style={styles.transactionDetails}>
        <Text style={styles.transactionService}>{item.service}</Text>
        <Text style={styles.transactionTime}>{item.time}</Text>
      </View>
      <Text 
        style={[
          styles.transactionAmount,
          item.type === 'credit' ? styles.credit : styles.debit
        ]}
      >
        {item.type === 'credit' ? '+' : '-'}${item.amount.toFixed(2)}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transaction History</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, activeFilter === 'all' && styles.activeFilter]}
          onPress={() => setActiveFilter('all')}
        >
          <Text style={[styles.filterText, activeFilter === 'all' && styles.activeFilterText]}>All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, activeFilter === 'credit' && styles.activeFilter]}
          onPress={() => setActiveFilter('credit')}
        >
          <Text style={[styles.filterText, activeFilter === 'credit' && styles.activeFilterText]}>Earnings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, activeFilter === 'debit' && styles.activeFilter]}
          onPress={() => setActiveFilter('debit')}
        >
          <Text style={[styles.filterText, activeFilter === 'debit' && styles.activeFilterText]}>Withdrawals</Text>
        </TouchableOpacity>
      </View>

      <SectionList
        sections={filteredData}
        keyExtractor={(item) => item.id}
        renderItem={renderTransactionItem}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.sectionHeader}>{title}</Text>
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt" size={50} color="#CBD5E1" />
            <Text style={styles.emptyText}>No transactions found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#002244',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  filterButton: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  activeFilter: {
    backgroundColor: '#002244',
  },
  filterText: {
    fontSize: 14,
    color: '#64748B',
  },
  activeFilterText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 20,
  },
  sectionHeader: {
    backgroundColor: '#F8FAFC',
    paddingVertical: 8,
    paddingHorizontal: 15,
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 10,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  transactionIcon: {
    marginRight: 15,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionService: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1E293B',
  },
  transactionTime: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 3,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  credit: {
    color: '#10B981',
  },
  debit: {
    color: '#EF4444',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#94A3B8',
    marginTop: 15,
  },
});

export default TransactionHistory;