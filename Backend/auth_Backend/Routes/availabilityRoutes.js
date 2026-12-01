import express from "express";
import { saveAvailability, getAvailability } from "../controllers/availabilityController.js";

const router = express.Router();

router.post("/save", saveAvailability);
router.get("/:userId", getAvailability);

export default router;
