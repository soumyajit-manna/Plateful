import mongoose from "mongoose";
import foodModel from "../models/foodModel.js";
import fs from "fs/promises";
import path from "path";
import { uploadsDirectory } from "../utils/uploadStorage.js";
import { deleteFoodImage, uploadFoodImage } from "../utils/cloudinary.js";

// all food list
const listFood = async (req, res) => {
  try {
    const foods = await foodModel.find({});
    res.json({ success: true, data: foods });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error" });
  }
};

// add food
const addFood = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Image is required" });
    }

    const uploadedImage = await uploadFoodImage(req.file.buffer);

    try {
      const food = new foodModel({
        name: req.body.name,
        description: req.body.description,
        price: req.body.price,
        category: req.body.category,
        image: uploadedImage.url,
        imagePublicId: uploadedImage.publicId,
      });

      await food.save();
    } catch (error) {
      try {
        await deleteFoodImage(uploadedImage.publicId);
      } catch (cleanupError) {
        console.error("Could not clean up uploaded Cloudinary image:", cleanupError);
      }
      throw error;
    }

    res.json({ success: true, message: "Food Added" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error" });
  }
};

// delete food
const removeFood = async (req, res) => {
  try {
    const food = await foodModel.findById(req.body.id);
    if (food.imagePublicId) {
      await deleteFoodImage(food.imagePublicId);
    } else if (!/^https?:\/\//i.test(food.image)) {
      try {
        await fs.unlink(path.join(uploadsDirectory, path.basename(food.image)));
      } catch (error) {
        if (error.code !== "ENOENT") {
          throw error;
        }
        console.warn(`Image file was already missing: ${food.image}`);
      }
    }

    await foodModel.findByIdAndDelete(req.body.id);
    res.json({ success: true, message: "Food Removed" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error" });
  }
};

const setFoodAvailability = async (req, res) => {
  const { id, isAvailable } = req.body ?? {};
  if (
    typeof id !== "string" ||
    !mongoose.isValidObjectId(id) ||
    typeof isAvailable !== "boolean"
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid menu item and availability value are required.",
    });
  }

  try {
    const food = await foodModel.findByIdAndUpdate(
      id,
      { isAvailable },
      { new: true, runValidators: true }
    );
    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.json({
      success: true,
      data: food,
      message: isAvailable ? "Item marked available." : "Item marked sold out.",
    });
  } catch (error) {
    console.error("Could not update menu item availability:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update menu item availability.",
    });
  }
};

export { listFood, addFood, removeFood, setFoodAvailability };
