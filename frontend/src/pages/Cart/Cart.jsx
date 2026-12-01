import './Cart.css'
import { useContext, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { StoreContext } from '../../context/StoreContext'
import { foodImageUrl } from '../../utils/foodImageUrl'
import {
    calculateCartSubtotalPaise,
    calculatePromotionQuote,
    formatPaise,
    normalizePromoCode,
} from '../../utils/promoPricing'

const Cart = () => {
    const {
        cartItems,
        appliedPromoCode,
        setAppliedPromoCode,
        food_list,
        addToCart,
        removeFromCart,
        currency,
        deliveryCharge,
        url,
    } = useContext(StoreContext)
    const navigate = useNavigate()
    const [promoInput, setPromoInput] = useState(appliedPromoCode)
    const [showPromoOffers, setShowPromoOffers] = useState(false)
    const cartProducts = food_list.filter((item) => cartItems[item._id] > 0)
    const unavailableProducts = cartProducts.filter((item) => item.isAvailable === false)
    const hasUnavailableItems = unavailableProducts.length > 0
    const itemCount = cartProducts.reduce((count, item) => count + cartItems[item._id], 0)
    const subtotalPaise = calculateCartSubtotalPaise(food_list, cartItems)
    const quote = calculatePromotionQuote(
        subtotalPaise,
        appliedPromoCode,
        deliveryCharge * 100
    )
    const promoCode = normalizePromoCode(promoInput)

    const applyPromoCode = (event) => {
        event.preventDefault()
        if (!promoCode) {
            toast.error('Enter a promo code to apply.')
            return
        }

        const promoQuote = calculatePromotionQuote(
            subtotalPaise,
            promoCode,
            deliveryCharge * 100
        )
        if (promoQuote.promoError) {
            toast.error(promoQuote.promoError)
            return
        }

        setAppliedPromoCode(promoCode)
        setPromoInput(promoCode)
        toast.success(`${promoCode} applied. You save ${currency}${formatPaise(promoQuote.discountPaise)}.`)
    }

    const togglePromoOffer = (code) => {
        if (appliedPromoCode === code) {
            setAppliedPromoCode('')
            setPromoInput('')
            return
        }

        const promoQuote = calculatePromotionQuote(
            subtotalPaise,
            code,
            deliveryCharge * 100
        )
        if (promoQuote.promoError) {
            toast.error(promoQuote.promoError)
            return
        }

        setAppliedPromoCode(code)
        setPromoInput(code)
        toast.success(`${code} applied. You save ${currency}${formatPaise(promoQuote.discountPaise)}.`)
    }

    const removePromoCode = () => {
        setAppliedPromoCode('')
        setPromoInput('')
    }

    return (
        <main className='cart-page'>
            <header className='cart-page-heading'>
                <p className='cart-page-eyebrow'>
                    <span className='cart-page-eyebrow-mark' aria-hidden='true' />
                    YOUR PLATEFUL BASKET
                </p>
                <h1>
                    Good choices, <span>coming right up.</span>
                </h1>
                <p className='cart-page-intro'>
                    Everything you picked, gathered in one lovely place.
                </p>
            </header>

            {cartProducts.length > 0 ? (
                <div className='cart-layout'>
                    <section className='cart-items-panel' aria-labelledby='cart-items-title'>
                        <div className='cart-items-heading'>
                            <div>
                                <p className='cart-panel-eyebrow'>YOUR SELECTION</p>
                                <h2 id='cart-items-title'>In your basket</h2>
                            </div>
                            <span className='cart-item-count' aria-live='polite'>
                                {itemCount} {itemCount === 1 ? 'item' : 'items'}
                            </span>
                        </div>

                        <div className='cart-items-list'>
                            {cartProducts.map((item) => (
                                <article className='cart-item' key={item._id}>
                                    <img
                                        className='cart-item-image'
                                        src={foodImageUrl(item.image, url)}
                                        alt=''
                                    />
                                    <div className='cart-item-info'>
                                        <span className='cart-item-category'>{item.category}</span>
                                        <h3>{item.name}</h3>
                                        {item.isAvailable === false && (
                                            <p className='cart-item-sold-out' role='status'>
                                                Sold out — remove to continue
                                            </p>
                                        )}
                                        <p className='cart-item-unit-price'>
                                            {currency}{item.price} <span>each</span>
                                        </p>
                                    </div>
                                    <div className='cart-item-actions'>
                                        <div className='cart-quantity' role='group' aria-label={`Quantity for ${item.name}`}>
                                            <button
                                                type='button'
                                                aria-label={`Remove one ${item.name}`}
                                                onClick={() => removeFromCart(item._id)}
                                            >
                                                <svg viewBox='0 0 20 20' aria-hidden='true'>
                                                    <path d='M4 10h12' />
                                                </svg>
                                            </button>
                                            <span aria-live='polite'>{cartItems[item._id]}</span>
                                            <button
                                                type='button'
                                                aria-label={`Add one ${item.name}`}
                                                disabled={item.isAvailable === false}
                                                onClick={() => addToCart(item._id)}
                                            >
                                                <svg viewBox='0 0 20 20' aria-hidden='true'>
                                                    <path d='M10 4v12M4 10h12' />
                                                </svg>
                                            </button>
                                        </div>
                                        <p className='cart-item-total'>
                                            <span>Item total</span>
                                            <strong>{currency}{item.price * cartItems[item._id]}</strong>
                                        </p>
                                    </div>
                                </article>
                            ))}
                        </div>

                        <Link className='cart-continue-link' to='/#explore-menu'>
                            <span aria-hidden='true'>←</span>
                            Keep exploring
                        </Link>
                    </section>

                    <aside className='cart-summary' aria-labelledby='cart-summary-title'>
                        <p className='cart-panel-eyebrow'>A LITTLE SOMETHING DELICIOUS</p>
                        <h2 id='cart-summary-title'>Order summary</h2>
                        <p className='cart-summary-intro'>
                            {itemCount} {itemCount === 1 ? 'item' : 'items'} selected for your next good meal.
                        </p>

                        <div className='cart-summary-lines'>
                            <div className='cart-summary-line'>
                                <span>Subtotal</span>
                                <strong>{currency}{formatPaise(subtotalPaise)}</strong>
                            </div>
                            <div className='cart-summary-line'>
                                <span>Delivery</span>
                                <strong className={quote.deliveryFeePaise === 0 ? 'is-free' : ''}>
                                    {quote.deliveryFeePaise === 0
                                        ? (
                                            <>
                                                FREE <del>{currency}{formatPaise(deliveryCharge * 100)}</del>
                                            </>
                                        )
                                        : `${currency}${formatPaise(quote.deliveryFeePaise)}`}
                                </strong>
                            </div>
                            <div className='cart-summary-line'>
                                <span>Platform fee</span>
                                <strong>{currency}{formatPaise(quote.platformFeePaise)}</strong>
                            </div>
                            {quote.discountPaise > 0 && (
                                <div className='cart-summary-line cart-summary-discount'>
                                    <span>Promo ({quote.promoCode})</span>
                                    <strong>−{currency}{formatPaise(quote.discountPaise)}</strong>
                                </div>
                            )}
                        </div>

                        <div className='cart-summary-total'>
                            <span>Total</span>
                            <strong>{currency}{formatPaise(quote.amountPaise)}</strong>
                        </div>

                        {hasUnavailableItems && (
                            <p className='cart-unavailable-warning' role='alert'>
                                Remove sold-out items before checkout.
                            </p>
                        )}

                        <div className='cart-promocode'>
                            <label htmlFor='cart-promo-code'>Have a promo code?</label>
                            <form className='cart-promocode-input' onSubmit={applyPromoCode}>
                                <input
                                    id='cart-promo-code'
                                    type='text'
                                    placeholder='Enter code'
                                    value={promoInput}
                                    onChange={(event) => {
                                        const nextInput = event.target.value
                                        setPromoInput(nextInput)
                                        if (normalizePromoCode(nextInput) !== appliedPromoCode) {
                                            setAppliedPromoCode('')
                                        }
                                    }}
                                    autoCapitalize='characters'
                                    autoComplete='off'
                                    aria-describedby='cart-promo-status'
                                />
                                <button type='submit'>Apply</button>
                            </form>
                            <div id='cart-promo-status' className='cart-promo-status' aria-live='polite'>
                                {appliedPromoCode && quote.promoError ? (
                                    <>
                                        <span className='has-error'>{quote.promoError}</span>
                                        <button className='cart-promo-remove' type='button' onClick={removePromoCode}>
                                            Remove code
                                        </button>
                                    </>
                                ) : appliedPromoCode ? (
                                    <>
                                        <span>{quote.promoCode} applied — save {currency}{formatPaise(quote.discountPaise)}.</span>
                                        <button className='cart-promo-remove' type='button' onClick={removePromoCode}>
                                            Remove
                                        </button>
                                    </>
                                ) : (
                                    <span>Orders with a food subtotal of {currency}399 or more get free delivery.</span>
                                )}
                            </div>
                            <button
                                className='cart-promo-offers-toggle'
                                type='button'
                                aria-expanded={showPromoOffers}
                                aria-controls='cart-promo-offers'
                                onClick={() => setShowPromoOffers((isShown) => !isShown)}
                            >
                                {showPromoOffers ? 'Hide promo codes' : 'View all promo codes'}
                                <span aria-hidden='true'>{showPromoOffers ? '−' : '+'}</span>
                            </button>
                            {showPromoOffers && (
                                <div id='cart-promo-offers' className='cart-promo-offers'>
                                    <article className='cart-promo-offer'>
                                        <div>
                                            <strong>PLATEFUL10</strong>
                                            <p>10% off food subtotal on orders of {currency}399+.</p>
                                        </div>
                                        <button
                                            type='button'
                                            aria-pressed={appliedPromoCode === 'PLATEFUL10'}
                                            onClick={() => togglePromoOffer('PLATEFUL10')}
                                        >
                                            {appliedPromoCode === 'PLATEFUL10' ? 'Remove' : 'Apply'}
                                        </button>
                                    </article>
                                    <article className='cart-promo-offer'>
                                        <div>
                                            <strong>PLATEFUL25</strong>
                                            <p>25% off food subtotal on orders of {currency}599+.</p>
                                        </div>
                                        <button
                                            type='button'
                                            aria-pressed={appliedPromoCode === 'PLATEFUL25'}
                                            onClick={() => togglePromoOffer('PLATEFUL25')}
                                        >
                                            {appliedPromoCode === 'PLATEFUL25' ? 'Remove' : 'Apply'}
                                        </button>
                                    </article>
                                    <p className='cart-promo-offers-note'>Both offers include free delivery when eligible.</p>
                                </div>
                            )}
                        </div>

                        <button
                            className='cart-checkout-button'
                            type='button'
                            disabled={hasUnavailableItems}
                            onClick={() => navigate('/order')}
                        >
                            Continue to checkout
                            <span aria-hidden='true'>↗</span>
                        </button>
                        <p className='cart-summary-footnote'>
                            Delivery details are confirmed at checkout.
                        </p>
                    </aside>
                </div>
            ) : (
                <section className='cart-empty' aria-labelledby='cart-empty-title'>
                    <div className='cart-empty-plate' aria-hidden='true'>
                        <span />
                        <span />
                    </div>
                    <p className='cart-panel-eyebrow'>A FRESH PAGE, A FRESH CRAVING</p>
                    <h2 id='cart-empty-title'>
                        Your basket is waiting for <span>something delicious.</span>
                    </h2>
                    <p className='cart-empty-copy'>
                        Choose something you’re craving and add it to your basket.
                    </p>
                    <Link className='cart-empty-link' to='/#explore-menu'>
                        Explore the menu
                        <span aria-hidden='true'>↗</span>
                    </Link>
                </section>
            )}
        </main>
    )
}

export default Cart
