import express from 'express';
import Booking from '../models/Booking.js';
import ServiceRequest from '../models/ServiceRequest.js';
import Vehicle from '../models/Vehicle.js';
import auth from '../middlewares/auth.js';

const router = express.Router();

// Get dashboard stats
router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      totalBookings,
      pendingBookings,
      completedBookings,
      totalServiceRequests,
      activeServiceRequests,
      totalVehicles
    ] = await Promise.all([
      Booking.countDocuments({ customerId: userId }),
      Booking.countDocuments({ customerId: userId, status: 'pending' }),
      Booking.countDocuments({ customerId: userId, status: 'completed' }),
      ServiceRequest.countDocuments({ customerId: userId }),
      ServiceRequest.countDocuments({ 
        customerId: userId, 
        status: { $in: ['pending', 'scheduled', 'in_progress'] } 
      }),
      Vehicle.countDocuments({ userId })
    ]);

    res.json({
      success: true,
      data: {
        totalBookings,
        pendingBookings,
        completedBookings,
        totalServiceRequests,
        activeServiceRequests,
        totalVehicles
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

// Get recent activities
router.get('/recent-activities', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 5 } = req.query;

    const recentBookings = await Booking.find({ customerId: userId })
      .populate('mechanicId', 'fullName')
      .populate('serviceId', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    const recentServiceRequests = await ServiceRequest.find({ customerId: userId })
      .populate('serviceId', 'name')
      .populate('mechanicId', 'fullName')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    const activities = [
      ...recentBookings.map(booking => ({
        type: 'booking',
        id: booking._id,
        title: booking.serviceId.name,
        subtitle: `with ${booking.mechanicId.fullName}`,
        status: booking.status,
        date: booking.createdAt,
        icon: 'calendar-today'
      })),
      ...recentServiceRequests.map(request => ({
        type: 'service_request',
        id: request._id,
        title: request.serviceId.name,
        subtitle: request.status === 'completed' ? 'Service completed' : 'Service in progress',
        status: request.status,
        date: request.createdAt,
        icon: 'build'
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date))
     .slice(0, parseInt(limit));

    res.json({
      success: true,
      data: { activities }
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