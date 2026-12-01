import assert from "node:assert/strict";
import test from "node:test";
import { buildOrderEmailParams } from "../utils/orderEmail.js";

const order = {
  _id: "order-123",
  date: "2026-12-01T04:30:00.000Z",
  userId: "user-123",
  items: [
    {
      name: "Chicken Oriental Pizza",
      description: "A savory favorite",
      category: "Pizza",
      image: "https://res.cloudinary.com/plateful/pizza.jpg",
      quantity: 2,
      price: 250,
    },
    {
      name: "Chocolate Cake",
      description: "Rich chocolate",
      category: "Cake",
      image: "/images/cake.jpg",
      quantity: 1,
      price: 120,
    },
  ],
  amount: 563,
  amountPaise: 56300,
  subtotalPaise: 62000,
  discountPaise: 6200,
  promoCode: "PLATEFUL10",
  deliveryFeePaise: 0,
  platformFeePaise: 500,
  address: {
    firstName: "Sam",
    lastName: "Customer",
    street: "12 Garden Road",
    city: "Kolkata",
    state: "West Bengal",
    zipcode: "700001",
    country: "India",
    phone: "+919999999999",
  },
  payment: true,
  paymentMethod: "stripe",
  paymentStatus: "paid",
  status: "Food Processing",
};

test("builds organized order details with item images and IST timestamps", () => {
  const params = buildOrderEmailParams(order, "payment_paid", {
    eventDate: "2026-12-01T04:45:00.000Z",
  });

  assert.equal(params.subject, "Payment received for your Plateful order");
  assert.equal(params.event_label, "Payment confirmed");
  assert.match(params.order_date, /1 Dec 2026, 10:00/);
  assert.match(params.event_time, /1 Dec 2026, 10:15/);
  assert.equal(params.order_status, "Food Processing");
  assert.equal(params.payment_status, "Paid");
  assert.equal(params.items.length, 2);
  assert.equal(params.items[0].image_url, "https://res.cloudinary.com/plateful/pizza.jpg");
  assert.equal(
    params.items[1].image_url,
    "https://plateful-ymms.onrender.com/images/cake.jpg"
  );
  assert.equal(params.items[0].line_total, "₹500.00");
  assert.equal(params.subtotal, "₹620.00");
  assert.equal(params.discount, "₹62.00");
  assert.equal(params.delivery_fee, "Free");
  assert.equal(params.total, "₹563.00");
  assert.equal(params.recipient_name, "Sam Customer");
  assert.equal(
    params.explore_menu_url,
    "https://plateful-food.vercel.app/#explore-menu"
  );
  assert.deepEqual(params.delivery_address_lines, [
    "12 Garden Road",
    "Kolkata, West Bengal, 700001",
    "India",
  ]);
});

test("adds a secure checkout action for pending Stripe payment emails", () => {
  const params = buildOrderEmailParams(
    { ...order, payment: false, paymentStatus: "pending" },
    "payment_pending",
    { checkoutUrl: "https://checkout.stripe.com/session/secure" }
  );

  assert.equal(params.show_checkout_cta, true);
  assert.equal(params.checkout_url, "https://checkout.stripe.com/session/secure");
  assert.equal(params.payment_status, "Awaiting payment");
  assert.equal(params.order_status, "Awaiting Payment");
});

test("labels failed payment emails without showing a checkout action", () => {
  const params = buildOrderEmailParams(
    { ...order, payment: false, paymentStatus: "failed" },
    "payment_failed"
  );

  assert.equal(params.event_label, "Payment not completed");
  assert.equal(params.payment_status, "Not completed");
  assert.equal(params.order_status, "Payment Failed");
  assert.equal(params.show_checkout_cta, false);
});

test("builds a COD confirmation with the delivery-collection payment label", () => {
  const params = buildOrderEmailParams(
    { ...order, payment: false, paymentMethod: "cod", paymentStatus: "pending" },
    "order_confirmed"
  );

  assert.equal(params.event_label, "Order confirmed");
  assert.equal(params.payment_method, "Cash on delivery");
  assert.equal(params.payment_status, "Cash on delivery");
  assert.equal(params.show_checkout_cta, false);
});

test("rejects non-HTTPS checkout URLs", () => {
  assert.throws(
    () =>
      buildOrderEmailParams(order, "payment_pending", {
        checkoutUrl: "javascript:alert(1)",
      }),
    /checkout URLs must use HTTPS/
  );
});

test("omits non-HTTPS product images while keeping the rest of the email data", () => {
  const params = buildOrderEmailParams(
    {
      ...order,
      items: [{ ...order.items[0], image: "http://example.test/food.jpg" }],
    },
    "order_confirmed"
  );

  assert.equal(params.items[0].image_url, "");
  assert.equal(params.items.length, 1);
});

test("formats each fulfillment status and rejects unsupported email events", () => {
  const params = buildOrderEmailParams(
    { ...order, status: "Out for delivery" },
    "status_updated"
  );

  assert.equal(params.event_label, "Out for delivery");
  assert.equal(params.heading, "Your order is on its way.");
  assert.equal(params.order_status, "Out for delivery");
  const delivered = buildOrderEmailParams(
    { ...order, status: "Delivered" },
    "status_updated"
  );
  assert.equal(delivered.event_label, "Delivered");
  assert.equal(delivered.order_status, "Delivered");
  assert.throws(
    () => buildOrderEmailParams(order, "unknown_event"),
    /Unsupported order email event/
  );
});
