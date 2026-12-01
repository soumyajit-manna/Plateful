import mongoose from "mongoose";
import validator from "validator";
import Stripe from "stripe";
import foodModel from "../models/foodModel.js";
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import { sendOrderEmail } from "../utils/emailService.js";
import {
  buildOrderItems,
  calculateOrderPricing,
  isExpectedAmountCurrent,
  PromoCodeError,
} from "../utils/orderPricing.js";
import { stripeSessionMatchesOrder } from "../utils/stripeCheckout.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const currency = "inr";
const deliveryCharge = 20;
const platformFee = 5;
const frontendUrl = (process.env.FRONTEND_URL || "https://plateful-food.vercel.app").replace(/\/+$/, "");

const getAddress = (address) => {
  const requiredFields = [
    "firstName",
    "email",
    "street",
    "city",
    "state",
    "zipcode",
    "country",
    "phone",
  ];

  if (!address || typeof address !== "object" || Array.isArray(address)) {
    throw new Error("Please provide your delivery details.");
  }

  const addressFields = [...requiredFields, "lastName"];
  const normalizedAddress = Object.fromEntries(
    addressFields.map((field) => [
      field,
      typeof address[field] === "string" ? address[field].trim() : "",
    ])
  );

  if (
    requiredFields.some(
      (field) =>
        typeof normalizedAddress[field] !== "string" ||
        normalizedAddress[field].length === 0 ||
        normalizedAddress[field].length > 200
    )
  ) {
    throw new Error("Please complete all required delivery details.");
  }

  if (!validator.isEmail(normalizedAddress.email)) {
    throw new Error("Please enter a valid email address.");
  }

  if (!/^[+()\d\s-]{7,20}$/.test(normalizedAddress.phone)) {
    throw new Error("Please enter a valid phone number.");
  }

  return normalizedAddress;
};

const clearPurchasedCart = async (order) => {
  const user = await userModel.findById(order.userId).select("cartData");
  if (!user) {
    throw new Error(`Could not find user ${order.userId} to update their cart.`);
  }

  const storedCartData =
    user.cartData && typeof user.cartData.toObject === "function"
      ? user.cartData.toObject()
      : user.cartData;
  const cartData =
    storedCartData && typeof storedCartData === "object"
      ? { ...storedCartData }
      : {};

  for (const item of order.items) {
    const itemId = String(item._id);
    const remaining = (Number(cartData[itemId]) || 0) - item.quantity;
    if (remaining > 0) {
      cartData[itemId] = remaining;
    } else {
      delete cartData[itemId];
    }
  }

  await userModel.findByIdAndUpdate(order.userId, { cartData });
};

const sendOrderConfirmation = async (order) => {
  const claim = await orderModel.updateOne(
    { _id: order._id, confirmationEmailSent: { $ne: true } },
    { $set: { confirmationEmailSent: true } }
  );
  if (claim.modifiedCount !== 1) return;

  try {
    const user = await userModel.findById(order.userId).select("email");
    if (!user?.email) {
      throw new Error(`Could not find an email address for user ${order.userId}.`);
    }

    const itemSummary = order.items
      .map((item) => `${item.name} x ${item.quantity}`)
      .join(", ");
    const promoNote = order.promoCode
      ? `Promo code ${order.promoCode} saved ₹${(order.discountPaise / 100).toFixed(2)}. `
      : "";
    const paymentNote =
      order.paymentMethod === "cod"
        ? "Payment is due in cash when your order is delivered."
        : "Your Stripe payment has been confirmed.";

    await sendOrderEmail(
      user.email,
      "Your Plateful order is confirmed",
      `Your order ${order._id} is confirmed. Items: ${itemSummary}. ${promoNote}${paymentNote} Thank you for choosing Plateful!`
    );
  } catch (error) {
    await orderModel.updateOne(
      { _id: order._id },
      { $set: { confirmationEmailSent: false } }
    );
    console.error("Could not send order confirmation email:", error);
  }
};

