import express from "express";
import {
  addFood,
  listFood,
  removeFood,
  setFoodAvailability,
  updateFood,
} from "../controllers/foodController.js";
import adminAuthMiddleware from "../middleware/adminAuth.js";
import multer from "multer";
const foodRouter = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

foodRouter.get("/list", listFood);
foodRouter.post("/add", adminAuthMiddleware, upload.single("image"), addFood);
foodRouter.post("/remove", adminAuthMiddleware, removeFood);
foodRouter.patch("/availability", adminAuthMiddleware, setFoodAvailability);
foodRouter.patch("/update", adminAuthMiddleware, upload.single("image"), updateFood);

export default foodRouter;
