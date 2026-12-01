// paymentRoutes.js - SINGLE FILE VERSION

import express from "express";
import Stripe from "stripe";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import auth from '../middlewares/auth.js';

const router = express.Router();

// ✅ Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-01-27.acacia" // use the latest stable version
});

// ==================== ONLINE PAYMENT ====================

/// Customer -> mechanic direct
router.post("/intent", async (req, res) => {
  try {
    const {
      totalAmount,        // number in dollars, e.g. 100.00
      currency = "usd",
      mechanicId,
      mechanicName,
      customerName,
      service,
      metadata = {},
    } = req.body;

    if (!mechanicId) {
      return res.status(400).json({ error: 'Mechanic ID is required' });
    }

    // Fetch mechanic from DB
    const mechanic = await Mechanic.findById(mechanicId);
    if (!mechanic) return res.status(404).json({ error: 'Mechanic not found' });

    // Check if mechanic has a Stripe account
    if (!mechanic.stripeAccountId) {
      return res.status(400).json({ error: "Mechanic is not connected to Stripe" });
    }

    // Convert amount to cents
    const amount = Math.round(Number(totalAmount) * 100);

    // Create PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: { enabled: true },
      transfer_data: { destination: mechanic.stripeAccountId },
      metadata: { mechanicId, mechanicName, customerName, service, ...metadata },
    });

    // Save to DB
    const paymentDoc = await Payment.create({
      mechanicId,
      mechanicName,
      customerName,
      service,
      totalAmount: amount / 100,
      status: "pending",
      transactionId: paymentIntent.id,
      paymentMethod: "online",
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentId: paymentDoc._id
    });

  } catch (err) {
    console.error('PaymentIntent error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ==================== COD PAYMENT ====================
// Customer pays in cash -> just update DB/only save in DB
router.post("/cod", async (req, res) => {
  try {
    const { mechanicId, mechanicName, customerName, service, totalAmount } = req.body;

    const paymentDoc = await Payment.create({
      mechanicId,
      mechanicName,
      customerName,
      service,
      totalAmount,
      status: "successful",
      transactionId: "COD",
      paymentMethod: "cod",
    });

    res.json({ message: "Payment recorded as COD", paymentId: paymentDoc._id });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/payments/:id/status
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body; // 'successful' | 'failed'
    const payment = await Payment.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json({ success: true, payment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});s



export default router;
