import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema({
  mechanicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  serviceRequestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServiceRequest',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    trim: true,
    maxlength: 500
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
feedbackSchema.index({ mechanicId: 1, createdAt: -1 });
feedbackSchema.index({ customerId: 1 });
feedbackSchema.index({ serviceRequestId: 1 }, { unique: true });

// Static method to get average rating for a mechanic
feedbackSchema.statics.getAverageRating = async function(mechanicId) {
  const result = await this.aggregate([
    { $match: { mechanicId: mechanicId } },
    {
      $group: {
        _id: '$mechanicId',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 }
      }
    }
  ]);
  
  return result.length > 0 ? result[0] : { averageRating: 0, totalReviews: 0 };
};

export default mongoose.model('Feedback', feedbackSchema);