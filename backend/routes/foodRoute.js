import express from "express";
import {
  addFood,
  listFood,
  removeFood,
} from "../controllers/foodController.js";
import adminAuthMiddleware from "../middleware/adminAuth.js";
import multer from "multer";
const foodRouter = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

foodRouter.get("/list", listFood);
foodRouter.post("/add", adminAuthMiddleware, upload.single("image"), addFood);
foodRouter.post("/remove", adminAuthMiddleware, removeFood);

export default foodRouter;
