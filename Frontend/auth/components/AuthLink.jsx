import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

const AuthLink = ({ 
  text, 
  linkText, 
  onPress, 
  textStyle = {}, 
  linkStyle = {} 
}) => {
  return (
    <TouchableOpacity 
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.text, textStyle]}>{text}</Text>
      <Text style={[styles.link, linkStyle]}>{linkText}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20
  },
  text: {
    color: '#666',
    fontSize: 14
  },
  link: {
    color: '#003366',
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 5
  }
});

export default AuthLink;