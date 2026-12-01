export const buildOrderItems = (requestedItems, foods) => {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    throw new Error("Your cart is empty.");
  }

  const requestedById = new Map();
  for (const item of requestedItems) {
    if (
      !item ||
      typeof item.id !== "string" ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1
    ) {
      throw new Error("Your cart contains an invalid item.");
    }

    const quantity = (requestedById.get(item.id) || 0) + item.quantity;
    if (!Number.isSafeInteger(quantity)) {
      throw new Error("Your cart contains an invalid item quantity.");
    }
    requestedById.set(item.id, quantity);
  }

  const foodById = new Map(foods.map((food) => [String(food._id), food]));
  if ([...requestedById.keys()].some((id) => !foodById.has(id))) {
    throw new Error("Your cart contains a missing or unavailable item.");
  }

  if ([...requestedById.keys()].some((id) => foodById.get(id).isAvailable === false)) {
    throw new Error("A menu item is sold out. Remove it from your cart to continue.");
  }

  return [...requestedById.entries()].map(([id, quantity]) => {
    const food = foodById.get(id);
    const pricePaise = Math.round(Number(food.price) * 100);
    if (!Number.isSafeInteger(pricePaise) || pricePaise <= 0) {
      throw new Error("A menu item has an invalid price.");
    }

    return {
      _id: id,
      name: food.name,
      description: food.description,
      price: pricePaise / 100,
      image: food.image,
      category: food.category,
      quantity,
    };
  });
};

export const calculateOrderAmountPaise = (items, deliveryChargePaise) => {
  if (!Number.isSafeInteger(deliveryChargePaise) || deliveryChargePaise < 0) {
    throw new Error("Delivery charge is invalid.");
  }

  const itemTotal = items.reduce((total, item) => {
    const lineTotal = Math.round(item.price * 100) * item.quantity;
    if (!Number.isSafeInteger(lineTotal)) {
      throw new Error("Order total is too large.");
    }
    return total + lineTotal;
  }, 0);

  const amountPaise = itemTotal + deliveryChargePaise;
  if (!Number.isSafeInteger(amountPaise)) {
    throw new Error("Order total is too large.");
  }

  return amountPaise;
};

export const isExpectedAmountCurrent = (expectedAmountPaise, actualAmountPaise) =>
  Number.isSafeInteger(expectedAmountPaise) &&
  expectedAmountPaise === actualAmountPaise;
