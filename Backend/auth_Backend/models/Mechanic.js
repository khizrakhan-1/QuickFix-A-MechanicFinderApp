// models/Mechanic.js
import mongoose from 'mongoose';

const mechanicSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cnicNumber: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  experience: {
    type: Number,
    required: true,
    min: 0
  },
  services: [{
    type: String,
    trim: true
  }],
  cnicFront: {
    type: String, // Storing Base64 as string
    required: true
  },
  cnicBack: {
    type: String, // Storing Base64 as string
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  reviewNotes: {
    type: String,
    trim: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  },

  // Stripe account setup
  stripeAccountId: {
    type: String, // acct_***
  },

}, {
  timestamps: true
});

// Add index for better performance
mechanicSchema.index({ userId: 1 });
mechanicSchema.index({ status: 1 });
mechanicSchema.index({ createdAt: -1 });

export default mongoose.model('Mechanic', mechanicSchema);
