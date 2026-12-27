
import express from "express";
import protect from "../middleware/authMiddleware.js";

import {
    previewOrder,
    placeOrder,
    confirmLatestOrder,
    trackOrder,
    trackLatestOrder,
    cancelOrder,
    updateOrderStatus
} from "../controllers/orderController.js";

const router = express.Router();

// All order routes require authentication
router.use(protect);

// Preview and confirmation
router.post("/preview", previewOrder);
router.post("/confirm", placeOrder);
router.post("/confirm-latest", confirmLatestOrder);

// Track orders
router.get("/latest", trackLatestOrder);
router.get("/track/:orderId", trackOrder);

// Cancel order
router.put("/cancel/:orderId", cancelOrder);

// Admin / restaurant order status update
router.put("/status/:orderId", updateOrderStatus);

export default router;
