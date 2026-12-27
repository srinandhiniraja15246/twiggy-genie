
import User from "../models/userModel.js";

// SAVE CUSTOMER ALLERGIES
export const updateAllergies = async (req, res) => {
    try {
        const { allergies } = req.body;

        if (!Array.isArray(allergies)) {
            return res.status(400).json({
                success: false,
                message: "Allergies must be provided as an array"
            });
        }

        const normalizedAllergies = [
            ...new Set(
                allergies
                    .filter((item) => typeof item === "string")
                    .map((item) => item.trim().toLowerCase())
                    .filter(Boolean)
            )
        ];

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                $set: {
                    allergies: normalizedAllergies
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Allergy preferences updated successfully",
            allergies: user.allergies
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET CUSTOMER ALLERGIES
export const getAllergies = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select("allergies");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        return res.status(200).json({
            success: true,
            allergies: user.allergies || []
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
