// webhookRoutes.js

import express from "express";
import Stripe from "stripe";
import Payment from "../models/Payment.js";

const router = express.Router();

// ✅ Stripe init
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-01-27.acacia"
});

// Stripe webhook secret (from dashboard → Developers → Webhooks)
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

// ✅ Webhook route (must use raw body, not JSON)
router.post(
  "/webhook",
  express.raw({ type: "application/json" }), // Stripe requires raw body
  async (req, res) => {
    const sig = req.headers["stripe-signature"];

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
      console.error("❌ Webhook signature verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      switch (event.type) {
        case "payment_intent.succeeded": {
          const paymentIntent = event.data.object;

          // Find and update Payment record
          await Payment.findOneAndUpdate(
            { transactionId: paymentIntent.id },
            { status: "completed" },
            { new: true }
          );

          console.log("✅ Payment succeeded:", paymentIntent.id);
          break;
        }

        case "payment_intent.payment_failed": {
          const paymentIntent = event.data.object;

          await Payment.findOneAndUpdate(
            { transactionId: paymentIntent.id },
            { status: "failed" },
            { new: true }
          );

          console.log("❌ Payment failed:", paymentIntent.id);
          break;
        }

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (err) {
      console.error("⚠️ Webhook error:", err.message);
      res.status(500).send("Webhook handler failed");
    }
  }
);

export default router;
