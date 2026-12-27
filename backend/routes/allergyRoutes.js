
import express from "express";

import {
    updateAllergies,
    getAllergies
} from "../controllers/allergyController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Save or update customer allergies
router.put("/", protect, updateAllergies);

// Get customer allergies
router.get("/", protect, getAllergies);

export default router;
