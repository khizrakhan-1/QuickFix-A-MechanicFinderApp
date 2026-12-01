import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';

const UserTypeSelector = ({ 
  options, 
  selectedValue, 
  onSelect,
  containerStyle = {},
  buttonStyle = {},
  activeButtonStyle = {},
  textStyle = {},
  activeTextStyle = {}
}) => {
  return (
    <View style={[styles.container, containerStyle]}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.value}
          style={[
            styles.button,
            buttonStyle,
            selectedValue === option.value && [
              styles.activeButton,
              activeButtonStyle
            ]
          ]}
          onPress={() => onSelect(option.value)}
        >
          <Text style={[
            styles.text,
            textStyle,
            selectedValue === option.value && [
              styles.activeText,
              activeTextStyle
            ]
          ]}>
            {option.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 15
  },
  button: {
    flex: 1,
    padding: 12,
    marginHorizontal: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    backgroundColor: '#fff'
  },
  activeButton: {
    borderColor: '#003366',
    backgroundColor: 'rgba(0, 51, 102, 0.1)'
  },
  text: {
    fontSize: 14,
    color: '#666'
  },
  activeText: {
    color: '#003366',
    fontWeight: '600'
  }
});

export default UserTypeSelector;