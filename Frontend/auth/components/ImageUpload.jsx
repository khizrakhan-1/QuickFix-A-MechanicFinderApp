// components/ImageUpload.js
import React, { useState } from 'react';
import { View, TouchableOpacity, Text, Image, Alert } from 'react-native';
import { ImageUploader } from '../utils/imageUploader';
import Icon from 'react-native-vector-icons/MaterialIcons';

const ImageUpload = ({ onImageSelect, maxImages = 1, existingImages = [] }) => {
  const [images, setImages] = useState(existingImages);
  const [uploading, setUploading] = useState(false);

  const handleImagePick = async (useCamera = false) => {
    try {
      setUploading(true);
      
      const image = useCamera 
        ? await ImageUploader.captureImage() 
        : await ImageUploader.pickImage();
      
      if (image) {
        if (images.length >= maxImages) {
          Alert.alert('Limit reached', `Maximum ${maxImages} images allowed`);
          return;
        }

        // For small images (profile pictures), convert to Base64
        if (maxImages === 1 && image.fileSize < 1024 * 1024) { // < 1MB
          const base64Image = await ImageUploader.imageToBase64(image.uri);
          setImages([base64Image]);
          onImageSelect([base64Image]);
        } else {
          // For larger images, upload to server
          const result = await ImageUploader.uploadImage(
            image.uri, 
            '/api/upload', 
            'image'
          );
          
          const newImages = [...images, result.url];
          setImages(newImages);
          onImageSelect(newImages);
        }
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
    onImageSelect(newImages);
  };

  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {images.map((img, index) => (
          <View key={index} style={{ margin: 5, position: 'relative' }}>
            <Image 
              source={{ uri: img }} 
              style={{ width: 100, height: 100, borderRadius: 8 }}
              resizeMode="cover"
            />
            <TouchableOpacity 
              style={{ 
                position: 'absolute', 
                top: -10, 
                right: -10, 
                backgroundColor: 'red', 
                borderRadius: 12,
                width: 24,
                height: 24,
                justifyContent: 'center',
                alignItems: 'center'
              }}
              onPress={() => removeImage(index)}
            >
              <Icon name="close" size={16} color="white" />
            </TouchableOpacity>
          </View>
        ))}
        
        {images.length < maxImages && (
          <>
            <TouchableOpacity 
              style={{
                width: 100,
                height: 100,
                borderWidth: 1,
                borderColor: '#ccc',
                borderRadius: 8,
                justifyContent: 'center',
                alignItems: 'center',
                margin: 5
              }}
              onPress={() => handleImagePick(false)}
              disabled={uploading}
            >
              <Icon name="photo-library" size={30} color="#666" />
              <Text style={{ fontSize: 12, color: '#666', marginTop: 5 }}>
                Gallery
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={{
                width: 100,
                height: 100,
                borderWidth: 1,
                borderColor: '#ccc',
                borderRadius: 8,
                justifyContent: 'center',
                alignItems: 'center',
                margin: 5
              }}
              onPress={() => handleImagePick(true)}
              disabled={uploading}
            >
              <Icon name="camera-alt" size={30} color="#666" />
              <Text style={{ fontSize: 12, color: '#666', marginTop: 5 }}>
                Camera
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
      
      {uploading && (
        <Text style={{ color: '#666', marginTop: 10 }}>Uploading...</Text>
      )}
    </View>
  );
};

export default ImageUpload;