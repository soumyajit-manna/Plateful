import expreess from "express";
import authMiddleware from "../middleware/auth.js";
import adminAuthMiddleware from "../middleware/adminAuth.js";

import {
  listOrders,
  placeOrder,
  cancelCheckout,
  updateStatus,
  userOrders,
  verifyOrder,
} from "../controllers/orderController.js";

const orderRouter = expreess.Router();

orderRouter.post("/place", authMiddleware, placeOrder);
orderRouter.post("/verify", authMiddleware, verifyOrder);
orderRouter.post("/cancel-checkout", authMiddleware, cancelCheckout);
orderRouter.post("/userorders", authMiddleware, userOrders);
orderRouter.get("/list", adminAuthMiddleware, listOrders);
orderRouter.post("/status", adminAuthMiddleware, updateStatus);

export default orderRouter;
