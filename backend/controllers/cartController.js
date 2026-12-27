
import Cart from "../models/cartModel.js";
import Dish from "../models/dishModel.js";
import User from "../models/userModel.js";

// Normalize allergen names so "peanuts" and "peanut"
// are treated as the same allergen.
const normalizeAllergen = (value) => {
    const allergen = String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

    const aliases = {
        peanuts: "peanut",
        groundnut: "peanut",
        groundnuts: "peanut",
        milk: "dairy",
        lactose: "dairy",
        treenuts: "treenut",
        treenuts: "treenut",
        almonds: "treenut",
        cashews: "treenut",
        walnuts: "treenut",
        eggs: "egg",
        soybeans: "soy",
        soya: "soy",
        wheat: "gluten"
    };

    return aliases[allergen] || allergen;
};

// Check whether a dish conflicts with the customer's allergies.
// If allergen information is missing or empty, block the dish
// when the customer has declared allergies.
const checkAllergens = (dish, allergies = []) => {
    const customerAllergies = allergies
        .map(normalizeAllergen)
        .filter(Boolean);

    if (customerAllergies.length === 0) {
        return {
            blocked: false,
            matches: [],
            reason: null
        };
    }

    if (
        !Array.isArray(dish.allergens) ||
        dish.allergens.length === 0
    ) {
        return {
            blocked: true,
            matches: [],
            reason: "Allergen information is unavailable for this dish."
        };
    }

    const dishAllergens = dish.allergens.map(normalizeAllergen);

    const matches = customerAllergies.filter((allergen) =>
        dishAllergens.includes(allergen)
    );

    return {
        blocked: matches.length > 0,
        matches,
        reason: matches.length > 0
            ? "This dish contains an allergen declared in your profile."
            : null
    };
};

// Get customer and check their declared allergies.
const validateDishForCustomer = async (dish, userId) => {
    const user = await User.findById(userId);

    if (!user) {
        return {
            success: false,
            status: 404,
            message: "Customer account not found"
        };
    }

    const result = checkAllergens(
        dish,
        user.allergies || []
    );

    if (result.blocked) {
        return {
            success: false,
            status: 403,
            message: result.reason,
            blockedAllergens: result.matches,
            dishName: dish.name
        };
    }

    return { success: true };
};

// Calculate total using actual database prices.
const calculateCartTotal = async (items) => {
    const dishIds = items.map((item) => item.dish);

    const dishes = await Dish.find({
        _id: { $in: dishIds }
    });

    const dishMap = new Map(
        dishes.map((dish) => [dish._id, dish])
    );

    let total = 0;

    for (const item of items) {
        const dish = dishMap.get(item.dish);

        if (!dish || !Number.isFinite(dish.price)) {
            throw new Error("Invalid dish or dish price in cart");
        }

        total += dish.price * item.quantity;
    }

    return total;
};

// Validate customer's budget.
const validateBudget = (budget) => {
    return (
        typeof budget === "number" &&
        Number.isFinite(budget) &&
        budget >= 0
    );
};

