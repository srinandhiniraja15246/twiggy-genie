
import crypto from "crypto";
import mongoose from "mongoose";

import Cart from "../models/cartModel.js";
import Order from "../models/orderModel.js";
import User from "../models/userModel.js";
import Dish from "../models/dishModel.js";

// ============================================
// ORDER STATUS TRANSITIONS
// ============================================

const statusTransitions = {
    placed: ["confirmed", "cancelled"],
    confirmed: ["preparing"],
    preparing: ["out_for_delivery"],
    out_for_delivery: ["delivered"],
    delivered: [],
    cancelled: [],
    awaiting_confirmation: []
};

const statusMessages = {
    placed: "Your order has been placed.",
    confirmed: "The restaurant has confirmed your order.",
    preparing: "Your food is being prepared.",
    out_for_delivery: "Your order is out for delivery.",
    delivered: "Your order has been delivered.",
    cancelled: "Your order has been cancelled."
};

// ============================================
// ALLERGEN VALIDATION
// ============================================

const normalizeAllergen = (value) => {
    const allergen = String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

    const aliases = {
        peanuts: "peanut",
        groundnut: "peanut",
        groundnuts: "peanut",
        milk: "dairy",
        lactose: "dairy",
        treenuts: "treenut",
        almonds: "treenut",
        cashews: "treenut",
        walnuts: "treenut",
        eggs: "egg",
        soybeans: "soy",
        soya: "soy",
        wheat: "gluten"
    };

    return aliases[allergen] || allergen;
};

const checkDishAllergens = (dish, allergies = []) => {
    const customerAllergies = allergies
        .map(normalizeAllergen)
        .filter(Boolean);

    if (customerAllergies.length === 0) {
        return {
            blocked: false,
            matches: []
        };
    }

    if (
        !Array.isArray(dish.allergens) ||
        dish.allergens.length === 0
    ) {
        return {
            blocked: true,
            matches: [],
            reason: "Allergen information is unavailable for this dish."
        };
    }

    const dishAllergens = dish.allergens.map(normalizeAllergen);

    const matches = customerAllergies.filter(
        allergen => dishAllergens.includes(allergen)
    );

    return {
        blocked: matches.length > 0,
        matches,
        reason: matches.length > 0
            ? "This dish contains an allergen declared in your profile."
            : null
    };
};

const validateOrderAllergens = async (dishes, userId) => {
    const user = await User.findById(userId);

    if (!user) {
        return {
            success: false,
            status: 404,
            message: "Customer account not found"
        };
    }

    const allergies = user.allergies || [];

    if (allergies.length === 0) {
        return { success: true };
    }

    for (const dish of dishes) {
        if (!dish) {
            return {
                success: false,
                status: 400,
                message: "Dish information is missing."
            };
        }

        const result = checkDishAllergens(dish, allergies);

        if (result.blocked) {
            return {
                success: false,
                status: 403,
                message: result.reason,
                dishName: dish.name,
                blockedAllergens: result.matches
            };
        }
    }

    return { success: true };
};

// ============================================
// RECORD ORDER STATUS
// ============================================

const recordStatus = (order, status, message) => {
    order.status = status;

    order.statusHistory.push({
        status,
        message,
        updatedAt: new Date()
    });
};

// ============================================
// 1. PREVIEW ORDER
// ============================================

