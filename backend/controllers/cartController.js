import mongoose from "mongoose";
import foodModel from "../models/foodModel.js";
import userModel from "../models/userModel.js";

//add item to user cart
const addToCart = async (req, res) => {
  try {
    const { itemId } = req.body ?? {};
    if (typeof itemId !== "string" || !mongoose.isValidObjectId(itemId)) {
      return res.status(400).json({
        success: false,
        message: "Choose a valid menu item.",
      });
    }

    const food = await foodModel.findById(itemId).select("isAvailable");
    if (!food) {
      return res.status(404).json({
        success: false,
        message: "This menu item is no longer available.",
      });
    }
    if (food.isAvailable === false) {
      return res.status(409).json({
        success: false,
        message: "This item is sold out. Remove it from your cart to continue.",
      });
    }

    let userData = await userModel.findById(req.body.userId);
    if (!userData) {
      return res.status(401).json({ success: false, message: "User not found" });
    }
    let cartData = await userData.cartData;
    if (!cartData[itemId]) {
      cartData[itemId] = 1;
    } else {
      cartData[itemId] += 1;
    }
    await userModel.findByIdAndUpdate(req.body.userId, { cartData });
    res.json({ success: true, message: "Added to cart" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Internal server error" });
  }
};

//remove items from user cart
const removeFromCart = async (req, res) => {
  try {
    let userData = await userModel.findById(req.body.userId);
    if (!userData) {
      return res.status(401).json({ success: false, message: "User not found" });
    }
    let cartData = await userData.cartData;
    if (cartData[req.body.itemId] > 0) {
      cartData[req.body.itemId] -= 1;
    }
    await userModel.findByIdAndUpdate(req.body.userId, { cartData });
    res.json({ success: true, message: "Remove from cart" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Internal server error" });
  }
};

//fetch user cart data
const getCart = async (req, res) => {
  try {
    let userData = await userModel.findById(req.body.userId);
    if (!userData) {
      return res.status(401).json({ success: false, message: "User not found" });
    }
    let cartData = await userData.cartData;
    res.json({ success: true, cartData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Internal server error" });
  }
};

export { addToCart, removeFromCart, getCart };
