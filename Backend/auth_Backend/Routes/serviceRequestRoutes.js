// routes/serviceRequestRoutes.js
import express from 'express';
import ServiceRequest from '../models/ServiceRequest.js';
import auth from '../middlewares/auth.js';
import Mechanic from '../models/Mechanic.js';
import Booking from '../models/Booking.js';

const router = express.Router();

// ========== MECHANIC ENDPOINTS ==========
router.get('/mechanic/incoming', auth, async (req, res) => {
  try {
    const mechanic = await Mechanic.findOne({ userId: req.user.id });
    if (!mechanic) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only mechanics can view incoming requests'
      });
    }

    // Get service requests that are pending AND available for acceptance
    const serviceRequests = await ServiceRequest.find({
      status: 'pending',
      mechanicId: null
    })
    .populate('customerId', 'fullName email phone profileImage')
    .populate('serviceId', 'name description category')
    .sort({ createdAt: -1 });

    // Get bookings that are pending AND available for acceptance
    const bookings = await Booking.find({
      status: 'pending',
      mechanicId: null
    })
    .populate('customerId', 'fullName email phone profileImage')
    .populate('serviceId', 'name description price')
    .sort({ createdAt: -1 });

    // Format service requests
    const formattedRequests = serviceRequests.map(request => ({
      _id: request._id,
      type: 'request',
      customerName: request.customerId?.fullName || 'Customer',
      customerImage: request.customerId?.profileImage,
      vehicle: request.vehicleType || 'Vehicle not specified',
      service: request.serviceId?.name || 'Service not specified',
      serviceDetails: request.serviceId?.description,
      date: request.scheduledDate ? 
        new Date(request.scheduledDate).toLocaleDateString() : 
        'ASAP',
      time: request.scheduledDate ? 
        new Date(request.scheduledDate).toLocaleTimeString() : 
        null,
      location: request.location || 'Location not specified',
      status: request.status,
      issueDescription: request.issueDescription,
      estimatedCost: request.estimatedCost
    }));

    // Format bookings
    const formattedBookings = bookings.map(booking => ({
      _id: booking._id,
      type: 'booking',
      customerName: booking.customerId?.fullName || 'Customer',
      customerImage: booking.customerId?.profileImage,
      vehicle: booking.vehicleType || 'Vehicle not specified',
      service: booking.serviceId?.name || 'Service not specified',
      serviceDetails: booking.serviceId?.description,
      date: booking.date ? 
        new Date(booking.date).toLocaleDateString() : 
        'Date not specified',
      time: booking.time || 'Time not specified',
      location: booking.location || 'Location not specified',
      status: booking.status,
      issueDescription: booking.issueDetail,
      estimatedCost: booking.estimatedCost
    }));

    // Combine both types
    const allItems = [...formattedRequests, ...formattedBookings];

    res.json({
      success: true,
      data: allItems
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Mechanic accept request - FIXED with better error handling and logging
router.put('/mechanic/:id/accept', auth, async (req, res) => {
  try {
    console.log('Accept request called with ID:', req.params.id);
    console.log('User ID:', req.user.id);
    console.log('Request body:', req.body);
    
    const mechanic = await Mechanic.findOne({ userId: req.user.id });
    if (!mechanic) {
      console.log('Mechanic not found for user:', req.user.id);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only mechanics can accept requests'
      });
    }

    const { type } = req.body; // 'request' or 'booking'

    if (!type || (type !== 'request' && type !== 'booking')) {
      console.log('Invalid type provided:', type);
      return res.status(400).json({
        success: false,
        message: 'Invalid type. Must be "request" or "booking"'
      });
    }

    let acceptedItem;
    let customerId;
    let itemDetails;

    if (type === 'request') {
      console.log('Processing service request...');
      
      // First check if the request exists and is available
      const existingRequest = await ServiceRequest.findById(req.params.id);
      console.log('Existing request:', existingRequest);
      
      if (!existingRequest) {
        console.log('Service request not found with ID:', req.params.id);
        return res.status(404).json({
          success: false,
          message: 'Service request not found'
        });
      }

      if (existingRequest.status !== 'pending') {
        console.log('Service request status is not pending:', existingRequest.status);
        return res.status(404).json({
          success: false,
          message: 'Request not available for acceptance'
        });
      }

      if (existingRequest.mechanicId && existingRequest.mechanicId.toString() !== 'null') {
        console.log('Service request already has mechanic:', existingRequest.mechanicId);
        return res.status(404).json({
          success: false,
          message: 'Request already taken by another mechanic'
        });
      }

      // Handle service request
      const request = await ServiceRequest.findOneAndUpdate(
        { 
          _id: req.params.id, 
          status: 'pending',
          $or: [
            { mechanicId: null },
            { mechanicId: { $exists: false } },
            { mechanicId: undefined }
          ]
        },
        { 
          status: 'accepted',
          mechanicId: mechanic._id,
          acceptedAt: new Date()
        },
        { new: true }
      )
      .populate('customerId', 'fullName email phone profileImage')
      .populate('serviceId', 'name description');

      if (!request) {
        console.log('Failed to update service request - likely already taken');
        return res.status(404).json({
          success: false,
          message: 'Request not found or already taken'
        });
      }

      acceptedItem = request;
      customerId = request.customerId._id;
      itemDetails = {
        vehicle: request.vehicleType,
        service: request.serviceId?.name || 'Service',
        location: request.location,
        date: request.scheduledDate ? new Date(request.scheduledDate).toLocaleDateString() : 'ASAP',
        time: request.scheduledDate ? new Date(request.scheduledDate).toLocaleTimeString() : null
      };

    } else if (type === 'booking') {
      console.log('Processing booking...');
      
      // First check if the booking exists and is available
      const existingBooking = await Booking.findById(req.params.id);
      console.log('Existing booking:', existingBooking);
      
      if (!existingBooking) {
        console.log('Booking not found with ID:', req.params.id);
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      if (existingBooking.status !== 'pending') {
        console.log('Booking status is not pending:', existingBooking.status);
        return res.status(404).json({
          success: false,
          message: 'Booking not available for acceptance'
        });
      }

      if (existingBooking.mechanicId && existingBooking.mechanicId.toString() !== 'null') {
        console.log('Booking already has mechanic:', existingBooking.mechanicId);
        return res.status(404).json({
          success: false,
          message: 'Booking already taken by another mechanic'
        });
      }

      // Handle booking
      const booking = await Booking.findOneAndUpdate(
        { 
          _id: req.params.id, 
          status: 'pending',
          $or: [
            { mechanicId: null },
            { mechanicId: { $exists: false } }
          ]
        },
        { 
          status: 'confirmed',
          mechanicId: mechanic._id,
          confirmedAt: new Date()
        },
        { new: true }
      )
      .populate('customerId', 'fullName email phone profileImage')
      .populate('serviceId', 'name description price');

      if (!booking) {
        console.log('Failed to update booking - likely already taken');
        return res.status(404).json({
          success: false,
          message: 'Booking not found or already taken'
        });
      }

      acceptedItem = booking;
      customerId = booking.customerId._id;
      itemDetails = {
        vehicle: booking.vehicleType,
        service: booking.serviceId?.name || 'Service',
        location: booking.location,
        date: booking.date ? new Date(booking.date).toLocaleDateString() : 'Date not specified',
        time: booking.time || 'Time not specified'
      };
    }

    console.log('Successfully processed acceptance:', {
      type,
      itemId: acceptedItem._id,
      mechanicId: mechanic._id
    });

    // Send acceptance notification email (async - don't wait for it to complete)
    if (typeof sendAcceptanceNotification === 'function') {
      sendAcceptanceNotification(
        customerId,
        mechanic.fullName || 'Our Mechanic',
        type === 'booking' ? 'booking' : 'service request',
        itemDetails
      ).catch(error => {
        console.error('Failed to send acceptance notification:', error);
      });
    }

    res.json({
      success: true,
      message: `${type === 'booking' ? 'Booking' : 'Request'} accepted successfully`,
      data: acceptedItem
    });

  } catch (error) {
    console.error('Accept error details:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Mechanic reject request - UPDATED to handle both types with better error handling
router.put('/mechanic/:id/reject', auth, async (req, res) => {
  try {
    console.log('Reject request called with ID:', req.params.id);
    console.log('User ID:', req.user.id);
    console.log('Request body:', req.body);
    
    const mechanic = await Mechanic.findOne({ userId: req.user.id });
    if (!mechanic) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only mechanics can reject requests'
      });
    }

    const { type, reason } = req.body;

    if (!type || (type !== 'request' && type !== 'booking')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid type. Must be "request" or "booking"'
      });
    }

    let rejectedItem;

    if (type === 'request') {
      // First check if the request exists and can be rejected
      const existingRequest = await ServiceRequest.findById(req.params.id);
      
      if (!existingRequest) {
        return res.status(404).json({
          success: false,
          message: 'Service request not found'
        });
      }

      if (existingRequest.status !== 'pending') {
        return res.status(404).json({
          success: false,
          message: 'Request not available for rejection'
        });
      }

      rejectedItem = await ServiceRequest.findOneAndUpdate(
        { 
          _id: req.params.id, 
          status: 'pending',
          $or: [
            { mechanicId: null },
            { mechanicId: { $exists: false } }
          ]
        },
        { 
          status: 'rejected',
          rejectedAt: new Date(),
          rejectionReason: reason || 'No reason provided',
          rejectedBy: mechanic._id
        },
        { new: true }
      );
    } else if (type === 'booking') {
      // First check if the booking exists and can be rejected
      const existingBooking = await Booking.findById(req.params.id);
      
      if (!existingBooking) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      if (existingBooking.status !== 'pending') {
        return res.status(404).json({
          success: false,
          message: 'Booking not available for rejection'
        });
      }

      rejectedItem = await Booking.findOneAndUpdate(
        { 
          _id: req.params.id, 
          status: 'pending',
          $or: [
            { mechanicId: null },
            { mechanicId: { $exists: false } }
          ]
        },
        { 
          status: 'rejected',
          rejectedAt: new Date(),
          rejectionReason: reason || 'No reason provided',
          rejectedBy: mechanic._id
        },
        { new: true }
      );
    }

    if (!rejectedItem) {
      return res.status(404).json({
        success: false,
        message: 'Item not found or already processed'
      });
    }

    console.log('Successfully rejected item:', {
      type,
      itemId: rejectedItem._id,
      mechanicId: mechanic._id,
      reason
    });

    res.json({
      success: true,
      message: `${type === 'booking' ? 'Booking' : 'Request'} rejected successfully`,
      data: rejectedItem
    });

  } catch (error) {
    console.error('Reject error details:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// ========== CUSTOMER ENDPOINTS ==========
// Get all service requests for a user
router.get('/', auth, async (req, res) => {
  try {
    const { status } = req.query;
    let query = { customerId: req.user.id };
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    const requests = await ServiceRequest.find(query)
      .populate('serviceId', 'name description icon iconLib')
      .populate('mechanicId', 'fullName')
      .populate('vehicleId', 'name make model year')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: requests
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get a specific service request
router.get('/:id', auth, async (req, res) => {
  try {
    const request = await ServiceRequest.findOne({
      _id: req.params.id,
      customerId: req.user.id
    })
    .populate('serviceId')
    .populate('mechanicId', 'fullName phone')
    .populate('vehicleId');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }
    
    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Create a new service request
router.post('/', auth, async (req, res) => {
  try {
    console.log('POST /api/service-requests received:', req.body);
    const { serviceId, vehicleId, vehicleType, issueDescription, location, scheduledDate, mechanicId } = req.body;
    
    // VALIDATION: Check if required fields are provided
    if (!vehicleType || vehicleType.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Vehicle type is required'
      });
    }

    if (!issueDescription || issueDescription.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Issue description is required'
      });
    }

    if (!location || location.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Location is required'
      });
    }

    // Create the service request with explicit null values
    const serviceRequestData = {
      customerId: req.user.id,
      vehicleType: vehicleType.trim(),
      issueDescription: issueDescription.trim(),
      location: location.trim(),
      scheduledDate: scheduledDate || null,
      mechanicId: mechanicId || null,
      status: scheduledDate ? 'scheduled' : 'pending'
    };

    // Only add serviceId and vehicleId if they exist and are not empty
    if (serviceId && serviceId.trim() !== '') {
      serviceRequestData.serviceId = serviceId;
    } else {
      serviceRequestData.serviceId = null;
    }

    if (vehicleId && vehicleId.trim() !== '') {
      serviceRequestData.vehicleId = vehicleId;
    } else {
      serviceRequestData.vehicleId = null;
    }

    const serviceRequest = new ServiceRequest(serviceRequestData);
    
    await serviceRequest.save();
    
    // Return the saved request without complex population
    res.status(201).json({
      success: true,
      message: 'Service request created successfully',
      data: serviceRequest
    });
  } catch (error) {
    console.error('Error creating service request:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update a service request
router.put('/:id', auth, async (req, res) => {
  try {
    const { status, scheduledDate, rating, review } = req.body;
    
    const updateData = {};
    if (status) updateData.status = status;
    if (scheduledDate) updateData.scheduledDate = scheduledDate;
    if (rating) updateData.rating = rating;
    if (review) updateData.review = review;
    
    if (status === 'completed') {
      updateData.completedDate = new Date();
    }
    
    const serviceRequest = await ServiceRequest.findOneAndUpdate(
      { _id: req.params.id, customerId: req.user.id },
      updateData,
      { new: true, runValidators: true }
    )
    .populate('serviceId', 'name description icon iconLib')
    .populate('mechanicId', 'fullName')
    .populate('vehicleId', 'name make model year');
    
    if (!serviceRequest) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Service request updated successfully',
      data: serviceRequest
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Cancel a service request
router.patch('/:id/cancel', auth, async (req, res) => {
  try {
    const serviceRequest = await ServiceRequest.findOneAndUpdate(
      { _id: req.params.id, customerId: req.user.id, status: { $in: ['pending', 'scheduled'] } },
      { status: 'cancelled' },
      { new: true }
    );
    
    if (!serviceRequest) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found or cannot be cancelled'
      });
    }
    
    res.json({
      success: true,
      message: 'Service request cancelled successfully',
      data: serviceRequest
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