const markOrderPaid = async (order) => {
  const update = await orderModel.updateOne(
    {
      _id: order._id,
      payment: { $ne: true },
      paymentStatus: { $ne: "paid" },
    },
    {
      $set: {
        payment: true,
        paymentStatus: "paid",
        status: "Food Processing",
      },
    }
  );

  if (update.modifiedCount === 1) {
    try {
      await clearPurchasedCart(order);
    } catch (error) {
      console.error("Payment was confirmed, but the purchased cart items could not be cleared:", error);
    }
  }

  await sendOrderConfirmation(order);
};

const markOrderPaymentFailed = async (order) =>
  orderModel.updateOne(
    {
      _id: order._id,
      payment: { $ne: true },
      paymentStatus: "pending",
    },
    {
      $set: {
        paymentStatus: "failed",
        status: "Payment Failed",
      },
    }
  );

const getOwnedStripeOrder = async (orderId, userId) => {
  if (!mongoose.isValidObjectId(orderId)) return null;

  return orderModel.findOne({
    _id: orderId,
    userId,
    paymentMethod: "stripe",
  });
};

const getStripeSessionForOrder = async (order) => {
  if (!order?.stripeSessionId) return null;

  const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  return stripeSessionMatchesOrder(order, session) ? session : null;
};

const placeOrder = async (req, res) => {
  let order;
  let checkoutSession;
  try {
    const address = getAddress(req.body.address);
    const paymentMethod = req.body.paymentMethod;
    if (!["stripe", "cod"].includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: "Choose a valid payment method." });
    }

    const requestedItems = req.body.items;
    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      return res.status(400).json({ success: false, message: "Your cart is empty." });
    }

    const itemIds = requestedItems.map((item) => item?.id);
    if (
      itemIds.some((id) => !mongoose.isValidObjectId(id)) ||
      new Set(itemIds.map(String)).size !== itemIds.length
    ) {
      return res.status(400).json({ success: false, message: "Your cart contains an invalid item." });
    }

    const foods = await foodModel.find({ _id: { $in: itemIds } });
    const items = buildOrderItems(requestedItems, foods);
    const pricing = calculateOrderPricing(
      items,
      req.body.promoCode,
      deliveryCharge * 100,
      platformFee * 100
    );
    const {
      subtotalPaise,
      discountPaise,
      discountPercent,
      promoCode,
      deliveryFeePaise,
      platformFeePaise,
      amountPaise,
    } = pricing;
    if (!isExpectedAmountCurrent(req.body.expectedAmountPaise, amountPaise)) {
      return res.status(409).json({
        success: false,
        message: "Menu prices, promotion, or fees changed. Please review your cart and try again.",
      });
    }

    order = await orderModel.create({
      userId: req.body.userId,
      items,
      subtotalPaise,
      discountPaise,
      promoCode,
      deliveryFeePaise,
      platformFeePaise,
      amount: amountPaise / 100,
      amountPaise,
      address,
      payment: false,
      paymentMethod,
      paymentStatus: "pending",
      status: paymentMethod === "cod" ? "Food Processing" : "Awaiting Payment",
    });

    if (paymentMethod === "cod") {
      await clearPurchasedCart(order);
      await sendOrderConfirmation(order);
      return res.json({
        success: true,
        paymentMethod: "cod",
        orderId: order._id,
      });
    }

    const itemCount = items.reduce((count, item) => count + item.quantity, 0);
    const lineItems = discountPaise > 0
      ? [{
          price_data: {
            currency,
            product_data: {
              name: `Food order (${itemCount} items, ${discountPercent}% off with ${promoCode})`,
            },
            unit_amount: subtotalPaise - discountPaise,
          },
          quantity: 1,
        }]
      : items.map((item) => ({
          price_data: {
            currency,
            product_data: { name: item.name },
            unit_amount: Math.round(item.price * 100),
          },
          quantity: item.quantity,
        }));
    if (deliveryFeePaise > 0) {
      lineItems.push({
        price_data: {
          currency,
          product_data: { name: "Delivery Charges" },
          unit_amount: deliveryFeePaise,
        },
        quantity: 1,
      });
    }
    lineItems.push({
      price_data: {
        currency,
        product_data: { name: "Platform Fee" },
        unit_amount: platformFeePaise,
      },
      quantity: 1,
    });

    checkoutSession = await stripe.checkout.sessions.create({
      line_items: lineItems,
      mode: "payment",
      customer_email: address.email,
      client_reference_id: String(order._id),
      metadata: {
        application: "plateful-web",
        orderId: String(order._id),
        userId: String(req.body.userId),
      },
      success_url: `${frontendUrl}/verify?orderId=${order._id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/verify?cancelled=true&orderId=${order._id}`,
    });

    if (!checkoutSession.url) {
      throw new Error("Stripe did not return a checkout URL.");
    }

    order.stripeSessionId = checkoutSession.id;
    await order.save();

    return res.json({
      success: true,
      paymentMethod: "stripe",
      session_url: checkoutSession.url,
    });
  } catch (error) {
    if (checkoutSession?.status === "open") {
      try {
        await stripe.checkout.sessions.expire(checkoutSession.id);
      } catch (expirationError) {
        console.error("Could not expire checkout after order setup failed:", expirationError);
      }
    }
    if (order && order.paymentMethod === "stripe") {
      await markOrderPaymentFailed(order);
    }
    if (error instanceof Error && error.message.startsWith("Please ")) {
      return res.status(400).json({ success: false, message: error.message });
    }
    if (error instanceof PromoCodeError) {
      return res.status(400).json({ success: false, message: error.message });
    }
    if (
      error instanceof Error &&
      [
        "Your cart contains a missing or unavailable item.",
        "A menu item is sold out. Remove it from your cart to continue.",
      ].includes(error.message)
    ) {
      return res.status(409).json({ success: false, message: error.message });
    }
    if (
      error instanceof Error &&
      (error.message.startsWith("Your cart contains an invalid item") ||
        error.message === "Your cart is empty." ||
        error.message === "Order total is too large.")
    ) {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error("Could not place order:", error);
    return res.status(order ? 502 : 500).json({
      success: false,
      message: "We could not place your order. Please try again.",
    });
  }
};

