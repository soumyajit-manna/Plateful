import assert from "node:assert/strict";
import { test } from "node:test";
import orderModel from "../models/orderModel.js";

test("each new order receives its creation timestamp", async () => {
  await new Promise((resolve) => setTimeout(resolve, 25));
  const createdAfter = Date.now();
  const order = new orderModel({
    userId: "test-user",
    items: [],
    amount: 0,
    address: {},
  });

  assert.ok(order.date instanceof Date);
  assert.ok(order.date.getTime() >= createdAfter);
  assert.ok(order.date.getTime() <= Date.now());
});
