export const PROMO_CODE_OFFERS = {
    PLATEFUL10: { discountPercent: 10, minimumSubtotalPaise: 39900 },
    PLATEFUL25: { discountPercent: 25, minimumSubtotalPaise: 59900 },
}

const FREE_DELIVERY_THRESHOLD_PAISE = 39900
const PLATFORM_FEE_PAISE = 500

export const normalizePromoCode = (code) =>
    typeof code === 'string' ? code.trim().toUpperCase() : ''

export const calculateCartSubtotalPaise = (foodList, cartItems) =>
    foodList.reduce((subtotal, item) => {
        const quantity = cartItems[item._id] || 0
        if (quantity <= 0) return subtotal

        const unitPricePaise = Math.round(Number(item.price) * 100)
        const lineTotalPaise = unitPricePaise * quantity
        const updatedSubtotal = subtotal + lineTotalPaise
        return Number.isSafeInteger(unitPricePaise) &&
            unitPricePaise > 0 &&
            Number.isSafeInteger(quantity) &&
            Number.isSafeInteger(lineTotalPaise) &&
            Number.isSafeInteger(updatedSubtotal)
            ? updatedSubtotal
            : Number.NaN
    }, 0)

const calculateDiscountPaise = (subtotalPaise, discountPercent) => {
    const wholeRupees = Math.floor(subtotalPaise / 100)
    const remainingPaise = subtotalPaise % 100
    return wholeRupees * discountPercent +
        Math.round((remainingPaise * discountPercent) / 100)
}

export const calculatePromotionQuote = (subtotalPaise, promoCode, deliveryChargePaise) => {
    const normalizedPromoCode = normalizePromoCode(promoCode)
    const offer = normalizedPromoCode ? PROMO_CODE_OFFERS[normalizedPromoCode] : null
    let promoError = ''

    if (normalizedPromoCode && !offer) {
        promoError = 'This promo code is not valid.'
    } else if (offer && subtotalPaise < offer.minimumSubtotalPaise) {
        promoError = `${normalizedPromoCode} requires a food subtotal of ₹${offer.minimumSubtotalPaise / 100} or more.`
    }

    const isPromoValid = Boolean(offer && !promoError)
    const discountPaise = isPromoValid
        ? calculateDiscountPaise(subtotalPaise, offer.discountPercent)
        : 0
    const deliveryFeePaise = subtotalPaise > 0 && subtotalPaise < FREE_DELIVERY_THRESHOLD_PAISE
        ? deliveryChargePaise
        : 0
    const platformFeePaise = subtotalPaise > 0 ? PLATFORM_FEE_PAISE : 0

    return {
        promoCode: isPromoValid ? normalizedPromoCode : '',
        promoError,
        discountPercent: isPromoValid ? offer.discountPercent : 0,
        discountPaise,
        deliveryFeePaise,
        platformFeePaise,
        amountPaise: subtotalPaise - discountPaise + deliveryFeePaise + platformFeePaise,
    }
}

export const formatPaise = (amountPaise) =>
    (amountPaise / 100).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
    })
