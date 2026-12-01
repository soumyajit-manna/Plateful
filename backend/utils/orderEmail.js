const FRONTEND_URL = (
  process.env.FRONTEND_URL || "https://plateful-food.vercel.app"
).replace(/\/+$/, "");

const EMAIL_COPY = {
  order_confirmed: {
    subject: "Your Plateful order is confirmed",
    eventLabel: "Order confirmed",
    heading: "Your order is in good hands.",
    message: "We have received your order and the kitchen will take it from here.",
  },
  payment_pending: {
    subject: "Complete payment for your Plateful order",
    eventLabel: "Payment pending",
    heading: "Your order is saved.",
    message: "Complete secure payment to send your order to the kitchen.",
  },
  payment_paid: {
    subject: "Payment received for your Plateful order",
    eventLabel: "Payment confirmed",
    heading: "Payment received. The kitchen is on it.",
    message: "Your payment is confirmed and your order is being prepared.",
  },
  payment_failed: {
    subject: "Payment update for your Plateful order",
    eventLabel: "Payment not completed",
    heading: "We could not confirm your payment.",
    message:
      "Your order has not moved to preparation because payment was not confirmed. You can review your orders or place it again when you are ready.",
  },
};

const STATUS_COPY = {
  "Food Processing": {
    subject: "Your Plateful order is being prepared",
    eventLabel: "In the kitchen",
    heading: "Your order is being prepared.",
    message: "Our kitchen is preparing your order with care.",
  },
  "Out for delivery": {
    subject: "Your Plateful order is on its way",
    eventLabel: "Out for delivery",
    heading: "Your order is on its way.",
    message: "Your order has left the kitchen and is heading to you.",
  },
  Delivered: {
    subject: "Your Plateful order has arrived",
    eventLabel: "Delivered",
    heading: "Your order has arrived.",
    message: "We hope you enjoy every bite. Thank you for choosing Plateful.",
  },
};

const formatRupees = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(paise / 100);

const formatDateTime = (value) => {
  if (!value) return "Not recorded";

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
    timeZoneName: "short",
  }).format(date);
};

const getExploreMenuUrl = () =>
  new URL("/#explore-menu", new URL(FRONTEND_URL)).toString();

const getImageUrl = (image) => {
  if (typeof image !== "string" || !image.trim()) return "";

  const backendUrl = new URL(
    process.env.BACKEND_URL || "https://plateful-ymms.onrender.com"
  );
  if (backendUrl.protocol !== "https:") {
    console.warn("Order email omitted a food image because BACKEND_URL is not HTTPS.");
    return "";
  }

  const imageValue = image.trim();
  const imagePath = imageValue.replace(/^\/+/, "");
  let imageUrl;
  try {
    imageUrl = /^https?:\/\//i.test(imageValue)
      ? new URL(imageValue)
      : new URL(
          imagePath.startsWith("images/")
            ? `/${imagePath}`
            : `/images/${imagePath}`,
          backendUrl
        );
  } catch (error) {
    console.warn("Order email omitted an invalid food image URL:", error.message);
    return "";
  }

  if (imageUrl.protocol !== "https:") {
    console.warn("Order email omitted a non-HTTPS food image URL.");
    return "";
  }
  return imageUrl.toString();
};

const getLineItem = (item) => {
  const price = Number(item.price);
  const quantity = Number(item.quantity);
  const unitPricePaise = Math.round(price * 100);
  const lineTotalPaise = unitPricePaise * quantity;

  if (
    !Number.isFinite(price) ||
    price < 0 ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    !Number.isSafeInteger(lineTotalPaise)
  ) {
    throw new Error("Order contains an invalid item for its email.");
  }

  return {
    name: typeof item.name === "string" && item.name ? item.name : "Menu item",
    description: typeof item.description === "string" ? item.description : "",
    category: typeof item.category === "string" ? item.category : "",
    image_url: getImageUrl(item.image),
    quantity,
    unit_price: formatRupees(unitPricePaise),
    line_total: formatRupees(lineTotalPaise),
    line_total_paise: lineTotalPaise,
  };
};

const getAddressLines = (address = {}) => {
  const cityLine = [address.city, address.state, address.zipcode]
    .filter((part) => typeof part === "string" && part.trim())
    .join(", ");

  return [
    address.street,
    cityLine,
    address.country,
  ].filter((part) => typeof part === "string" && part.trim());
};

