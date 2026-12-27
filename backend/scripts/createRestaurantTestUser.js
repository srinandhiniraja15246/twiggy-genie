import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";

import User from "../models/userModel.js";
import Restaurant from "../models/restaurantModel.js";

const createTestUser = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");

        const restaurant = await Restaurant.findById("R006");

        if (!restaurant) {
            throw new Error("Restaurant R006 not found.");
        }

        const email = "twiggy.restaurant.test@example.com";
        const password = crypto.randomBytes(16).toString("hex");
        const hashedPassword = await bcrypt.hash(password, 10);

        await User.findOneAndUpdate(
            { email },
            {
                name: "Twiggy Test Restaurant",
                email,
                password: hashedPassword,
                role: "restaurant",
                restaurantId: "R006"
            },
            { upsert: true, new: true, runValidators: true }
        );

        console.log("Restaurant test account password reset!");
        console.log("Email:", email);
        console.log("New temporary password:", password);
        console.log("Restaurant ID: R006");

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createTestUser();