const verifyOrder = async (req, res) => {
  try {
    const { orderId, sessionId } = req.body;
    const order = await getOwnedStripeOrder(orderId, req.body.userId);
    if (!order || !sessionId || order.stripeSessionId !== sessionId) {
      return res.status(404).json({ success: false, message: "Checkout session not found." });
    }

    const session = await getStripeSessionForOrder(order);
    if (!session) {
      return res.status(400).json({ success: false, message: "Checkout details did not match this order." });
    }

    if (session.payment_status === "paid") {
      await markOrderPaid(order);
      return res.json({ success: true, paid: true, message: "Payment confirmed." });
    }

    if (session.status === "expired") {
      await markOrderPaymentFailed(order);
      return res.status(409).json({ success: false, message: "This checkout session has expired." });
    }

    return res.status(202).json({
      success: false,
      pending: true,
      message: "Stripe is still confirming your payment.",
    });
  } catch (error) {
    console.error("Could not verify Stripe payment:", error);
    return res.status(502).json({
      success: false,
      message: "We could not check your payment right now.",
    });
  }
};

const cancelCheckout = async (req, res) => {
  try {
    const order = await getOwnedStripeOrder(req.body.orderId, req.body.userId);
    if (!order || !order.stripeSessionId) {
      return res.status(404).json({ success: false, message: "Checkout session not found." });
    }

    let session = await getStripeSessionForOrder(order);
    if (!session) {
      return res.status(400).json({ success: false, message: "Checkout details did not match this order." });
    }

    if (session.status === "open") {
      try {
        session = await stripe.checkout.sessions.expire(session.id);
      } catch (error) {
        console.warn("Could not expire checkout session; checking its latest status:", error);
        session = await getStripeSessionForOrder(order);
      }
    }

    if (!session || !stripeSessionMatchesOrder(order, session)) {
      return res.status(502).json({ success: false, message: "We could not check your checkout session." });
    }

    if (session.payment_status === "paid") {
      await markOrderPaid(order);
      return res.json({ success: true, paid: true });
    }

    if (session.status === "expired") {
      await markOrderPaymentFailed(order);
      return res.json({ success: true, cancelled: true });
    }

    return res.status(202).json({
      success: false,
      pending: true,
      message: "This payment is still processing. Check your orders for the latest status.",
    });
  } catch (error) {
    console.error("Could not cancel Stripe checkout:", error);
    return res.status(502).json({
      success: false,
      message: "We could not confirm the checkout cancellation.",
    });
  }
};

