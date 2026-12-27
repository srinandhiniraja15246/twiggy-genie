
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: ["customer", "admin", "restaurant"],
            default: "customer"
        },

        restaurantId: {
            type: String,
            ref: "Restaurant",
            default: null
        },

        // Customer allergy preferences
        allergies: {
            type: [String],
            default: [],
            set: (values) => [
                ...new Set(
                    values
                        .map((value) =>
                            String(value).trim().toLowerCase()
                        )
                        .filter(Boolean)
                )
            ]
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

export default User;
