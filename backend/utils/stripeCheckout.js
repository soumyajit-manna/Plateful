export const stripeSessionMatchesOrder = (order, session) => {
  const expectedAmountPaise =
    Number(order.amountPaise) || Math.round(Number(order.amount) * 100);

  return Boolean(
    session &&
      session.id === order.stripeSessionId &&
      session.mode === "payment" &&
      session.currency?.toLowerCase() === "inr" &&
      session.amount_total === expectedAmountPaise &&
      session.metadata?.application === "plateful-web" &&
      session.metadata?.orderId === String(order._id) &&
      session.metadata?.userId === String(order.userId)
  );
};
