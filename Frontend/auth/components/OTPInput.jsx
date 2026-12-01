import React, { useRef, useEffect } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';

const OTPInput = ({ 
  length = 6, 
  value = [], 
  onChange, 
  onComplete,
  style = {},
  inputStyle = {}
}) => {
  const inputsRef = useRef([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  const handleChange = (text, index) => {
    if (!/^\d*$/.test(text)) return;
    
    const newValue = [...value];
    newValue[index] = text;
    onChange(newValue);

    if (text && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }

    if (index === length - 1 && text) {
      onComplete?.();
    }
  };

  const handleKeyPress = ({ nativeEvent }, index) => {
    if (nativeEvent.key === 'Backspace' && !value[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <View style={[styles.container, style]}>
      {Array(length).fill().map((_, index) => (
        <TextInput
          key={index}
          ref={ref => (inputsRef.current[index] = ref)}
          style={[
            styles.input,
            value[index] && styles.filledInput,
            inputStyle
          ]}
          maxLength={1}
          keyboardType="number-pad"
          value={value[index]}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          selectTextOnFocus
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 20
  },
  input: {
    aspectRatio: 1,
    flex: 1,
    marginHorizontal: 5,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold'
  },
  filledInput: {
    borderColor: '#003366'
  }
});

export default OTPInput;