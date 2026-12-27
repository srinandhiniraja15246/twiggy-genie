
import mongoose from "mongoose";
import Restaurant from "../models/restaurantModel.js";
import Dish from "../models/dishModel.js";

export const getRestaurants = async (req, res) => {
    try {
        const restaurants = await Restaurant.find({
            $or: [
                { isActive: true },
                { isActive: { $exists: false } }
            ]
        }).lean();

        return res.status(200).json({
            success: true,
            count: restaurants.length,
            restaurants
        });

    } catch (error) {
        console.error("Get restaurants error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getRestaurantMenu = async (req, res) => {
    try {
        const requestedId = req.params.id;

        // Find restaurant using dataset ID or MongoDB ObjectId.
        let restaurant;

        if (mongoose.Types.ObjectId.isValid(requestedId)) {
            restaurant = await Restaurant.collection.findOne({
                _id: new mongoose.Types.ObjectId(requestedId)
            });
        } else {
            restaurant = await Restaurant.collection.findOne({
                id: requestedId
            });
        }

        if (!restaurant || restaurant.isActive === false) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found"
            });
        }

        const {
            excludeAllergens,
            vegType,
            jainFriendly,
            maxPrice
        } = req.query;

        const validTypes = ["veg", "nonveg", "egg"];

        if (
            vegType &&
            !validTypes.includes(vegType.toLowerCase())
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid vegType. Use veg, nonveg or egg."
            });
        }

        if (
            jainFriendly !== undefined &&
            !["true", "false"].includes(jainFriendly.toLowerCase())
        ) {
            return res.status(400).json({
                success: false,
                message: "jainFriendly must be true or false."
            });
        }

        let budget;

        if (maxPrice !== undefined) {
            budget = Number(maxPrice);

            if (!Number.isFinite(budget) || budget < 0) {
                return res.status(400).json({
                    success: false,
                    message: "maxPrice must be a valid non-negative number."
                });
            }
        }

        // Imported Atlas documents use restaurant_id: "R001".
        const datasetRestaurantId = restaurant.id;

        const dishes = await Dish.collection.find({
            restaurant_id: datasetRestaurantId
        }).toArray();

        let filteredDishes = dishes;

        // Allergen filtering
        const allergensToExclude = String(excludeAllergens || "")
            .split(",")
            .map((item) => item.trim().toLowerCase())
            .filter(Boolean);

        if (allergensToExclude.length > 0) {
            filteredDishes = filteredDishes.filter((dish) => {
                if (!Array.isArray(dish.allergens)) {
                    return false;
                }

                const allergens = dish.allergens.map((item) =>
                    String(item).trim().toLowerCase()
                );

                return !allergensToExclude.some((allergen) =>
                    allergens.includes(allergen)
                );
            });
        }

        // Vegetarian / non-vegetarian / egg filtering
        if (vegType) {
            filteredDishes = filteredDishes.filter(
                (dish) =>
                    String(dish.veg_type).toLowerCase() ===
                    vegType.toLowerCase()
            );
        }

        // Jain-friendly filtering
        if (jainFriendly !== undefined) {
            filteredDishes = filteredDishes.filter(
                (dish) => dish.jain_friendly === (jainFriendly === "true")
            );
        }

        // Maximum price filtering
        if (budget !== undefined) {
            filteredDishes = filteredDishes.filter(
                (dish) =>
                    Number.isFinite(Number(dish.price)) &&
                    Number(dish.price) <= budget
            );
        }

        return res.status(200).json({
            success: true,
            restaurant,
            count: filteredDishes.length,
            filters: {
                excludeAllergens: allergensToExclude,
                vegType: vegType || null,
                jainFriendly: jainFriendly ?? null,
                maxPrice: budget ?? null
            },
            dishes: filteredDishes
        });

    } catch (error) {
        console.error("Restaurant menu error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve restaurant menu.",
            error: error.message
        });
    }
};

