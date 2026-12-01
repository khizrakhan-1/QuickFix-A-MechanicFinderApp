import mongoose from 'mongoose';
import validator from 'validator';

const adminActivityLogSchema = new mongoose.Schema(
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
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: function() {
        return this.action === 'admin_created' || 
               this.action === 'admin_deactivated';
      }
    },
    ipAddress: {
      type: String,
      required: [true, 'IP address is required'],
      validate: {
        validator: validator.isIP,
        message: 'Invalid IP address'
      }
    },
    userAgent: {
      type: String,
      maxlength: [500, 'User agent too long']
    },
    deviceId: {
      type: String,
      maxlength: [100, 'Device ID too long']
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
    },
    location: {
      country: String,
      region: String,
      city: String,
      coordinates: {
        type: [Number], // [longitude, latitude]
        index: '2dsphere'
      }
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Index for frequently queried fields
adminActivityLogSchema.index({ createdAt: -1 });
adminActivityLogSchema.index({ adminId: 1, createdAt: -1 });

// Virtual populate to admin details
adminActivityLogSchema.virtual('admin', {
  ref: 'Admin',
  localField: 'adminId',
  foreignField: '_id',
  justOne: true,
  options: { select: 'email fullName role' }
});

// Pre-save hook to set critical flag
adminActivityLogSchema.pre('save', function(next) {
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
adminActivityLogSchema.statics.paginateLogs = async function({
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
    lean: true,
    leanWithId: false
  };

  return this.paginate(query, options);
};

// Instance method to format for audit reports
adminActivityLogSchema.methods.toAuditFormat = function() {
  const log = this.toObject();
  return {
    id: log._id,
    timestamp: log.createdAt,
    admin: log.admin ? `${log.admin.fullName} (${log.admin.email})` : 'System',
    action: log.action,
    status: log.status,
    ip: log.ipAddress,
    location: log.location ? `${log.location.city}, ${log.location.country}` : null,
    device: log.userAgent?.substring(0, 50),
    metadata: log.metadata
  };
};

const AdminActivityLog = mongoose.model('AdminActivityLog', adminActivityLogSchema);

export default AdminActivityLog;