
import "dotenv/config";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import connectDB from "../config/db.js";
import Restaurant from "../models/restaurantModel.js";
import Dish from "../models/dishModel.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const importData = async () => {
    try {
        await connectDB();

        const restaurantsPath = path.join(
            __dirname,
            "../data/restaurants.json"
        );

        const dishesPath = path.join(
            __dirname,
            "../data/dishes.json"
        );

        const restaurants = JSON.parse(
            fs.readFileSync(restaurantsPath, "utf-8")
        );

        const dishes = JSON.parse(
            fs.readFileSync(dishesPath, "utf-8")
        );

        console.log(`Found ${restaurants.length} restaurants`);
        console.log(`Found ${dishes.length} dishes`);

        // Validate dataset relationships before importing.
        const restaurantIds = new Set(
            restaurants.map(restaurant => restaurant.id)
        );

        const invalidDishes = dishes.filter(
            dish => !restaurantIds.has(dish.restaurant_id)
        );

        if (invalidDishes.length > 0) {
            throw new Error(
                `${invalidDishes.length} dishes reference unknown restaurants`
            );
        }

        const restaurantDocuments = restaurants.map(restaurant => ({
            _id: restaurant.id,
            name: restaurant.name,
            city: restaurant.city,
            cuisine: restaurant.cuisine,
            description: restaurant.description,
            lat: restaurant.lat,
            lng: restaurant.lng,
            rating: restaurant.rating,
            open_hours: restaurant.open_hours,
            is_open: restaurant.is_open,
            price_band: restaurant.price_band,
            isActive: true
            
        }));

        const dishDocuments = dishes.map(dish => ({
            _id: dish.id,
            restaurant: dish.restaurant_id,
            name: dish.name,
            veg_type: dish.veg_type,
            jain_friendly: dish.jain_friendly,
            spice_level: dish.spice_level,
            allergens: dish.allergens,
            price: dish.price,
            prep_minutes: dish.prep_minutes,
            rating: dish.rating,
            isAvailable: true
        }));

        // Replace previous dataset records safely.
        await Dish.deleteMany({});
        await Restaurant.deleteMany({});

        await Restaurant.insertMany(restaurantDocuments);
        await Dish.insertMany(dishDocuments);

        console.log("================================");
        console.log("DATA IMPORT SUCCESSFUL!");
        console.log(`Restaurants imported: ${restaurantDocuments.length}`);
        console.log(`Dishes imported: ${dishDocuments.length}`);
        console.log("================================");

    } catch (error) {
        console.error("DATA IMPORT FAILED:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

importData();