export const previewOrder = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user.id
        })
            .populate("restaurant", "name")
            .populate("items.dish");

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty"
            });
        }

        if (!cart.restaurant) {
            return res.status(400).json({
                success: false,
                message: "Restaurant information is missing"
            });
        }

        let totalAmount = 0;
        const orderItems = [];
        const dishesToValidate = [];

        for (const item of cart.items) {
            const dish = item.dish;

            if (!dish || !dish.isAvailable) {
                return res.status(400).json({
                    success: false,
                    message: "One or more dishes are unavailable"
                });
            }

            if (
                !Number.isInteger(item.quantity) ||
                item.quantity < 1 ||
                !Number.isFinite(dish.price) ||
                dish.price < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid cart item or price"
                });
            }

            dishesToValidate.push(dish);
            totalAmount += dish.price * item.quantity;

            orderItems.push({
                dish: dish._id,
                dishName: dish.name,
                price: dish.price,
                quantity: item.quantity
            });
        }

        const allergyCheck = await validateOrderAllergens(
            dishesToValidate,
            req.user.id
        );

        if (!allergyCheck.success) {
            return res.status(allergyCheck.status).json({
                success: false,
                message: allergyCheck.message,
                dishName: allergyCheck.dishName || null,
                blockedAllergens: allergyCheck.blockedAllergens || []
            });
        }

        if (
            cart.maxBudget !== null &&
            cart.maxBudget !== undefined &&
            totalAmount > cart.maxBudget
        ) {
            return res.status(400).json({
                success: false,
                message: "Your order exceeds your saved budget.",
                maxBudget: cart.maxBudget,
                totalAmount,
                remainingBudget: cart.maxBudget - totalAmount
            });
        }

        await Order.deleteMany({
            user: req.user.id,
            status: "awaiting_confirmation"
        });

        const confirmationId = crypto.randomUUID();

        const expiresAt = new Date(
            Date.now() + 10 * 60 * 1000
        );

        const order = await Order.create({
            user: req.user.id,
            restaurant: cart.restaurant._id,
            restaurantName: cart.restaurant.name,
            items: orderItems,
            totalAmount,
            confirmationId,
            confirmationExpiresAt: expiresAt,
            status: "awaiting_confirmation",
            statusHistory: [{
                status: "awaiting_confirmation",
                message: "Order preview created.",
                updatedAt: new Date()
            }]
        });

        return res.status(201).json({
            success: true,
            message: "Order preview created. Confirm before placing your order.",
            orderId: order._id,
            confirmationId,
            expiresAt,
            restaurant: order.restaurantName,
            items: order.items,
            totalAmount: order.totalAmount,
            maxBudget: cart.maxBudget,
            remainingBudget:
                cart.maxBudget !== null &&
                cart.maxBudget !== undefined
                    ? cart.maxBudget - totalAmount
                    : null,
            status: order.status
        });

    } catch (error) {
        console.error("Preview order error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// 2. PLACE ORDER
// ============================================

export const placeOrder = async (req, res) => {
    try {
        const { orderId, confirmationId } = req.body;

        if (!orderId || !confirmationId) {
            return res.status(400).json({
                success: false,
                message: "Order ID and confirmation ID are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            user: req.user.id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.status !== "awaiting_confirmation") {
            return res.status(400).json({
                success: false,
                message: "This order is no longer valid"
            });
        }

        if (
            !order.confirmationExpiresAt ||
            order.confirmationExpiresAt < new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Order confirmation has expired. Please preview again."
            });
        }

        if (order.confirmationId !== confirmationId) {
            return res.status(403).json({
                success: false,
                message: "Invalid confirmation ID"
            });
        }

        const dishIds = order.items.map(item => item.dish);

        const dishes = await Dish.find({
            _id: { $in: dishIds }
        });

        const dishMap = new Map(
            dishes.map(dish => [String(dish._id), dish])
        );

        const dishesToValidate = [];

        for (const item of order.items) {
            const dish = dishMap.get(String(item.dish));

            if (!dish || !dish.isAvailable) {
                return res.status(400).json({
                    success: false,
                    message: `Dish ${item.dishName} is unavailable. Please preview your order again.`
                });
            }

            dishesToValidate.push(dish);
        }

        const allergyCheck = await validateOrderAllergens(
            dishesToValidate,
            req.user.id
        );

        if (!allergyCheck.success) {
            return res.status(allergyCheck.status).json({
                success: false,
                message: allergyCheck.message,
                dishName: allergyCheck.dishName || null,
                blockedAllergens: allergyCheck.blockedAllergens || []
            });
        }

        const cart = await Cart.findOne({
            user: req.user.id
        });

        if (
            cart &&
            cart.maxBudget !== null &&
            cart.maxBudget !== undefined &&
            order.totalAmount > cart.maxBudget
        ) {
            return res.status(400).json({
                success: false,
                message: "Order exceeds your saved budget."
            });
        }

        const updateResult = await Order.updateOne(
            {
                _id: order._id,
                user: req.user.id,
                status: "awaiting_confirmation",
                confirmationId,
                confirmationExpiresAt: {
                    $gt: new Date()
                }
            },
            {
                $set: {
                    status: "placed"
                },
                $push: {
                    statusHistory: {
                        status: "placed",
                        message: statusMessages.placed,
                        updatedAt: new Date()
                    }
                },
                $unset: {
                    confirmationId: 1,
                    confirmationExpiresAt: 1
                }
            }
        );

        if (updateResult.modifiedCount !== 1) {
            return res.status(409).json({
                success: false,
                message: "Order confirmation failed. Please preview again."
            });
        }

        const updatedOrder = await Order.findById(order._id);

        await Cart.findOneAndDelete({
            user: req.user.id
        });

        return res.status(200).json({
            success: true,
            message: "Order placed successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("Place order error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// 3. CONFIRM LATEST PENDING ORDER (AI AGENT)
// ============================================

export const confirmLatestOrder = async (req, res) => {
    try {
        const pendingOrder = await Order.findOne({
            user: req.user.id,
            status: "awaiting_confirmation"
        }).sort({ createdAt: -1 });

        if (!pendingOrder) {
            return res.status(404).json({
                success: false,
                message: "No pending order preview found. Please preview your cart first."
            });
        }

        if (
            !pendingOrder.confirmationId ||
            !pendingOrder.confirmationExpiresAt ||
            pendingOrder.confirmationExpiresAt <= new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Order preview has expired. Please preview again."
            });
        }

        req.body = {
            orderId: String(pendingOrder._id),
            confirmationId: pendingOrder.confirmationId
        };

        return await placeOrder(req, res);

    } catch (error) {
        console.error("Confirm latest order error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// 4. TRACK ORDER BY ID
// ============================================

export const trackOrder = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            user: req.user.id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        console.error("Track order error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// 5. TRACK LATEST ORDER
// ============================================

export const trackLatestOrder = async (req, res) => {
    try {
        const order = await Order.findOne({
            user: req.user.id,
            status: {
                $in: [
                    "placed",
                    "confirmed",
                    "preparing",
                    "out_for_delivery",
                    "delivered",
                    "cancelled"
                ]
            }
        }).sort({ createdAt: -1 });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "You don't have any placed orders yet."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Latest order retrieved successfully",
            order
        });

    } catch (error) {
        console.error("Track latest order error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// 6. CANCEL ORDER
// ============================================

export const cancelOrder = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            user: req.user.id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.status !== "placed") {
            return res.status(400).json({
                success: false,
                message: "Only newly placed orders can be cancelled"
            });
        }

        const updateResult = await Order.updateOne(
            {
                _id: order._id,
                user: req.user.id,
                status: "placed"
            },
            {
                $set: {
                    status: "cancelled"
                },
                $push: {
                    statusHistory: {
                        status: "cancelled",
                        message: statusMessages.cancelled,
                        updatedAt: new Date()
                    }
                }
            }
        );

        if (updateResult.modifiedCount !== 1) {
            return res.status(409).json({
                success: false,
                message: "Order cancellation failed."
            });
        }

        const updatedOrder = await Order.findById(order._id);

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("Cancel order error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// 7. UPDATE ORDER STATUS
// ============================================

export const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body;

        console.log("STATUS UPDATE DEBUG:", {
            userId: req.user.id,
            role: req.user.role,
            restaurantId: req.user.restaurantId,
            requestedStatus: status
        });

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const allowedStatuses = [
            "confirmed",
            "preparing",
            "out_for_delivery",
            "delivered"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        if (!["admin", "restaurant"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update order status"
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (
            req.user.role === "restaurant" &&
            (
                !req.user.restaurantId ||
                String(req.user.restaurantId) !== String(order.restaurant)
            )
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot update another restaurant's order"
            });
        }

        const allowedNextStatuses =
            statusTransitions[order.status] || [];

        if (!allowedNextStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot change order status from ${order.status} to ${status}`
            });
        }

        recordStatus(
            order,
            status,
            statusMessages[status]
        );

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order
        });

    } catch (error) {
        console.error("Update order status error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
