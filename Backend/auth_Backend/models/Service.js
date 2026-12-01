import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    mechanicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mechanic", // assuming you have a mechanic schema
      required: false,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
    },
    price: {
      type: Number,
      required: true,
    },
   duration: {  // Add this field
      type: Number,
      required: true,
      default: 1,
      min: 0.5, // minimum 30 minutes
      max: 24   // maximum 24 hours
    }
  },
  { timestamps: true }
);

const Service = mongoose.model("Service", serviceSchema);

export default Service;