import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Add these constants at the top
const USER_TYPES = {
  CUSTOMER: 'customer',
  MECHANIC: 'mechanic', 
  ADMIN: 'admin'
};

const MECHANIC_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
  NOT_SUBMITTED: 'not_submitted'
};

const ACCOUNT_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  BANNED: 'banned',
  DELETED: 'deleted'
};

const userSchema = new mongoose.Schema({
  // ==================== AUTHENTICATION FIELDS ====================
  username: {
    type: String,
    required: true,
    unique: true, // This creates an index automatically
    trim: true,
    minlength: 3,
    maxlength: 100,
    match: /^[a-zA-Z0-9_.-]+$/
  },
  email: {
    type: String,
    required: true,
    unique: true, // This creates an index automatically
    lowercase: true,
    trim: true,
    match: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  },
  password: {
    type: String,
    required: function() {
      return !this.googleId; // Not required if using Google auth
    },
    minlength: 8
  },
  
  // ==================== PERSONAL INFORMATION ====================
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true
  },
  countryCode: {
    type: String,
    default: 'PK'
  },
  
  // ==================== ACCOUNT TYPE & STATUS ====================
  userType: {
    type: String,
    enum: Object.values(USER_TYPES),
    required: true,
    default: 'customer'
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  accountStatus: {
    type: String,
    enum: Object.values(ACCOUNT_STATUS),
    default: 'active'
  },
  
  // ==================== MECHANIC-SPECIFIC FIELDS ====================
  mechanicStatus: {
    type: String,
    enum: Object.values(MECHANIC_STATUS),
    default: 'not_submitted'
  },
  mechanicEligibilitySubmitted: {
    type: Boolean,
    default: false
  },
  mechanicEligibilityData: {
    cnicNumber: String,
    address: String,
    experience: Number,
    services: [String],
    cnicFront: String, // Base64 or file path
    cnicBack: String,  // Base64 or file path
    submittedAt: Date,
    reviewedAt: Date,
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewNotes: String
  },
  
  deletedAt: {
    type: Date,
    default: null
  },
  profileImage: {
    type: String,
    default: null
  },
  
  // ==================== SOCIAL AUTHENTICATION ====================
  googleId: {
    type: String,
    sparse: true
  },
  
  // ==================== DEVICE INFO ====================
  devices: [{
    deviceId: String,
    deviceType: {
      type: String,
      enum: ['customer_app', 'mechanic_app', 'admin_portal']
    },
    platform: String,
    osVersion: String,
    lastLogin: {
      type: Date,
      default: Date.now
    }
  }],

  // ==================== ADMIN-SPECIFIC FIELDS ====================
  adminProfile: {
    adminLevel: {
      type: String,
      enum: ['super_admin', 'admin', 'moderator'],
      default: 'admin'
    },
    permissions: [{
      type: String,
      enum: ['verify_mechanics', 'manage_users', 'view_reports', 'manage_content']
    }],
    isActive: {
      type: Boolean,
      default: true
    },
    lastActivity: Date
  },
  
  // ==================== SECURITY FIELDS ====================
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  
  // ==================== TIMESTAMPS ====================
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.resetPasswordToken;
      delete ret.resetPasswordExpires;
      delete ret.emailVerificationToken;
      delete ret.emailVerificationExpires;
      
      // Remove mechanic fields for non-mechanic users
      if (ret.userType !== 'mechanic') {
        delete ret.mechanicStatus;
        delete ret.mechanicEligibilitySubmitted;
        delete ret.mechanicEligibilityData;
      }
      
      return ret;
    }
  }
});

// ==================== INDEXES ====================
// Only define indexes that aren't already created by unique: true
userSchema.index({ mechanicEligibilitySubmitted: 1, userType: 1 });
userSchema.index({ userType: 1 });
userSchema.index({ accountStatus: 1 });
userSchema.index({ mechanicStatus: 1 });

// ==================== PRE-SAVE MIDDLEWARE ====================
userSchema.pre('save', async function(next) {
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  
  // Set appropriate status based on user type
  if (this.isModified('userType') && this.userType === 'mechanic') {
    this.accountStatus = 'pending';
    this.mechanicStatus = 'not_submitted';
  }
  
  // Clear mechanic fields for non-mechanic users
  if (this.isModified('userType') && this.userType !== 'mechanic') {
    this.mechanicStatus = undefined;
    this.mechanicEligibilitySubmitted = undefined;
    this.mechanicEligibilityData = undefined;
  }
  
  this.updatedAt = new Date();
  next();
});

// ==================== INSTANCE METHODS ====================
userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

userSchema.methods.isAdmin = function() {
  return this.userType === 'admin';
};

userSchema.methods.isSuperAdmin = function() {
  return this.userType === 'admin' && this.adminProfile?.adminLevel === 'super_admin';
};

userSchema.methods.isMechanic = function() {
  return this.userType === 'mechanic';
};

userSchema.methods.hasPermission = function(permission) {
  if (!this.isAdmin()) return false;
  return this.adminProfile?.permissions?.includes(permission);
};

userSchema.methods.requiresEligibility = function() {
  return this.isMechanic() && !this.mechanicEligibilitySubmitted;
};

// ==================== STATIC METHODS ====================
userSchema.statics.findByEmailOrUsername = function(identifier) {
  return this.findOne({
    $or: [
      { email: identifier.toLowerCase() },
      { username: identifier }
    ]
  });
};

userSchema.statics.findAdminByEmail = function(email) {
  return this.findOne({ 
    email: email.toLowerCase(), 
    userType: 'admin' 
  });
};

userSchema.statics.findSuperAdmins = function() {
  return this.find({ 
    'adminProfile.adminLevel': 'super_admin',
    userType: 'admin'
  });
};

userSchema.statics.findPendingMechanics = function() {
  return this.find({
    userType: 'mechanic',
    mechanicStatus: 'pending'
  });
};

export default mongoose.model('User', userSchema);