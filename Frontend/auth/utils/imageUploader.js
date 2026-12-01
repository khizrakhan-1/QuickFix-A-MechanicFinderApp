// utils/imageUploader.js
import { Platform } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import RNFetchBlob from 'rn-fetch-blob';

export class ImageUploader {
  static async pickImage(options = {}) {
    const defaultOptions = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false
    };

    try {
      const result = await launchImageLibrary({ ...defaultOptions, ...options });
      
      if (result.didCancel) return null;
      if (result.errorCode) throw new Error(result.errorMessage);
      
      return result.assets[0];
    } catch (error) {
      throw new Error(`Image selection failed: ${error.message}`);
    }
  }

  static async captureImage(options = {}) {
    const defaultOptions = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false,
      cameraType: 'back'
    };

    try {
      const result = await launchCamera({ ...defaultOptions, ...options });
      
      if (result.didCancel) return null;
      if (result.errorCode) throw new Error(result.errorMessage);
      
      return result.assets[0];
    } catch (error) {
      throw new Error(`Camera capture failed: ${error.message}`);
    }
  }

  static async uploadImage(uri, endpoint, fieldName = 'image') {
    try {
      // Convert image to FormData
      const formData = new FormData();
      
      // Extract file name and type from URI
      const fileType = this.getFileType(uri);
      const fileName = this.generateFileName(uri, fileType);
      
      formData.append(fieldName, {
        uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
        type: fileType,
        name: fileName
      });

      // Upload to server
      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      throw new Error(`Image upload failed: ${error.message}`);
    }
  }

  static getFileType(uri) {
    const extension = uri.split('.').pop().toLowerCase();
    const typeMap = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp'
    };
    return typeMap[extension] || 'image/jpeg';
  }

  static generateFileName(uri, fileType) {
    const timestamp = Date.now();
    const extension = fileType.split('/')[1];
    return `image_${timestamp}.${extension}`;
  }

  // Convert image to Base64 for small profile pictures
  static async imageToBase64(uri) {
    try {
      const response = await RNFetchBlob.fs.readFile(uri, 'base64');
      return `data:image/jpeg;base64,${response}`;
    } catch (error) {
      throw new Error(`Base64 conversion failed: ${error.message}`);
    }
  }
}