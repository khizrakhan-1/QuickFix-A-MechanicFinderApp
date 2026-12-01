// mechanicRoutes.js - COMBINED VERSION WITH STRIPE

import express from 'express';
import Mechanic from '../models/Mechanic.js';
import User from '../models/User.js';
import auth from '../middlewares/auth.js';
import Stripe from 'stripe';

const router = express.Router();


const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-01-27.acacia"
});

// ==================== CREATE STRIPE ACCOUNT FOR MECHANIC ====================
// Call this after mechanic is approved or created
router.post('/:id/create-stripe-account', auth, async (req, res) => {
  try {
    const { id } = req.params;

    const mechanic = await Mechanic.findById(id);
    if (!mechanic) {
      return res.status(404).json({ success: false, message: 'Mechanic not found' });
    }

    // Check if account already exists
    if (mechanic.stripeAccountId) {
      return res.json({ success: true, message: 'Stripe account already exists', stripeAccountId: mechanic.stripeAccountId });
    }

    // Create a Stripe Express account
    const stripeAccount = await stripe.accounts.create({
      type: 'express',
      country: 'US', // Change to your country code
      email: mechanic.email || mechanic.userEmail || 'mechanic@example.com', // Make sure mechanic has email
      business_type: 'individual',
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true }
      },
    });

    // Save stripeAccountId in Mechanic collection
    mechanic.stripeAccountId = stripeAccount.id;
    await mechanic.save();

    res.json({
      success: true,
      message: 'Stripe account created successfully',
      stripeAccountId: stripeAccount.id,
    });
  } catch (error) {
    console.error('Error creating Stripe account:', error);
    res.status(500).json({ success: false, message: 'Stripe account creation failed', error: error.message });
  }
});


// ==================== MECHANIC ROUTES ====================

// Nearby mechanics endpoint
router.get('/nearby', auth, async (req, res) => {
  try {
    const { status = 'approved', limit = 10 } = req.query;
    
    const mechanics = await Mechanic.find({ status })
      .populate('userId', 'fullName profileImage rating phone email')
      .limit(parseInt(limit));
    
    const mechanicsWithDistance = mechanics.map(mechanic => ({
      ...mechanic.toObject(),
      distance: (Math.random() * 10 + 0.5).toFixed(1) + ' km'
    }));

    res.json({
      success: true,
      data: { mechanics: mechanicsWithDistance },
      count: mechanics.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// Search mechanics
router.get('/search/:query', auth, async (req, res) => {
  try {
    const { query } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const mechanics = await Mechanic.find({
      status: 'approved',
      $or: [
        { services: { $regex: query, $options: 'i' } }
      ]
    })
      .populate('userId', 'fullName profileImage rating location')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Mechanic.countDocuments({
      status: 'approved',
      $or: [
        { services: { $regex: query, $options: 'i' } }
      ]
    });

    res.json({
      success: true,
      data: { mechanics },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalMechanics: total
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// Get all mechanics with filtering
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status = 'approved' } = req.query;
    
    const query = { status };
    const mechanics = await Mechanic.find(query)
      .populate('userId', 'fullName profileImage rating phone email location')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Mechanic.countDocuments(query);

    res.json({
      success: true,
      data: { mechanics },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalMechanics: total
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// Get mechanic by ID (keep this last)
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;

    const mechanic = await Mechanic.findOne({ _id: id, status: 'approved' })
      .populate('userId', 'fullName profileImage rating phone email location')
      .populate('reviewedBy', 'fullName');

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic not found or not approved'
      });
    }

    res.json({ success: true, data: { mechanic } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

export default router;


