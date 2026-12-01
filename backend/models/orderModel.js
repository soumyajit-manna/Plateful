import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  items: { type: Array, required: true },
  amount: { type: Number, required: true },
  amountPaise: { type: Number },
  subtotalPaise: { type: Number },
  discountPaise: { type: Number, default: 0 },
  promoCode: { type: String, default: "" },
  deliveryFeePaise: { type: Number },
  platformFeePaise: { type: Number },
  address: { type: Object, required: true },
  status: { type: String, default: "Food Processing" },
  date: { type: Date, default: Date.now },
  payment: { type: Boolean, default: false },
  paymentMethod: { type: String, enum: ["stripe", "cod"] },
  paymentStatus: { type: String, enum: ["pending", "paid", "failed"] },
  stripeSessionId: { type: String },
  confirmationEmailSent: { type: Boolean, default: false },
});

const orderModel =
  mongoose.models.order || mongoose.model("order", orderSchema);

export default orderModel;
