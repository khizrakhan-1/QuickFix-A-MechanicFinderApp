import Joi from 'joi';
import { USER_TYPES, MECHANIC_STATUS } from '../utils/constants.js';

// Define deviceInfoSchema first since it's used in other schemas
const deviceInfoSchema = Joi.object({
  deviceId: Joi.string().required().messages({
    'string.empty': 'Device ID is required',
    'any.required': 'Device ID is required'
  }),
  deviceType: Joi.string().valid('customer_app', 'mechanic_app', 'admin_portal').required().messages({
    'any.only': 'Device type must be one of: customer_app, mechanic_app, admin_portal',
    'any.required': 'Device type is required'
  }),
  platform: Joi.string().optional(),
  osVersion: Joi.string().optional(),
  appVersion: Joi.string().optional(),
  fcmToken: Joi.string().optional()
});

const deviceSchema = Joi.object({
  deviceId: Joi.string().required(),
  deviceType: Joi.string().valid('customer_app', 'mechanic_app', 'admin_portal').required(),
  fcmToken: Joi.string().optional(),
  platform: Joi.string().optional(),
  osVersion: Joi.string().optional(),
  lastActive: Joi.date().optional(),
  ipAddress: Joi.string().optional(),
  userAgent: Joi.string().optional()
});

// Phone schema to be used consistently
const phoneSchema = Joi.object({
  number: Joi.string().pattern(/^(\+92|0)[1-9]\d{9}$/).required().messages({
    'string.pattern.base': 'Please provide a valid phone number',
    'any.required': 'Phone number is required'
  }),
  countryCode: Joi.string().default('PK').optional()
});

const mechanicProfileSchema = Joi.object({
  cnic: Joi.string().pattern(/^[0-9]{5}-[0-9]{7}-[0-9]{1}$/).optional().messages({
    'string.pattern.base': 'CNIC must be in format: XXXXX-XXXXXXX-X'
  }),
  yearsOfExperience: Joi.number().min(0).optional(),
  specialization: Joi.array().items(Joi.string()).optional(),
  workshopName: Joi.string().optional(),
  address: Joi.string().optional(),
  servicesOffered: Joi.array().items(Joi.string()).optional(),
  status: Joi.string().valid(...Object.values(MECHANIC_STATUS)).default(MECHANIC_STATUS.PENDING),
  isProfileComplete: Joi.boolean().default(false)
});

const customerProfileSchema = Joi.object({
  vehiclePreferences: Joi.array().items(
    Joi.object({
      make: Joi.string().required(),
      model: Joi.string().required(),
      year: Joi.number().required()
    })
  ).optional(),
  savedLocations: Joi.array().items(
    Joi.object({
      name: Joi.string().required(),
      address: Joi.string().required(),
      coordinates: Joi.object({
        lat: Joi.number().required(),
        lng: Joi.number().required()
      }).optional()
    })
  ).optional(),
  paymentMethods: Joi.array().items(
    Joi.object({
      cardType: Joi.string().required(),
      last4: Joi.string().length(4).required(),
      expiry: Joi.string().pattern(/^(0[1-9]|1[0-2])\/?([0-9]{2})$/).required(),
      isDefault: Joi.boolean().optional()
    })
  ).optional()
});

const adminProfileSchema = Joi.object({
  adminLevel: Joi.string().valid('super_admin', 'admin', 'moderator').optional(),
  permissions: Joi.array().items(Joi.string().valid('manage_users', 'manage_mechanics', 'view_reports', 'manage_content', 'system_settings')).optional(),
  isActive: Joi.boolean().optional().default(true)
});

// Admin schemas
const adminLoginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid admin email address',
    'any.required': 'Admin email is required'
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required'
  })
});

const adminForgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
  recaptchaToken: Joi.string().required(),
  userType: Joi.string().valid('admin').default('admin')
});

const adminResetPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
  code: Joi.string().length(6).required(),
  newPassword: Joi.string().min(8).required()
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/),
  userType: Joi.string().valid('admin').default('admin')
});

const adminEmailSchema = Joi.object({
  email: Joi.string().email().required(),
  userType: Joi.string().valid('admin').default('admin')
});

const adminOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  code: Joi.string().length(6).required(),
  purpose: Joi.string().valid('verification', 'passwordReset').required(),
  userType: Joi.string().valid('admin').default('admin')
});

