import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Linking,
  Platform
} from 'react-native';
import { WebView } from 'react-native-webview';
import Icon from 'react-native-vector-icons/MaterialIcons';

const ReCaptcha = ({
  siteKey,
  baseUrl,
  onVerify,
  onExpire = () => {},
  onError = () => {},
  languageCode = 'en',
  theme = 'light',
  captchaStyle = 'normal',
  style,
  headerText = 'Security Verification',
  buttonText = "Verify You're Human",
  loadingText = 'Loading security check...'
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [key, setKey] = useState(0);
  const webViewRef = useRef(null);

  const generateHtml = useCallback(() => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>reCAPTCHA Demo</title>
        <script src="https://www.google.com/recaptcha/api.js?hl=${languageCode}" async defer></script>
        <style>
          body {
            margin: 0;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            background-color: transparent;
          }
          #recaptcha-container {
            display: flex;
            justify-content: center;
            width: 100%;
          }
          .grecaptcha-badge {
            visibility: hidden;
          }
        </style>
        <script>
          function onLoad() {
            grecaptcha.render('recaptcha-container', {
              sitekey: '${siteKey}',
              theme: '${theme}',
              size: '${captchaStyle}',
              callback: (token) => {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'success',
                  token: token
                }));
              },
              'expired-callback': () => {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'expired'
                }));
              },
              'error-callback': (error) => {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'error',
                  error: error || 'reCAPTCHA error occurred'
                }));
              }
            });
          }
        </script>
      </head>
      <body onload="onLoad()">
        <div id="recaptcha-container">
          <div id="recaptcha"></div>
        </div>
      </body>
      </html>
    `;
  }, [siteKey, languageCode, theme, captchaStyle]);

  const handleMessage = useCallback((event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      switch (data.type) {
        case 'success':
          onVerify(data.token);
          setModalVisible(false);
          break;
        case 'expired':
          onExpire();
          resetCaptcha();
          break;
        case 'error':
          onError(data.error || 'reCAPTCHA error occurred');
          break;
        default:
          break;
      }
    } catch (error) {
      onError(error);
    }
  }, [onVerify, onExpire, onError]);

  const resetCaptcha = useCallback(() => {
    setKey(prev => prev + 1);
    setLoading(true);
  }, []);

  const openCaptcha = useCallback(() => {
    setModalVisible(true);
    resetCaptcha();
  }, [resetCaptcha]);

  const handleClose = useCallback(() => {
    setModalVisible(false);
    onExpire();
  }, [onExpire]);

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity 
        style={styles.button} 
        onPress={openCaptcha}
        activeOpacity={0.8}
      >
        <Icon name="verified-user" size={20} color="#fff" />
        <Text style={styles.buttonText}>{buttonText}</Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType={Platform.OS === 'ios' ? 'slide' : 'fade'}
        onRequestClose={handleClose}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{headerText}</Text>
            <TouchableOpacity onPress={handleClose}>
              <Icon name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.webViewContainer}>
            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#003366" />
                <Text style={styles.loadingText}>{loadingText}</Text>
              </View>
            )}
            
            <WebView
              key={key}
              ref={webViewRef}
              source={{ html: generateHtml(), baseUrl }}
              onMessage={handleMessage}
              onLoadEnd={() => setLoading(false)}
              onError={(error) => {
                setLoading(false);
                onError(error.nativeEvent.description);
              }}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              mixedContentMode="always"
              startInLoadingState={true}
              renderLoading={() => (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#003366" />
                </View>
              )}
              style={styles.webView}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Protected by reCAPTCHA - 
              <Text 
                style={styles.privacyLink}
                onPress={() => Linking.openURL('https://policies.google.com/privacy')}
              >
                Privacy
              </Text>
              {' & '}
              <Text 
                style={styles.termsLink}
                onPress={() => Linking.openURL('https://policies.google.com/terms')}
              >
                Terms
              </Text>
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#003366',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 6,
    elevation: 3,
  },
  buttonText: {
    color: '#fff',
    marginLeft: 10,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#003366',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  webViewContainer: {
    flex: 1,
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 8,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  footer: {
    padding: 10,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  footerText: {
    color: '#666',
    fontSize: 12,
  },
  privacyLink: {
    color: '#003366',
    fontWeight: 'bold',
  },
  termsLink: {
    color: '#003366',
    fontWeight: 'bold',
  },
});

export default ReCaptcha;