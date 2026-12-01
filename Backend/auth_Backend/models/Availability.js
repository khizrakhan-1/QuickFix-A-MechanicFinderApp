import mongoose from "mongoose";

const dayScheduleSchema = new mongoose.Schema({
  day: { type: String, required: true }, // Monday, Tuesday, etc.
  available: { type: Boolean, default: false },
  startTime: { type: String, default: "09:00" },
  endTime: { type: String, default: "17:00" }
});

const availabilitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isAvailable: { type: Boolean, default: true }, // global toggle
    schedule: [dayScheduleSchema]
  },
  { timestamps: true }
);

const Availability = mongoose.model("Availability", availabilitySchema);

export default Availability;
