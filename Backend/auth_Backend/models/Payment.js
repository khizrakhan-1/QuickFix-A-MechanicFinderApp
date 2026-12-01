// models/Payment.js
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
  mechanicId: { type: String, required: true },
  mechanicName: { type: String, required: true },
  customerName: { type: String, required: true },
  service: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ["pending", "successful", "failed"], 
    default: "pending" 
  },
  paymentMethod: { 
    type: String, 
    enum: ["online", "cod"], 
    required: true 
  },
  transactionId: { type: String }, // Stripe intent id or "COD"
  date: { type: Date, default: Date.now },
});

export default mongoose.model("Payment", paymentSchema);

