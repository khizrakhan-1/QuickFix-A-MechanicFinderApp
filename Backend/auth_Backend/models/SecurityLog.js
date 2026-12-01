import mongoose from 'mongoose';

const securityLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },

  // Updated enum with all required actions
  action: {
    type: String,
    required: true,
    enum: [
      'login_attempt',
      'login_success',
      'login_failed',
      'login_failed_wrong_type',
      'login_blocked',
      'password_reset_request',
      'password_reset_success',
      'password_reset_failed',
      'account_lockout',
      'account_verified',
      'suspicious_activity',
      'recaptcha_failed',
      'verification_email_sent',
      'registration_success',
      'registration_failed',
      'device_limit_reached',
      'google_auth_failed',
      'google_auth_success',
      'otp_verification_success',
      'otp_verification_failed',
      'otp_verification_error',
      'password_reuse_attempt',
      'account_deactivated'
    ] // Added all missing actions
  },

  ipAddress: {
    type: String,
    required: true
  },

  userAgent: {
    type: String,
    required: true
  },

  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  status: {
    type: String,
    required: true,
    enum: ['success', 'failure', 'warning'],
    default: 'success'
  },

  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },

  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    index: { expires: '90d' }
  }
});

securityLogSchema.index({ userId: 1 });
securityLogSchema.index({ action: 1 });
securityLogSchema.index({ status: 1 });
securityLogSchema.index({ ipAddress: 1 });
securityLogSchema.index({ createdAt: -1 });

securityLogSchema.statics = {
  async logEvent(userId, action, req, metadata = {}) {
    // Auto-set status based on action
    let status = 'success';
    if (action.includes('failed') || action.includes('blocked')) {
      status = 'failure';
    } else if (action.includes('warning') || action.includes('attempt')) {
      status = 'warning';
    }

    const logEntry = new this({
      userId,
      action,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] || 'unknown',
      metadata,
      status
    });

    await logEntry.save();
    return logEntry;
  },

  async getUserEvents(userId, limit = 20) {
    return this.find({ userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  },

  async getIpEvents(ipAddress, limit = 20) {
    return this.find({ ipAddress })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  },

  async cleanupOldLogs(days = 90) {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return this.deleteMany({ createdAt: { $lt: cutoffDate } });
  }
};

const SecurityLog = mongoose.model('SecurityLog', securityLogSchema);

export default SecurityLog;