import User from '../models/User.js';

// Handle device management
export const handleDeviceManagement = async (user, deviceInfo, req) => {
  try {
    const deviceData = {
      deviceId: deviceInfo.deviceId,
      deviceType: deviceInfo.deviceType,
      fcmToken: deviceInfo.fcmToken,
      platform: deviceInfo.platform,
      osVersion: deviceInfo.osVersion,
      appVersion: deviceInfo.appVersion,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    };

    await user.addDevice(deviceData);
    
    // Update deviceId field for backward compatibility
    user.deviceId = deviceInfo.deviceId;
    if (deviceInfo.fcmToken) {
      user.fcmToken = deviceInfo.fcmToken;
    }
    
    await user.save();
  } catch (error) {
    console.error('Device management error:', error);
    // Don't throw error as device management shouldn't break auth flow
  }
};

// Check concurrent sessions
export const checkConcurrentSessions = async (user) => {
  const maxSessions = user.sessionSettings?.maxConcurrentSessions || 5;
  
  if (user.concurrentSessions >= maxSessions) {
    throw new Error('Maximum concurrent sessions reached');
  }
  
  return true;
};

// Validate device compatibility
export const validateDeviceCompatibility = (deviceInfo) => {
  const { deviceType, appVersion } = deviceInfo;
  
  // Check minimum app version based on device type
  const minVersions = {
    customer_app: '1.2.0',
    mechanic_app: '1.5.0',
    admin_portal: '2.0.0'
  };
  
  if (appVersion && minVersions[deviceType]) {
    const currentVersion = appVersion.split('.').map(Number);
    const minVersion = minVersions[deviceType].split('.').map(Number);
    
    for (let i = 0; i < Math.min(currentVersion.length, minVersion.length); i++) {
      if (currentVersion[i] < minVersion[i]) {
        throw new Error(`App version too old. Please update to at least version ${minVersions[deviceType]}`);
      }
      if (currentVersion[i] > minVersion[i]) {
        break;
      }
    }
  }
  
  return true;
};

// Generate device fingerprint
export const generateDeviceFingerprint = (req) => {
  const { headers, ip } = req;
  
  return {
    ipAddress: ip,
    userAgent: headers['user-agent'],
    acceptLanguage: headers['accept-language'],
    timezone: headers['timezone-offset']
  };
};

// Check device security
export const checkDeviceSecurity = async (user, deviceInfo, req) => {
  const { deviceId } = deviceInfo;
  
  // Check if device is already registered to another account
  const existingUser = await User.findOne({ 
    deviceId,
    _id: { $ne: user._id }
  });
  
  if (existingUser) {
    // Log security event but don't block login
    console.warn(`Device ${deviceId} used by multiple accounts`);
  }
  
  return true;
};