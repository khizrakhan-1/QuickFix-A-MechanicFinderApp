import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  mechanicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: false // Changed to optional
  },
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: false
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  vehicleType: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30
  },
  issueDetail: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  location: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  phoneNumber: {
    type: String,
    required: true,
    validate: {
      validator: function(v) {
        const cleaned = v.replace(/\D/g, '');
        return /^(03\d{9}|923\d{9})$/.test(cleaned);
      },
      message: 'Must be a valid Pakistani phone number (03XX-XXXXXXX or +923XX-XXXXXXX)'
    }
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String,
    required: true,
    match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  estimatedCost: {
    type: Number,
    min: 0
  },
  actualCost: {
    type: Number,
    min: 0
  },
  notes: {
    type: String,
    maxlength: 500
  },
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  feedback: {
    type: String,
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

// Add index for vehicleId
bookingSchema.index({ vehicleId: 1 });
bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ mechanicId: 1, status: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ date: 1, time: 1 });

// Virtual for formatted phone number
bookingSchema.virtual('formattedPhone').get(function() {
  const cleaned = this.phoneNumber.replace(/\D/g, '');
  if (cleaned.startsWith('923')) {
    return `+${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
  } else if (cleaned.startsWith('3')) {
    return `0${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
  }
  return this.phoneNumber;
});

// Method to check if booking is in the past
bookingSchema.methods.isPastBooking = function() {
  const bookingDateTime = new Date(this.date);
  const [hours, minutes] = this.time.split(':');
  bookingDateTime.setHours(parseInt(hours), parseInt(minutes));
  return bookingDateTime < new Date();
};

export default mongoose.model('Booking', bookingSchema);