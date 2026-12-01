// routes/serviceRoutes.js
import express from 'express';
import Service from '../models/Service.js';
import Mechanic from '../models/Mechanic.js';
import auth from '../middlewares/auth.js';

const router = express.Router();

// Get services for the authenticated mechanic
router.get('/mechanic/my', auth, async (req, res) => {
  try {
    // Check if user is a mechanic
    const mechanic = await Mechanic.findOne({ userId: req.user.id });
    if (!mechanic) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only mechanics can view their services'
      });
    }

    const services = await Service.find({ mechanicId: mechanic._id })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: services
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get services by mechanic ID
router.get('/mechanic/:mechanicId', async (req, res) => {
  try {
    const { mechanicId } = req.params;
    
    // Check if mechanic exists and is approved
    const mechanic = await Mechanic.findOne({ 
      _id: mechanicId, 
      status: 'approved' 
    });
    
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic not found or not approved'
      });
    }

    const services = await Service.find({ mechanicId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: services,
      mechanic: {
        name: mechanic.userId?.fullName || 'Unknown Mechanic',
        rating: mechanic.userId?.rating || 0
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

// Get services from nearby mechanics
router.get('/nearby/offered', auth, async (req, res) => {
  try {
    const { latitude, longitude, maxDistance = 50, limit = 20 } = req.query;
    
    // Find nearby approved mechanics
    let nearbyMechanicsQuery = { status: 'approved' };
    
    // If coordinates provided, add geospatial query
    if (latitude && longitude) {
      nearbyMechanicsQuery.location = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: parseInt(maxDistance) * 1000 // Convert km to meters
        }
      };
    }
    
    const nearbyMechanics = await Mechanic.find(nearbyMechanicsQuery)
      .populate('userId', 'fullName profileImage rating location')
      .limit(parseInt(limit));
    
    if (nearbyMechanics.length === 0) {
      return res.json({
        success: true,
        data: [],
        message: 'No mechanics found nearby'
      });
    }
    
    // Get mechanic IDs
    const mechanicIds = nearbyMechanics.map(mechanic => mechanic._id);
    
    // Get services from these mechanics
    const services = await Service.find({ 
      mechanicId: { $in: mechanicIds } 
    }).populate('mechanicId', 'userId')
      .populate({
        path: 'mechanicId',
        populate: {
          path: 'userId',
          select: 'fullName profileImage rating location'
        }
      })
      .sort({ createdAt: -1 });
    
    // Format response with mechanic info
    const servicesWithMechanicInfo = services.map(service => ({
      ...service.toObject(),
      mechanic: service.mechanicId.userId
    }));
    
    res.json({
      success: true,
      data: servicesWithMechanicInfo,
      count: services.length,
      mechanicsCount: nearbyMechanics.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Add a new service for mechanic
router.post('/mechanic', auth, async (req, res) => {
  try {
    const mechanic = await Mechanic.findOne({ userId: req.user.id });
    if (!mechanic) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only mechanics can add services'
      });
    }

    const { title, description, price, duration } = req.body; // Add duration

    if (!title || !price) {
      return res.status(400).json({
        success: false,
        message: 'Title and price are required'
      });
    }

    const service = new Service({
      mechanicId: mechanic._id,
      title,
      description: description || '',
      price: parseFloat(price),
      duration: duration ? parseInt(duration) : 1 // Handle duration
    });

    await service.save();

    res.status(201).json({
      success: true,
      message: 'Service added successfully',
      data: service
    });
  } catch (error) {
    console.error('Add service error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update service
router.put('/mechanic/:id', auth, async (req, res) => {
  try {
    const mechanic = await Mechanic.findOne({ userId: req.user.id });
    if (!mechanic) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only mechanics can update services'
      });
    }

    const { title, description, price, duration } = req.body; // Add duration

    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, mechanicId: mechanic._id },
      { title, description, price, duration }, // Include duration
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or you do not have permission to update it'
      });
    }

    res.json({
      success: true,
      message: 'Service updated successfully',
      data: service
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Delete a mechanic's service
router.delete('/mechanic/:id', auth, async (req, res) => {
  try {
    const mechanic = await Mechanic.findOne({ userId: req.user.id });
    if (!mechanic) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only mechanics can delete services'
      });
    }

    const service = await Service.findOneAndDelete({
      _id: req.params.id,
      mechanicId: mechanic._id
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or you do not have permission to delete it'
      });
    }

    res.json({
      success: true,
      message: 'Service deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get all services (public endpoint)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    
    let query = {};
    
    // Add search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    const services = await Service.find(query)
      .populate({
        path: 'mechanicId',
        populate: {
          path: 'userId',
          select: 'fullName profileImage rating location'
        }
      })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });
    
    const total = await Service.countDocuments(query);
    
    // Format response
    const formattedServices = services.map(service => ({
      ...service.toObject(),
      mechanic: service.mechanicId.userId
    }));

    res.json({
      success: true,
      data: formattedServices,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalServices: total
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

// Get a specific service
router.get('/:id', async (req, res) => {
  try {
    const service = await Service.findById(req.params.id)
      .populate({
        path: 'mechanicId',
        populate: {
          path: 'userId',
          select: 'fullName profileImage rating location phone email'
        }
      });
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }
    
    // Format response
    const formattedService = {
      ...service.toObject(),
      mechanic: service.mechanicId.userId
    };
    
    res.json({
      success: true,
      data: formattedService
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