const stripeWebhook = async (req, res) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return res.status(503).send("Stripe webhook is not configured.");
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      webhookSecret
    );
  } catch (error) {
    console.error("Stripe webhook signature verification failed:", error.message);
    return res.status(400).send("Invalid Stripe webhook signature.");
  }

  try {
    const sessionEvents = [
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
      "checkout.session.async_payment_failed",
      "checkout.session.expired",
    ];
    if (!sessionEvents.includes(event.type)) {
      return res.json({ received: true });
    }

    const session = event.data.object;
    if (session.metadata?.application !== "plateful-web") {
      return res.json({ received: true });
    }

    const order = await orderModel.findOne({
      _id: session.metadata?.orderId,
      stripeSessionId: session.id,
      paymentMethod: "stripe",
    });
    if (!order || !stripeSessionMatchesOrder(order, session)) {
      console.error(`Stripe event ${event.id} did not match a Plateful order.`);
      return res.status(400).send("Stripe event did not match an order.");
    }

    if (
      (event.type === "checkout.session.completed" ||
        event.type === "checkout.session.async_payment_succeeded") &&
      session.payment_status === "paid"
    ) {
      await markOrderPaid(order);
    } else if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      await markOrderPaymentFailed(order);
    }

    return res.json({ received: true });
  } catch (error) {
    console.error("Could not process Stripe webhook:", error);
    return res.status(500).send("Could not process Stripe webhook.");
  }
};

// User Orders for Frontend
const userOrders = async (req, res) => {
  try {
    const orders = await orderModel.find({ userId: req.body.userId });
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error("Could not list user orders:", error);
    res.status(500).json({ success: false, message: "Could not load orders." });
  }
};

// Listing paid Stripe orders and COD orders for Admin panel
const listOrders = async (req, res) => {
  try {
    const orders = await orderModel
      .find({
        $or: [
          { paymentMethod: { $ne: "stripe" } },
          { payment: true },
          { paymentStatus: "paid" },
        ],
      })
      .sort({ date: -1 });
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error("Could not list admin orders:", error);
    res.status(500).json({ success: false, message: "Could not load orders." });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;
    if (!["Food Processing", "Out for delivery", "Delivered"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status." });
    }

    const order = await orderModel.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    if (
      order.paymentMethod === "stripe" &&
      order.paymentStatus !== "paid" &&
      order.payment !== true
    ) {
      return res.status(409).json({
        success: false,
        message: "An unpaid Stripe order cannot be sent to fulfillment.",
      });
    }

    order.status = status;
    await order.save();

    const user = await userModel.findById(order.userId);
    const foodDetails = order.items
      .map((item) => `${item.name} x ${item.quantity}`)
      .join(", ");
    const message = `Your order ${orderId} is now marked as "${status}". Items: ${foodDetails}. Thank you for choosing Plateful!`;

    if (user?.email) {
      sendOrderEmail(
        user.email,
        "Your Plateful order status has been updated",
        message
      ).catch((error) => {
        console.error("Could not send order status email:", error);
      });
    }

    return res.json({ success: true, message: "Status Updated" });
  } catch (error) {
    console.error("Could not update order status:", error);
    return res.status(500).json({ success: false, message: "Could not update order status." });
  }
};

export {
  cancelCheckout,
  listOrders,
  placeOrder,
  stripeWebhook,
  updateStatus,
  userOrders,
  verifyOrder,
};
