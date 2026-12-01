// routes/vehicleRoutes.js
import express from 'express';
import Vehicle from '../models/Vehicle.js';
import auth from '../middlewares/auth.js';

const router = express.Router();

// Get all vehicles for a user
router.get('/', auth, async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ userId: req.user.id });
    res.json({
      success: true,
      data: vehicles
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get a specific vehicle
router.get('/:id', auth, async (req, res) => {
  try {
    const vehicle = await Vehicle.findOne({ 
      _id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }
    
    res.json({
      success: true,
      data: vehicle
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Create a new vehicle
router.post('/', auth, async (req, res) => {
  try {
    const { name, year, make, model, engine, mileage } = req.body;
    
    const vehicle = new Vehicle({
      userId: req.user.id,
      name,
      year,
      make,
      model,
      engine,
      mileage: mileage || 0
    });
    
    await vehicle.save();
    
    // Add vehicle to user's vehicles array
    await User.findByIdAndUpdate(req.user.id, {
      $push: { vehicles: vehicle._id }
    });
    
    res.status(201).json({
      success: true,
      message: 'Vehicle added successfully',
      data: vehicle
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update a vehicle
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, year, make, model, engine, mileage } = req.body;
    
    const vehicle = await Vehicle.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { name, year, make, model, engine, mileage },
      { new: true, runValidators: true }
    );
    
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Vehicle updated successfully',
      data: vehicle
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Delete a vehicle
router.delete('/:id', auth, async (req, res) => {
  try {
    const vehicle = await Vehicle.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }
    
    // Remove vehicle from user's vehicles array
    await User.findByIdAndUpdate(req.user.id, {
      $pull: { vehicles: vehicle._id }
    });
    
    res.json({
      success: true,
      message: 'Vehicle deleted successfully'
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