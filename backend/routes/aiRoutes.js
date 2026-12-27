
import express from "express";
import protect from "../middleware/authMiddleware.js";
import { generateAIResponse } from "../services/aiService.js";

const router = express.Router();

router.post("/chat", protect, async (req, res) => {
    try {
        const { message, history } = req.body;

        if (
            !message ||
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid message"
            });
        }

        // Validate and limit conversation history
        const safeHistory = Array.isArray(history)
            ? history
                .filter(
                    (item) =>
                        item &&
                        ["user", "assistant"].includes(item.role) &&
                        typeof item.text === "string"
                )
                .slice(-20)
                .map((item) => ({
                    role: item.role,
                    text: item.text.slice(0, 4000)
                }))
            : [];

        console.log("\n========== AI REQUEST ==========");
        console.log("User ID:", req.user?.id);
        console.log("Message received");
        console.log("History messages:", safeHistory.length);

        const reply = await generateAIResponse(
            message.trim(),
            req.headers.authorization,
            safeHistory
        );

        console.log("AI response generated successfully");
        console.log("================================\n");

        return res.status(200).json({
            success: true,
            reply
        });

    } catch (error) {
        console.error("\n========== AI AGENT ERROR ==========");
        console.error("Error name:", error.name || "Unknown");
        console.error("Error message:", error.message || "Unknown error");

        if (error.cause) {
            console.error(
                "Error cause:",
                error.cause.message || String(error.cause)
            );
        }

        if (error.stack) {
            console.error("Stack trace:", error.stack);
        }

        console.error("====================================\n");

        return res.status(500).json({
            success: false,
            message: "AI response failed"
        });
    }
});

export default router;
