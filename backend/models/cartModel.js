
import mongoose from "mongoose";

const cartSchema = new mongoose.Schema(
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

        maxBudget: {
            type: Number,
            min: 0,
            default: null
        },

        items: [
            {
                dish: {
                    type: String,
                    ref: "Dish",
                    required: true
                },

                quantity: {
                    type: Number,
                    default: 1,
                    min: 1
                }
            }
        ]
    },
    { timestamps: true }
);

const Cart = mongoose.model("Cart", cartSchema);

export default Cart;
