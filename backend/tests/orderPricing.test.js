import assert from "node:assert/strict";
import test from "node:test";
import {
  buildOrderItems,
  calculateOrderAmountPaise,
  calculateOrderPricing,
  isExpectedAmountCurrent,
  PromoCodeError,
} from "../utils/orderPricing.js";
import { stripeSessionMatchesOrder } from "../utils/stripeCheckout.js";

const foods = [
  {
    _id: "food-1",
    name: "Veg Bowl",
    description: "A fresh bowl",
    price: 125.5,
    image: "veg-bowl.jpg",
    category: "Pure Veg",
  },
];

test("builds order lines from database prices and combines duplicate cart IDs", () => {
  const items = buildOrderItems(
    [
      { id: "food-1", quantity: 1 },
      { id: "food-1", quantity: 2 },
    ],
    foods
  );

  assert.equal(items.length, 1);
  assert.equal(items[0].price, 125.5);
  assert.equal(items[0].quantity, 3);
  assert.equal(calculateOrderAmountPaise(items, 2000), 39650);
  assert.equal(isExpectedAmountCurrent(39650, 39650), true);
  assert.equal(isExpectedAmountCurrent(39649, 39650), false);
  assert.equal(isExpectedAmountCurrent("39650", 39650), false);
});

test("rejects invalid quantities and unavailable menu items", () => {
  assert.throws(
    () => buildOrderItems([{ id: "food-1", quantity: 0 }], foods),
    /invalid item/
  );
  assert.throws(
    () => buildOrderItems([{ id: "deleted-food", quantity: 1 }], foods),
    /missing or unavailable/
  );
  assert.throws(
    () =>
      buildOrderItems([{ id: "food-1", quantity: 1 }], [
        { ...foods[0], isAvailable: false },
      ]),
    /sold out/
  );
});

test("waives delivery from ₹399 without a code and applies the 10% offer", () => {
  const items = [{ price: 399, quantity: 1 }];

  assert.deepEqual(calculateOrderPricing(items, "", 2000, 500), {
    subtotalPaise: 39900,
    discountPaise: 0,
    discountPercent: 0,
    promoCode: "",
    deliveryFeePaise: 0,
    platformFeePaise: 500,
    amountPaise: 40400,
  });
  assert.deepEqual(calculateOrderPricing(items, " plateful10 ", 2000, 500), {
    subtotalPaise: 39900,
    discountPaise: 3990,
    discountPercent: 10,
    promoCode: "PLATEFUL10",
    deliveryFeePaise: 0,
    platformFeePaise: 500,
    amountPaise: 36410,
  });
});

test("applies the 25% offer only from ₹599 and charges delivery below ₹399", () => {
  assert.equal(
    calculateOrderPricing([{ price: 398.99, quantity: 1 }], "", 2000, 500).amountPaise,
    42399
  );
  assert.deepEqual(calculateOrderPricing([{ price: 599, quantity: 1 }], "PLATEFUL25", 2000, 500), {
    subtotalPaise: 59900,
    discountPaise: 14975,
    discountPercent: 25,
    promoCode: "PLATEFUL25",
    deliveryFeePaise: 0,
    platformFeePaise: 500,
    amountPaise: 45425,
  });
  assert.throws(
    () => calculateOrderPricing([{ price: 598.99, quantity: 1 }], "PLATEFUL25", 2000, 500),
    PromoCodeError
  );
  assert.throws(
    () => calculateOrderPricing([{ price: 599, quantity: 1 }], "UNKNOWN", 2000, 500),
    PromoCodeError
  );
});

test("accepts only Stripe sessions matching the order's owner and exact total", () => {
  const order = {
    _id: "order-1",
    userId: "user-1",
    stripeSessionId: "cs_test_1",
    amount: 145.5,
    amountPaise: 14550,
  };
  const session = {
    id: "cs_test_1",
    mode: "payment",
    currency: "inr",
    amount_total: 14550,
    metadata: {
      application: "plateful-web",
      orderId: "order-1",
      userId: "user-1",
    },
  };

  assert.equal(stripeSessionMatchesOrder(order, session), true);
  assert.equal(
    stripeSessionMatchesOrder(order, { ...session, amount_total: 14549 }),
    false
  );
  assert.equal(
    stripeSessionMatchesOrder(order, {
      ...session,
      metadata: { ...session.metadata, userId: "other-user" },
    }),
    false
  );
  assert.equal(
    stripeSessionMatchesOrder(order, {
      ...session,
      metadata: { ...session.metadata, application: "another-project" },
    }),
    false
  );
});