// GET CART
export const getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user.id
        })
            .populate("restaurant", "name")
            .populate("items.dish");

        if (!cart) {
            return res.status(200).json({
                success: true,
                cart: { items: [] },
                totalAmount: 0
            });
        }

        const totalAmount = cart.items.reduce(
            (total, item) => {
                if (!item.dish) return total;

                return total +
                    item.dish.price * item.quantity;
            },
            0
        );

        return res.status(200).json({
            success: true,
            cart,
            totalAmount,
            maxBudget: cart.maxBudget
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ADD TO CART
export const addToCart = async (req, res) => {
    try {
        const {
            dishId,
            quantity = 1,
            maxBudget
        } = req.body;

        if (
            typeof dishId !== "string" ||
            !dishId.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid dish ID is required"
            });
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer"
            });
        }

        if (
            maxBudget !== undefined &&
            !validateBudget(maxBudget)
        ) {
            return res.status(400).json({
                success: false,
                message: "Budget must be a valid non-negative number"
            });
        }

        const dish = await Dish.findOne({
            _id: dishId.trim(),
            isAvailable: true
        });

        if (!dish) {
            return res.status(404).json({
                success: false,
                message: "Dish not found or unavailable"
            });
        }

        // BACKEND ALLERGEN PROTECTION
        const allergyCheck = await validateDishForCustomer(
            dish,
            req.user.id
        );

        if (!allergyCheck.success) {
            return res.status(allergyCheck.status).json({
                success: false,
                message: allergyCheck.message,
                blockedAllergens: allergyCheck.blockedAllergens || [],
                dishName: allergyCheck.dishName || dish.name
            });
        }

        let cart = await Cart.findOne({
            user: req.user.id
        });

        if (
            cart &&
            String(cart.restaurant) !== String(dish.restaurant)
        ) {
            return res.status(409).json({
                success: false,
                message: "Your cart already contains items from another restaurant. Clear it first."
            });
        }

        if (!cart) {
            cart = new Cart({
                user: req.user.id,
                restaurant: dish.restaurant,
                items: []
            });
        }

        if (maxBudget !== undefined) {
            cart.maxBudget = maxBudget;
        }

        const existingItem = cart.items.find(
            (item) => item.dish === dishId.trim()
        );

        const projectedItems = cart.items.map((item) => ({
            dish: item.dish,
            quantity:
                item.dish === dishId.trim()
                    ? item.quantity + quantity
                    : item.quantity
        }));

        if (!existingItem) {
            projectedItems.push({
                dish: dishId.trim(),
                quantity
            });
        }

        const projectedTotal = await calculateCartTotal(
            projectedItems
        );

        if (
            cart.maxBudget !== null &&
            cart.maxBudget !== undefined &&
            projectedTotal > cart.maxBudget
        ) {
            return res.status(400).json({
                success: false,
                message: "Adding this item would exceed your cart budget.",
                maxBudget: cart.maxBudget,
                projectedTotal
            });
        }

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.items.push({
                dish: dishId.trim(),
                quantity
            });
        }

        await cart.save();

        await cart.populate("restaurant", "name");
        await cart.populate("items.dish");

        return res.status(200).json({
            success: true,
            message: "Item added to cart",
            cart,
            totalAmount: projectedTotal,
            maxBudget: cart.maxBudget
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE CART ITEM QUANTITY
export const updateCartItem = async (req, res) => {
    try {
        const { quantity } = req.body;
        const { dishId } = req.params;

        if (
            !dishId ||
            typeof dishId !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid dish ID"
            });
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer"
            });
        }

        const cart = await Cart.findOne({
            user: req.user.id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found"
            });
        }

        const item = cart.items.find(
            (item) => item.dish === dishId
        );

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found in cart"
            });
        }

        // Check allergens again before allowing an update.
        const dish = await Dish.findById(dishId);

        if (!dish || !dish.isAvailable) {
            return res.status(404).json({
                success: false,
                message: "Dish not found or unavailable"
            });
        }

        const allergyCheck = await validateDishForCustomer(
            dish,
            req.user.id
        );

        if (!allergyCheck.success) {
            return res.status(allergyCheck.status).json({
                success: false,
                message: allergyCheck.message,
                blockedAllergens: allergyCheck.blockedAllergens || [],
                dishName: allergyCheck.dishName || dish.name
            });
        }

        const projectedItems = cart.items.map((item) => ({
            dish: item.dish,
            quantity:
                item.dish === dishId
                    ? quantity
                    : item.quantity
        }));

        const projectedTotal = await calculateCartTotal(
            projectedItems
        );

        if (
            cart.maxBudget !== null &&
            cart.maxBudget !== undefined &&
            projectedTotal > cart.maxBudget
        ) {
            return res.status(400).json({
                success: false,
                message: "Updating this quantity would exceed your cart budget.",
                maxBudget: cart.maxBudget,
                projectedTotal
            });
        }

        item.quantity = quantity;

        await cart.save();

        await cart.populate("restaurant", "name");
        await cart.populate("items.dish");

        return res.status(200).json({
            success: true,
            message: "Cart updated",
            cart,
            totalAmount: projectedTotal,
            maxBudget: cart.maxBudget
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// REMOVE CART ITEM
export const removeCartItem = async (req, res) => {
    try {
        const { dishId } = req.params;

        if (
            !dishId ||
            typeof dishId !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid dish ID"
            });
        }

        const cart = await Cart.findOne({
            user: req.user.id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found"
            });
        }

        cart.items = cart.items.filter(
            (item) => item.dish !== dishId
        );

        if (cart.items.length === 0) {
            await Cart.findOneAndDelete({
                user: req.user.id
            });

            return res.status(200).json({
                success: true,
                message: "Item removed and cart cleared"
            });
        }

        await cart.save();

        const totalAmount = await calculateCartTotal(
            cart.items
        );

        await cart.populate("restaurant", "name");
        await cart.populate("items.dish");

        return res.status(200).json({
            success: true,
            message: "Item removed from cart",
            cart,
            totalAmount,
            maxBudget: cart.maxBudget
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// CLEAR CART
export const clearCart = async (req, res) => {
    try {
        await Cart.findOneAndDelete({
            user: req.user.id
        });

        return res.status(200).json({
            success: true,
            message: "Cart cleared successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
