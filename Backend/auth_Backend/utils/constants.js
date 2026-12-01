// User types
export const USER_TYPES = {
  CUSTOMER: 'customer',
  MECHANIC: 'mechanic',
  ADMIN: 'admin'
};

// Mechanic status
export const MECHANIC_STATUS = {
  PENDING: 'pending',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended'
};

// Account status
export const ACCOUNT_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  BANNED: 'banned',
  UNDER_REVIEW: 'under_review'
};

// Device types
export const DEVICE_TYPES = {
  CUSTOMER_APP: 'customer_app',
  MECHANIC_APP: 'mechanic_app',
  ADMIN_PORTAL: 'admin_portal'
};

// Admin levels
export const ADMIN_LEVELS = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MODERATOR: 'moderator'
};

// Admin permissions
export const ADMIN_PERMISSIONS = {
  MANAGE_USERS: 'manage_users',
  MANAGE_MECHANICS: 'manage_mechanics',
  VIEW_REPORTS: 'view_reports',
  MANAGE_CONTENT: 'manage_content',
  SYSTEM_SETTINGS: 'system_settings'
};

// OTP purposes
export const OTP_PURPOSES = {
  VERIFICATION: 'verification',
  PASSWORD_RESET: 'passwordReset'
};

// Notification methods
export const NOTIFICATION_METHODS = {
  EMAIL: 'email',
  SMS: 'sms',
  WHATSAPP: 'whatsapp'
};

// Specializations
export const SPECIALIZATIONS = {
  ENGINE: 'engine',
  BRAKES: 'brakes',
  ELECTRICAL: 'electrical',
  SUSPENSION: 'suspension',
  TRANSMISSION: 'transmission',
  AC: 'ac',
  TIRES: 'tires',
  GENERAL: 'general'
};

// Export all as default
export default {
  USER_TYPES,
  MECHANIC_STATUS,
  ACCOUNT_STATUS,
  DEVICE_TYPES,
  ADMIN_LEVELS,
  ADMIN_PERMISSIONS,
  OTP_PURPOSES,
  NOTIFICATION_METHODS,
  SPECIALIZATIONS
};