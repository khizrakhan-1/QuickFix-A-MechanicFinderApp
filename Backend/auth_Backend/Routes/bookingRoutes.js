import express from 'express';
import Booking from '../models/Booking.js';
import auth from '../middlewares/auth.js';
import emailService from '../services/emailService.js'; // Fixed import

const router = express.Router();

// Create new booking
router.post('/create', auth, async (req, res) => {
  try {
    const {
      mechanicId,
      serviceId, // Keep but make optional
      vehicleId,
      name,
      vehicleType,
      issueDetail,
      location,
      phoneNumber,
      date,
      time,
      estimatedCost
    } = req.body;

    const customerId = req.user.id;

    // Validate required fields - removed serviceId from required
    const requiredFields = ['mechanicId', 'name', 'vehicleType', 'issueDetail', 'location', 'phoneNumber', 'date', 'time'];
    const missingFields = requiredFields.filter(field => {
      return req.body[field] === undefined || req.body[field] === null || req.body[field] === '';
    });

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be filled',
        missingFields: missingFields
      });
    }

    // Validate date is not in the past
    const bookingDate = new Date(date);
    if (bookingDate < new Date().setHours(0, 0, 0, 0)) {
      return res.status(400).json({
        success: false,
        message: 'Booking date cannot be in the past'
      });
    }

    // Check for overlapping bookings for the mechanic
    const existingBooking = await Booking.findOne({
      mechanicId,
      date: bookingDate,
      time,
      status: { $in: ['pending', 'confirmed', 'in_progress'] }
    });

    if (existingBooking) {
      return res.status(400).json({
        success: false,
        message: 'Mechanic is already booked at this time'
      });
    }

    // Create booking with optional serviceId and vehicleId
    const booking = await Booking.create({
      customerId,
      mechanicId,
      serviceId: serviceId || null, // Make serviceId optional
      vehicleId: vehicleId || null,
      name,
      vehicleType,
      issueDetail,
      location,
      phoneNumber: phoneNumber.replace(/\D/g, ''),
      date: bookingDate,
      time,
      estimatedCost
    });

    // Populate the booking to get full details for email
    const populatedBooking = await Booking.findById(booking._id)
      .populate('mechanicId', 'username fullName profileImage')
      .populate('serviceId', 'name description price');

    // Send confirmation email (async)
    try {
      await emailService.sendBookingConfirmation(req.user.email, req.user.username, populatedBooking);
    } catch (emailError) {
      console.error('Failed to send booking confirmation email:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: { booking: populatedBooking }
    });

  } catch (error) {
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    console.error('Booking creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get user's bookings - update to populate vehicleId
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const userId = req.user.id;

    const query = { 
      $or: [{ customerId: userId }, { mechanicId: userId }] 
    };

    if (status) {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('customerId', 'username fullName profileImage')
      .populate('mechanicId', 'username fullName profileImage')
      .populate('serviceId', 'name description price')
      .populate('vehicleId', 'make model year registrationNo')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Booking.countDocuments(query);

    res.json({
      success: true,
      data: { bookings },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalBookings: total,
        bookingsPerPage: parseInt(limit)
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get booking by ID - update to populate vehicleId
router.get('/:bookingId', auth, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user.id;

    const booking = await Booking.findOne({
      _id: bookingId,
      $or: [{ customerId: userId }, { mechanicId: userId }]
    })
      .populate('customerId', 'username fullName profileImage phoneNumber email') // Added email
      .populate('mechanicId', 'username fullName profileImage phoneNumber rating')
      .populate('serviceId', 'name description price category')
      .populate('vehicleId', 'make model year registrationNo color');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.json({
      success: true,
      data: { booking }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});
// Update booking status
router.patch('/:bookingId/status', auth, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status, notes } = req.body;
    const userId = req.user.id;

    const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      $or: [{ customerId: userId }, { mechanicId: userId }]
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const oldStatus = booking.status;
    booking.status = status;
    if (notes) booking.notes = notes;
    booking.updatedAt = new Date();

    await booking.save();

    // Send status update email (async)
    try {
      await emailService.sendBookingUpdate(booking.customerId.email, booking.customerId.username, booking, oldStatus);
    } catch (emailError) {
      console.error('Failed to send status update email:', emailError);
    }

    res.json({
      success: true,
      message: `Booking status updated from ${oldStatus} to ${status}`,
      data: { booking }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update booking details
router.put('/:bookingId', auth, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const {
      vehicleType,
      issueDetail,
      location,
      phoneNumber,
      date,
      time,
      notes
    } = req.body;
    const userId = req.user.id;

    const booking = await Booking.findOne({
      _id: bookingId,
      customerId: userId
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Cannot update completed or cancelled bookings
    if (['completed', 'cancelled'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update completed or cancelled bookings'
      });
    }

    if (vehicleType) booking.vehicleType = vehicleType;
    if (issueDetail) booking.issueDetail = issueDetail;
    if (location) booking.location = location;
    if (phoneNumber) booking.phoneNumber = phoneNumber.replace(/\D/g, '');
    if (date) {
      const bookingDate = new Date(date);
      if (bookingDate < new Date().setHours(0, 0, 0, 0)) {
        return res.status(400).json({
          success: false,
          message: 'Booking date cannot be in the past'
        });
      }
      booking.date = bookingDate;
    }
    if (time) booking.time = time;
    if (notes) booking.notes = notes;
    booking.updatedAt = new Date();

    await booking.save();

    res.json({
      success: true,
      message: 'Booking updated successfully',
      data: { booking }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Cancel booking
router.delete('/:bookingId', auth, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user.id;

    const booking = await Booking.findOne({
      _id: bookingId,
      customerId: userId
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Cannot cancel completed bookings
    if (booking.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel completed bookings'
      });
    }

    booking.status = 'cancelled';
    booking.updatedAt = new Date();

    await booking.save();

    res.json({
      success: true,
      message: 'Booking cancelled successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get mechanic availability
router.get('/mechanic/:mechanicId/availability', async (req, res) => {
  try {
    const { mechanicId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date is required'
      });
    }

    const selectedDate = new Date(date);
    const startOfDay = new Date(selectedDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(selectedDate.setHours(23, 59, 59, 999));

    // Get all bookings for the mechanic on the selected date
    const bookings = await Booking.find({
      mechanicId,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ['pending', 'confirmed', 'in_progress'] }
    }).select('time status');

    // Generate available time slots (9 AM to 6 PM, every hour)
    const availableSlots = [];
    const bookedSlots = bookings.map(booking => booking.time);

    for (let hour = 9; hour <= 18; hour++) {
      const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
      if (!bookedSlots.includes(timeSlot)) {
        availableSlots.push(timeSlot);
      }
    }

    res.json({
      success: true,
      data: {
        availableSlots,
        bookedSlots
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

export default router;