const getPaymentStatus = (order, eventType) => {
  if (eventType === "payment_pending") return "Awaiting payment";
  if (eventType === "payment_failed") return "Not completed";
  if (eventType === "payment_paid") return "Paid";
  if (order.paymentMethod === "cod") return "Cash on delivery";
  if (order.payment === true || order.paymentStatus === "paid") return "Paid";
  if (order.paymentStatus === "failed") return "Not completed";
  return "Awaiting payment";
};

const buildOrderEmailParams = (
  order,
  eventType,
  { checkoutUrl = "", eventDate = new Date() } = {}
) => {
  if (!order || !Array.isArray(order.items)) {
    throw new Error("Order email requires an order with item details.");
  }

  const copy =
    eventType === "status_updated"
      ? STATUS_COPY[order.status]
      : EMAIL_COPY[eventType];
  if (!copy) {
    throw new Error(`Unsupported order email event: ${eventType}`);
  }

  const items = order.items.map(getLineItem);
  const calculatedSubtotalPaise = items.reduce(
    (total, item) => total + item.line_total_paise,
    0
  );
  const storedSubtotalPaise =
    Number.isSafeInteger(order.subtotalPaise) && order.subtotalPaise >= 0
      ? order.subtotalPaise
      : null;
  const storedDiscountPaise =
    Number.isSafeInteger(order.discountPaise) && order.discountPaise >= 0
      ? order.discountPaise
      : 0;
  const amountPaise = Number.isSafeInteger(order.amountPaise)
    ? order.amountPaise
    : Math.round(Number(order.amount) * 100);

  if (
    !Number.isSafeInteger(amountPaise) ||
    amountPaise < 0 ||
    calculatedSubtotalPaise > Number.MAX_SAFE_INTEGER
  ) {
    throw new Error("Order contains an invalid total for its email.");
  }

  const address = order.address || {};
  const isCod = order.paymentMethod === "cod";
  const isPaymentPending = eventType === "payment_pending";
  const isPaymentFailed = eventType === "payment_failed";
  const isPaymentPaid = eventType === "payment_paid";
  const orderStatus = isPaymentPending
    ? "Awaiting Payment"
    : isPaymentFailed
      ? "Payment Failed"
      : isPaymentPaid
        ? "Food Processing"
        : order.status || "Order received";
  const safeCheckoutUrl = checkoutUrl ? new URL(checkoutUrl) : null;
  if (safeCheckoutUrl && safeCheckoutUrl.protocol !== "https:") {
    throw new Error("Payment checkout URLs must use HTTPS.");
  }
  const frontendUrl = new URL(FRONTEND_URL);
  const deliveryFeePaise =
    Number.isSafeInteger(order.deliveryFeePaise) && order.deliveryFeePaise >= 0
      ? order.deliveryFeePaise
      : null;
  const platformFeePaise =
    Number.isSafeInteger(order.platformFeePaise) && order.platformFeePaise >= 0
      ? order.platformFeePaise
      : null;

  return {
    subject: copy.subject,
    event_label: copy.eventLabel,
    heading: copy.heading,
    message: copy.message,
    recipient_name:
      [address.firstName, address.lastName]
        .filter((part) => typeof part === "string" && part.trim())
        .join(" ") || "there",
    order_id: String(order._id || ""),
    order_date: formatDateTime(order.date),
    event_time: formatDateTime(eventDate),
    order_status: orderStatus,
    payment_method: isCod ? "Cash on delivery" : "Online payment",
    payment_status: getPaymentStatus(order, eventType),
    delivery_address_lines: getAddressLines(address),
    delivery_phone:
      typeof address.phone === "string" && address.phone.trim()
        ? address.phone
        : "Not provided",
    items: items.map(({ line_total_paise, ...item }) => item),
    subtotal: formatRupees(storedSubtotalPaise ?? calculatedSubtotalPaise),
    show_discount: storedDiscountPaise > 0,
    discount_label: order.promoCode
      ? `Promo ${order.promoCode}`
      : "Discount",
    discount: formatRupees(storedDiscountPaise),
    show_delivery_fee: deliveryFeePaise !== null,
    delivery_fee:
      deliveryFeePaise === null
        ? ""
        : deliveryFeePaise === 0
          ? "Free"
          : formatRupees(deliveryFeePaise),
    show_platform_fee: platformFeePaise !== null,
    platform_fee:
      platformFeePaise === null ? "" : formatRupees(platformFeePaise),
    total: formatRupees(amountPaise),
    show_checkout_cta: isPaymentPending && Boolean(safeCheckoutUrl),
    checkout_url: safeCheckoutUrl?.toString() || "",
    order_url: new URL("/myorders", frontendUrl).toString(),
    explore_menu_url: getExploreMenuUrl(),
  };
};

export { buildOrderEmailParams, getExploreMenuUrl };
