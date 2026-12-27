
import Restaurant from "../models/restaurantModel.js";
import Dish from "../models/dishModel.js";

export const getRestaurants = async (req, res) => {
    try {
        const restaurants = await Restaurant.find({
            isActive: true
        });

        return res.status(200).json({
            success: true,
            count: restaurants.length,
            restaurants
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getRestaurantMenu = async (req, res) => {
    try {
        const restaurant = await Restaurant.findById(req.params.id);

        if (!restaurant || !restaurant.isActive) {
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

        // Validate vegetarian category.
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

        // Validate Jain-friendly filter.
        if (
            jainFriendly !== undefined &&
            !["true", "false"].includes(jainFriendly.toLowerCase())
        ) {
            return res.status(400).json({
                success: false,
                message: "jainFriendly must be true or false."
            });
        }

        // Validate maximum price.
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

        // Get available dishes.
        const dishes = await Dish.find({
            restaurant: restaurant._id,
            isAvailable: true
        });

        let filteredDishes = dishes;

        // 1. Allergen filtering.
        const allergensToExclude = String(excludeAllergens || "")
            .split(",")
            .map((item) => item.trim().toLowerCase())
            .filter(Boolean);

        if (allergensToExclude.length > 0) {
            filteredDishes = filteredDishes.filter((dish) => {
                // Exclude dishes with missing allergen information.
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

        // 2. Vegetarian / non-vegetarian / egg filtering.
        if (vegType) {
            filteredDishes = filteredDishes.filter(
                (dish) => dish.veg_type === vegType.toLowerCase()
            );
        }

        // 3. Jain-friendly filtering.
        if (jainFriendly === "true") {
            filteredDishes = filteredDishes.filter(
                (dish) => dish.jain_friendly === true
            );
        }

        if (jainFriendly === "false") {
            filteredDishes = filteredDishes.filter(
                (dish) => dish.jain_friendly === false
            );
        }

        // 4. Maximum dish price filtering.
        if (budget !== undefined) {
            filteredDishes = filteredDishes.filter(
                (dish) =>
                    Number.isFinite(dish.price) &&
                    dish.price <= budget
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
        console.error("Restaurant menu error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve restaurant menu."
        });
    }
};
