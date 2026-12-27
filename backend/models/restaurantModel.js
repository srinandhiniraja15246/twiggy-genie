
import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            required: true
        },
        name: {
            type: String,
            required: true,
            trim: true
        },
        city: {
            type: String,
            required: true
        },
        cuisine: {
            type: String,
            default: ""
        },
        description: {
            type: String,
            default: ""
        },
        lat: Number,
        lng: Number,
        rating: {
            type: Number,
            default: 0
        },
        open_hours: String,
        is_open: {
            type: Boolean,
            default: false
        },
        price_band: Number,
        isActive: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

const Restaurant = mongoose.model("Restaurant", restaurantSchema);

export default Restaurant;


