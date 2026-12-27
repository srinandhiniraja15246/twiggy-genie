
import mongoose from "mongoose";

const dishSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            required: true
        },
        id: {
            type: String
        },
        restaurant_id: {
            type: String,
            required: true
        },
        name: {
            type: String,
            required: true,
            trim: true
        },
        veg_type: {
            type: String,
            enum: ["veg", "nonveg", "egg"],
            required: true
        },
        jain_friendly: {
            type: Boolean,
            default: false
        },
        spice_level: {
            type: Number,
            min: 0,
            max: 5
        },
        allergens: {
            type: [String],
            default: []
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        prep_minutes: Number,
        rating: Number,
        isAvailable: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

const Dish = mongoose.model("Dish", dishSchema);

export default Dish;



