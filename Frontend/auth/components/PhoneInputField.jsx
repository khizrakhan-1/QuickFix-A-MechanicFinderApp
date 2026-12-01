import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import PhoneInput from 'react-native-phone-number-input';

const PhoneInputField = React.forwardRef(({ 
  value, 
  onChangeText, 
  onChangeFormattedText,
  error,
  onBlur
}, ref) => {
  const [countryCode, setCountryCode] = useState('US');
  const [maxLength, setMaxLength] = useState(15); // Default max length
  const [validationError, setValidationError] = useState(null);
  const [rawValue, setRawValue] = useState('');

  // Country-specific phone number length requirements
  const countryPhoneLengths = {
    PK: 10,  // Pakistan
    IN: 10,  // India
    US: 10,  // USA
    GB: 10,  // UK
    CA: 10,  // Canada
    AU: 9,   // Australia
    // Add more countries as needed
  };

  useEffect(() => {
    // Validate phone number when country code changes
    if (rawValue) {
      validatePhoneNumber(rawValue);
    }
  }, [countryCode]);

  const validatePhoneNumber = (number) => {
    // First check if it contains only numbers
    const isValidNumber = /^[0-9]*$/.test(number);
    if (!isValidNumber) {
      setValidationError('Only numbers are allowed');
      return false;
    }

    // Then check country-specific length
    if (countryPhoneLengths[countryCode]) {
      const expectedLength = countryPhoneLengths[countryCode];
      
      if (number.length !== expectedLength) {
        setValidationError(`Phone number must be ${expectedLength} digits for selected country`);
        return false;
      }
    }
    
    setValidationError(null);
    return true;
  };

  const handleCountryChange = (country) => {
    setCountryCode(country.cca2);
    setMaxLength(countryPhoneLengths[country.cca2] || 15);
    setValidationError(null); // Reset error on country change
  };

  const handleTextChange = (text) => {
    // Remove any non-numeric characters
    const cleanedText = text.replace(/[^0-9]/g, '');
    setRawValue(cleanedText);
    onChangeText(cleanedText);
    
    // Validate the cleaned input
    validatePhoneNumber(cleanedText);
  };

  const finalError = error || validationError;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Phone Number</Text>
      <PhoneInput
        ref={ref}
        value={rawValue}
        defaultCode="US"
        layout="first"
        placeholder=" "
        onChangeText={handleTextChange}
        onChangeFormattedText={onChangeFormattedText}
        onChangeCountry={handleCountryChange}
        containerStyle={[
          styles.phoneContainer,
          finalError && styles.errorContainer
        ]}
        textContainerStyle={styles.textContainer}
        textInputProps={{
          placeholderTextColor: '#999',
          onBlur: onBlur,
          keyboardType: 'phone-pad', // Always use phone-pad for consistent numeric input
          maxLength: maxLength,
          value: rawValue, // Controlled component
        }}
        codeTextStyle={styles.codeText}
        flagButtonStyle={styles.flagButton}
      />
      {finalError && <Text style={styles.errorText}>{finalError}</Text>}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    width: '100%'
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    color: '#333',
    fontWeight: '500'
  },
  phoneContainer: {
    width: '100%',
    height: 50,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd'
  },
  errorContainer: {
    borderColor: 'red'
  },
  textContainer: {
    backgroundColor: '#f8f9fa',
    paddingVertical: 0,
    borderRadius: 10
  },
  textInput: {
    height: 48,
    color: '#333',
    fontSize: 16
  },
  codeText: {
    fontSize: 16
  },
  flagButton: {
    width: 60
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 5
  }
});

export default PhoneInputField;