// Regular schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  username: Joi.string().min(5).max(30).required().messages({
    'string.min': 'Username must be at least 5 characters',
    'string.max': 'Username must not exceed 30 characters',
    'any.required': 'Username is required'
  }),
  password: Joi.string()
    .min(8)
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])'))
    .when('socialAuth', {
      is: Joi.exist(),
      then: Joi.optional(),
      otherwise: Joi.required()
    })
    .messages({
      'string.min': 'Password must be at least 8 characters',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    }),
  fullName: Joi.string().min(3).required().messages({
    'string.min': 'Full name must be at least 3 characters',
    'any.required': 'Full name is required'
  }),
  phone: phoneSchema.required().messages({
    'any.required': 'Phone information is required'
  }),
  userType: Joi.string().valid(...Object.values(USER_TYPES)).required().messages({
    'any.only': 'User type must be one of: customer, mechanic, admin',
    'any.required': 'User type is required'
  }),
  deviceId: Joi.string().required().messages({
    'any.required': 'Device ID is required'
  }),
  deviceInfo: deviceInfoSchema.required().messages({
    'any.required': 'Device information is required'
  }),
  socialAuth: Joi.object({
    googleId: Joi.string().optional()
  }).optional(),
  
  mechanicProfile: Joi.when('userType', {
    is: USER_TYPES.MECHANIC,
    then: mechanicProfileSchema.optional(),
    otherwise: Joi.forbidden()
  }),
  customerProfile: Joi.when('userType', {
    is: USER_TYPES.CUSTOMER,
    then: customerProfileSchema.optional(),
    otherwise: Joi.forbidden()
  }),
  adminProfile: Joi.when('userType', {
    is: USER_TYPES.ADMIN,
    then: adminProfileSchema.optional(),
    otherwise: Joi.forbidden()
  })
});

const mechanicEligibilitySchema = Joi.object({
  cnic: Joi.string().pattern(/^[0-9]{5}-[0-9]{7}-[0-9]{1}$/).required().messages({
    'string.pattern.base': 'CNIC must be in format: XXXXX-XXXXXXX-X'
  }),
  address: Joi.string().min(10).required().messages({
    'string.min': 'Address must be at least 10 characters'
  }),
  yearsOfExperience: Joi.number().min(0).required().messages({
    'number.min': 'Experience cannot be negative',
    'any.required': 'Experience is required'
  }),
  servicesOffered: Joi.array().items(Joi.string()).min(1).required().messages({
    'array.min': 'At least one service is required',
    'any.required': 'Services are required'
  }),
  documents: Joi.object({
    cnicFront: Joi.object({
      url: Joi.string().uri().required(),
      uploadedAt: Joi.date().default(Date.now),
      verified: Joi.boolean().default(false)
    }).optional(),
    cnicBack: Joi.object({
      url: Joi.string().uri().required(),
      uploadedAt: Joi.date().default(Date.now),
      verified: Joi.boolean().default(false)
    }).optional(),
    workshopPhotos: Joi.array().items(Joi.object({
      url: Joi.string().uri().required(),
      uploadedAt: Joi.date().default(Date.now)
    })).optional()
  }).optional()
});

const googleAuthSchema = Joi.object({
  token: Joi.string().required().messages({
    'string.empty': 'Google token is required',
    'any.required': 'Google token is required'
  }),
  userType: Joi.string().valid('customer', 'mechanic').default('customer').messages({
    'any.only': 'User type must be customer or mechanic'
  }),
  deviceId: Joi.string().required().messages({
    'any.required': 'Device ID is required'
  }),
  deviceInfo: deviceInfoSchema.required().messages({
    'any.required': 'Device information is required'
  })
});

const loginSchema = Joi.object({
  emailOrUsername: Joi.string().required().messages({
    'any.required': 'Email or username is required'
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required'
  }),
  userType: Joi.string().valid(...Object.values(USER_TYPES)).required().messages({
    'any.only': 'User type must be one of: customer, mechanic, admin',
    'any.required': 'User type is required'
  }),
  rememberMe: Joi.boolean().default(false),
  deviceId: Joi.string().required().messages({
    'any.required': 'Device ID is required'
  }),
  deviceInfo: deviceInfoSchema.required().messages({
    'any.required': 'Device information is required'
  })
});

const otpSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  code: Joi.string().length(6).required().messages({
    'string.length': 'OTP code must be 6 digits',
    'any.required': 'OTP code is required'
  }),
  purpose: Joi.string().valid('verification', 'passwordReset').required().messages({
    'any.only': 'Purpose must be verification or passwordReset',
    'any.required': 'Purpose is required'
  })
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  recaptchaToken: Joi.string().required().messages({
    'any.required': 'reCAPTCHA token is required'
  })
});

const resetPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  code: Joi.string().length(6).required().messages({
    'string.length': 'OTP code must be 6 digits',
    'any.required': 'OTP code is required'
  }),
  newPassword: Joi.string().min(8).required()
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/)
    .messages({
      'string.min': 'Password must be at least 8 characters',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'New password is required'
    })
});

const emailSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  })
});

// Export all schemas as named exports
export {
  registerSchema,
  loginSchema,
  otpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
  mechanicEligibilitySchema,
  emailSchema,
  adminLoginSchema,
  adminForgotPasswordSchema,
  adminResetPasswordSchema,
  adminEmailSchema,
  adminOtpSchema,
  deviceInfoSchema,
  deviceSchema,
  phoneSchema
};