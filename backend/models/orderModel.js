
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        restaurant: {
            type: String,
            ref: "Restaurant",
            required: true
        },

        restaurantName: {
            type: String,
            required: true
        },

        items: [
            {
                dish: {
                    type: String,
                    ref: "Dish",
                    required: true
                },
                dishName: {
                    type: String,
                    required: true
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1
                },
                price: {
                    type: Number,
                    required: true
                }
            }
        ],

        totalAmount: {
            type: Number,
            required: true
        },

        status: {
            type: String,
            enum: [
                "awaiting_confirmation",
                "placed",
                "confirmed",
                "preparing",
                "out_for_delivery",
                "delivered",
                "cancelled"
            ],
            default: "awaiting_confirmation"
        },

        statusHistory: [
            {
                status: {
                    type: String,
                    enum: [
                        "awaiting_confirmation",
                        "placed",
                        "confirmed",
                        "preparing",
                        "out_for_delivery",
                        "delivered",
                        "cancelled"
                    ],
                    required: true
                },
                updatedAt: {
                    type: Date,
                    default: Date.now
                },
                message: {
                    type: String,
                    default: ""
                }
            }
        ],

        confirmationId: {
            type: String,
            default: undefined
        },

        confirmationExpiresAt: {
            type: Date
        }
    },
    { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
