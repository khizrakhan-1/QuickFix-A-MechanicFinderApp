import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Platform,
  RefreshControl,
  LayoutAnimation,
  UIManager
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

const RecommendationScreen = ({ navigation }) => {
  const [services, setServices] = useState([
    { 
      id: '1', 
      name: 'Oil Change', 
      description: 'Recommended every 5,000 km or 3 months',
      detailedDescription: 'Regular oil changes are crucial for engine health. Fresh oil lubricates engine components, reduces friction, prevents overheating, and helps remove harmful particles. Neglecting oil changes can lead to decreased fuel efficiency and serious engine damage.',
      icon: 'oil-can',
      iconLib: 'FontAwesome5',
      priority: 'high',
      expanded: false
    },
    { 
      id: '2', 
      name: 'Tire Rotation', 
      description: 'Recommended every 10,000 km',
      detailedDescription: 'Rotating your tires ensures even wear across all four tires, extending their lifespan and improving traction. Different wheel positions (front, rear, left, right) experience different wear patterns. Regular rotation helps maintain balanced handling and performance.',
      icon: 'car',
      iconLib: 'FontAwesome5',
      priority: 'medium',
      expanded: false
    },
    { 
      id: '3', 
      name: 'Brake Fluid Flush', 
      description: 'Recommended every 2 years',
      detailedDescription: 'Brake fluid is hygroscopic, meaning it absorbs moisture over time. This moisture can lead to corrosion in the brake system and reduced braking performance. A complete flush replaces old fluid with fresh fluid to maintain optimal braking safety.',
      icon: 'warning',
      iconLib: 'Ionicons',
      priority: 'high',
      expanded: false
    },
    { 
      id: '4', 
      name: 'Battery Check', 
      description: 'Recommended before winter season',
      detailedDescription: 'Cold weather reduces battery capacity and makes starting more difficult. A battery test checks voltage, cold cranking amps, and overall health. Weak batteries often fail in extreme cold, leaving you stranded. Preventive replacement is cheaper than a tow truck.',
      icon: 'battery-full',
      iconLib: 'Ionicons',
      priority: 'low',
      expanded: false
    },
    { 
      id: '5', 
      name: 'Spark Plug Replacement', 
      description: 'Recommended every 30,000 km',
      detailedDescription: 'Spark plugs ignite the air-fuel mixture in your engine. Worn plugs cause misfires, reduced fuel economy, rough idling, and difficulty starting. Modern iridium or platinum plugs last longer than traditional copper plugs but still need periodic replacement.',
      icon: 'tools',
      iconLib: 'FontAwesome5',
      priority: 'medium',
      expanded: false
    },
    { 
      id: '6', 
      name: 'Coolant Flush', 
      description: 'Recommended every 50,000 km',
      detailedDescription: 'Engine coolant (antifreeze) regulates engine temperature and prevents freezing in winter. Over time, coolant loses its protective properties and can become acidic, potentially damaging your radiator, water pump, and engine. A flush removes old coolant and contaminants.',
      icon: 'thermometer-half',
      iconLib: 'FontAwesome5',
      priority: 'medium',
      expanded: false
    },
  ]);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const loadFonts = async () => {
      await Promise.all([
        FontAwesome.loadFont(),
        FontAwesome5.loadFont(),
        Ionicons.loadFont(),
      ]);
    };
    loadFonts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1500);
  };

  const toggleExpand = (id) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    
    const updatedServices = services.map(service => {
      if (service.id === id) {
        return { ...service, expanded: !service.expanded };
      }
      return { ...service, expanded: false };
    });
    
    setServices(updatedServices);
  };

  const renderPriorityIndicator = (priority) => {
    let color;
    switch(priority) {
      case 'high': color = '#e74c3c'; break;
      case 'medium': color = '#f39c12'; break;
      default: color = '#2ecc71';
    }
    return (
      <View style={[styles.priorityIndicator, { backgroundColor: color }]} />
    );
  };

  const renderIcon = (icon, iconLib) => {
    const props = { name: icon, size: 24, color: "#3F51B5" };
    
    switch(iconLib) {
      case 'FontAwesome':
        return <FontAwesome {...props} />;
      case 'FontAwesome5':
        return <FontAwesome5 {...props} />;
      case 'Ionicons':
        return <Ionicons {...props} />;
      default:
        return <FontAwesome5 name="question-circle" {...props} />;
    }
  };

  const renderServiceItem = ({ item }) => (
    <View style={styles.serviceItem}>
      <TouchableOpacity 
        style={styles.serviceHeader}
        onPress={() => toggleExpand(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.serviceIcon}>
          {renderIcon(item.icon, item.iconLib)}
        </View>
        
        <View style={styles.serviceInfo}>
          <View style={styles.serviceTitleRow}>
            <Text style={styles.serviceName}>{item.name}</Text>
            {renderPriorityIndicator(item.priority)}
          </View>
          <Text style={styles.serviceDescription}>{item.description}</Text>
        </View>
        
        <Ionicons 
          name={item.expanded ? "chevron-up" : "chevron-down"} 
          size={20} 
          color="#999" 
        />
      </TouchableOpacity>
      
      {item.expanded && (
        <View style={styles.detailsContainer}>
          <Text style={styles.detailedDescription}>{item.detailedDescription}</Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={services}
        keyExtractor={(item) => item.id}
        renderItem={renderServiceItem}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3F51B5']}
            tintColor="#3F51B5"
          />
        }
        ListHeaderComponent={
          <View style={styles.headerIconContainer}>
            <FontAwesome5 
              name="tools" 
              size={60} 
              color="#3F51B5" 
              style={styles.headerIcon}
            />
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  headerIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
  },
  headerIcon: {
    opacity: 0.7,
  },
  listContainer: {
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  serviceItem: {
    backgroundColor: 'white',
    borderRadius: 10,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  serviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
  },
  serviceIcon: {
    backgroundColor: '#EBEEFD',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginRight: 10,
  },
  serviceDescription: {
    fontSize: 14,
    color: '#666',
  },
  priorityIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  detailsContainer: {
    padding: 15,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  detailedDescription: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
});

export default RecommendationScreen;