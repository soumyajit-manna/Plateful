const FREE_DELIVERY_THRESHOLD_PAISE = 39900;
const PROMO_OFFERS = {
  PLATEFUL10: { discountPercent: 10, minimumSubtotalPaise: 39900 },
  PLATEFUL25: { discountPercent: 25, minimumSubtotalPaise: 59900 },
};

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

export const calculateItemsSubtotalPaise = (items) => {
  const subtotalPaise = items.reduce((total, item) => {
    const lineTotal = Math.round(item.price * 100) * item.quantity;
    if (!Number.isSafeInteger(lineTotal)) {
      throw new Error("Order total is too large.");
    }

    return total + lineTotal;
  }, 0);

  if (!Number.isSafeInteger(subtotalPaise)) {
    throw new Error("Order total is too large.");
  }

  return subtotalPaise;
};

export const calculateOrderAmountPaise = (items, deliveryChargePaise) => {
  if (!Number.isSafeInteger(deliveryChargePaise) || deliveryChargePaise < 0) {
    throw new Error("Delivery charge is invalid.");
  }

  const amountPaise = calculateItemsSubtotalPaise(items) + deliveryChargePaise;
  if (!Number.isSafeInteger(amountPaise)) {
    throw new Error("Order total is too large.");
  }

  return amountPaise;
};

export class PromoCodeError extends Error {}

export const calculateOrderPricing = (
  items,
  promoCode,
  deliveryChargePaise,
  platformFeePaise
) => {
  if (!Number.isSafeInteger(deliveryChargePaise) || deliveryChargePaise < 0) {
    throw new Error("Delivery charge is invalid.");
  }
  if (!Number.isSafeInteger(platformFeePaise) || platformFeePaise < 0) {
    throw new Error("Platform fee is invalid.");
  }
  if (promoCode !== undefined && promoCode !== null && typeof promoCode !== "string") {
    throw new PromoCodeError("Enter a valid promo code.");
  }

  const subtotalPaise = calculateItemsSubtotalPaise(items);
  const normalizedPromoCode = promoCode?.trim().toUpperCase() || "";
  const offer = normalizedPromoCode ? PROMO_OFFERS[normalizedPromoCode] : null;
  if (normalizedPromoCode && !offer) {
    throw new PromoCodeError("This promo code is not valid.");
  }
  if (offer && subtotalPaise < offer.minimumSubtotalPaise) {
    const minimumSubtotal = offer.minimumSubtotalPaise / 100;
    throw new PromoCodeError(
      `${normalizedPromoCode} requires a food subtotal of ₹${minimumSubtotal} or more.`
    );
  }

  let discountPaise = 0;
  if (offer) {
    const wholeRupees = Math.floor(subtotalPaise / 100);
    const remainingPaise = subtotalPaise % 100;
    discountPaise =
      wholeRupees * offer.discountPercent +
      Math.round((remainingPaise * offer.discountPercent) / 100);
  }

  const deliveryFeePaise =
    subtotalPaise > 0 && subtotalPaise < FREE_DELIVERY_THRESHOLD_PAISE
      ? deliveryChargePaise
      : 0;
  const appliedPlatformFeePaise = subtotalPaise > 0 ? platformFeePaise : 0;
  const amountPaise =
    subtotalPaise - discountPaise + deliveryFeePaise + appliedPlatformFeePaise;
  if (!Number.isSafeInteger(amountPaise)) {
    throw new Error("Order total is too large.");
  }

  return {
    subtotalPaise,
    discountPaise,
    discountPercent: offer?.discountPercent || 0,
    promoCode: offer ? normalizedPromoCode : "",
    deliveryFeePaise,
    platformFeePaise: appliedPlatformFeePaise,
    amountPaise,
  };
};

export const isExpectedAmountCurrent = (expectedAmountPaise, actualAmountPaise) =>
  Number.isSafeInteger(expectedAmountPaise) &&
  expectedAmountPaise === actualAmountPaise;
