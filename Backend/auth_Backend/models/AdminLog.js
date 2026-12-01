import mongoose from 'mongoose';
import validator from 'validator';

const adminLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: [true, 'Admin ID is required'],
      index: true
    },
    action: {
      type: String,
      required: [true, 'Action type is required'],
      enum: [
        'login',
        'logout',
        'password_change',
        'user_modified',
        'settings_updated',
        'content_modified',
        'permission_changed',
        'admin_created',
        'admin_deactivated',
        'failed_login_attempt',
        '2fa_attempt',
        'system_config_updated'
      ],
      index: true
    },
    performedOn: {
      type: mongoose.Schema.Types.Mixed // Can be User, Admin, or other entity IDs
    },
    ipAddress: {
      type: String,
      required: [true, 'IP address is required'],
      validate: {
        validator: validator.isIP,
        message: 'Invalid IP address format'
      }
    },
    userAgent: {
      type: String,
      maxlength: [500, 'User agent too long']
    },
    deviceId: String,
    location: {
      country: String,
      region: String,
      city: String,
      coordinates: {
        type: [Number], // [longitude, latitude]
        index: '2dsphere'
      }
    },
    status: {
      type: String,
      enum: ['success', 'failed', 'pending'],
      default: 'success'
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    critical: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Indexes for faster querying
adminLogSchema.index({ createdAt: -1 });
adminLogSchema.index({ adminId: 1, action: 1 });

// Virtual populate to admin details
adminLogSchema.virtual('admin', {
  ref: 'Admin',
  localField: 'adminId',
  foreignField: '_id',
  justOne: true,
  options: { select: 'email role' }
});

// Pre-save hook to mark critical actions
adminLogSchema.pre('save', function(next) {
  const criticalActions = [
    'admin_created',
    'admin_deactivated',
    'permission_changed',
    'system_config_updated'
  ];
  this.critical = criticalActions.includes(this.action);
  next();
});

// Static method for paginated logs
adminLogSchema.statics.paginateLogs = async function({
  adminId,
  action,
  startDate,
  endDate,
  page = 1,
  limit = 20,
  sort = '-createdAt'
}) {
  const query = {};
  
  if (adminId) query.adminId = adminId;
  if (action) query.action = action;
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const options = {
    page,
    limit,
    sort,
    populate: 'admin',
    lean: true
  };

  return this.paginate(query, options);
};

// Instance method for audit reports
adminLogSchema.methods.toAuditFormat = function() {
  const log = this.toObject();
  return {
    timestamp: log.createdAt,
    admin: log.admin?.email || 'System',
    action: log.action,
    target: log.performedOn,
    ip: log.ipAddress,
    location: log.location 
      ? `${log.location.city}, ${log.location.country}` 
      : 'Unknown',
    device: log.userAgent?.substring(0, 50),
    status: log.status,
    critical: log.critical
  };
};

const AdminLog = mongoose.model('AdminLog', adminLogSchema);

export default AdminLog;