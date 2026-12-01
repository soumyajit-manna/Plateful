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

export { listFood, addFood, removeFood };
