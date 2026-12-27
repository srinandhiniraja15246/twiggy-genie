import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import User from "../models/userModel.js";

const resetPassword = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");

  const email = process.env.RESET_EMAIL;
        const password = crypto.randomBytes(16).toString("hex");
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.findOneAndUpdate(
            { email },
            { $set: { password: hashedPassword } },
            { returnDocument: "after" }
        );

        if (!user) {
            throw new Error("Customer account not found");
        }

        console.log("Customer password reset successfully!");
        console.log("Email:", email);
        console.log("New temporary password:", password);

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

resetPassword();
