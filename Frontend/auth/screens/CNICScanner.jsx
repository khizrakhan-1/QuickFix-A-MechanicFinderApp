import React, { useState, useRef } from 'react';
import { View, Text, Button, StyleSheet, PermissionsAndroid } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { scanOCR } from 'react-native-mlkit-ocr';

const CNICScanner = ({ onScanComplete }) => {
  const [hasPermission, setHasPermission] = useState(null);
  const [scannedData, setScannedData] = useState(null);
  const cameraRef = useRef(null);

  // Request camera permissions
  const requestPermissions = async () => {
    const status = await Camera.requestCameraPermission();
    setHasPermission(status === 'granted');
  };

  // Capture and process CNIC
  const captureCNIC = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePhoto();
      const result = await scanOCR(photo.path);
      
      // Extract CNIC fields (adjust regex for your country's format)
      const cnicNumber = result.text.match(/[0-9]{5}-[0-9]{7}-[0-9]{1}/)?.[0]; // Pakistani CNIC format
      const name = result.text.match(/Name: (.+)/)?.[1];
      
      if (cnicNumber) {
        setScannedData({ cnicNumber, name });
        onScanComplete({ cnicNumber, name }); // Pass data to parent
      } else {
        alert('CNIC not detected. Try again.');
      }
    }
  };

  if (hasPermission === null) {
    return <Button title="Request Camera Access" onPress={requestPermissions} />;
  }

  if (hasPermission === false) {
    return <Text>Camera permission denied</Text>;
  }

  const device = useCameraDevice('back');

  return (
    <View style={styles.container}>
      <Camera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        photo={true}
      />
      <View style={styles.overlay}>
        <Button title="Scan CNIC" onPress={captureCNIC} />
        {scannedData && (
          <View style={styles.result}>
            <Text>CNIC: {scannedData.cnicNumber}</Text>
            <Text>Name: {scannedData.name || 'Not detected'}</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  overlay: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
  },
  result: {
    backgroundColor: 'white',
    padding: 10,
    marginTop: 10,
  },
});

export default CNICScanner;