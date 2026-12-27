import express from "express";

import protect from "../middleware/authMiddleware.js";

import {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart
} from "../controllers/cartController.js";

const router = express.Router();

router.use(protect);

router.get("/",getCart);
router.post("/add",addToCart);
router.put("/update/:dishId",updateCartItem);
router.delete("/remove/:dishId",removeCartItem);
router.delete("/clear", clearCart);

export default router;

