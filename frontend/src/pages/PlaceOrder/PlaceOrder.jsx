import { useContext, useEffect, useState } from 'react'
import './PlaceOrder.css'
import { toast } from 'react-toastify';
import axios from 'axios'
import { StoreContext } from '../../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import {
    calculateCartSubtotalPaise,
    calculatePromotionQuote,
    formatPaise,
} from '../../utils/promoPricing'


const PlaceOrder = () => {

    const {
        currency,
        token,
        food_list,
        cartItems,
        url,
        deliveryCharge,
        appliedPromoCode,
        setAppliedPromoCode,
        setCartItems,
        isInitialDataLoaded,
    } = useContext(StoreContext)
    const [paymentMethod, setPaymentMethod] = useState('stripe')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const navigate = useNavigate()
    const subtotalPaise = calculateCartSubtotalPaise(food_list, cartItems)
    const quote = calculatePromotionQuote(
        subtotalPaise,
        appliedPromoCode,
        deliveryCharge * 100
    )
    const itemCount = food_list.reduce((count, item) => count + (cartItems[item._id] || 0), 0)
    const unavailableItems = food_list.filter(
        (item) => cartItems[item._id] > 0 && item.isAvailable === false
    )
    const hasUnavailableItems = unavailableItems.length > 0
    const [data, setData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        street: '',
        city: '',
        state: '',
        zipcode: '',
        country: '',
        phone: ''
    })

    const onChangeHandler = (event) => {
        const name = event.target.name
        const value = event.target.value
        setData(data => ({ ...data, [name]: value }))
    }


    const placeOrder = async (e) => {
        e.preventDefault()
        if (isSubmitting) return
        if (hasUnavailableItems) {
            toast.error('Remove sold-out items from your cart before ordering.')
            return
        }
        if (appliedPromoCode && quote.promoError) {
            toast.error(quote.promoError)
            return
        }

        const items = Object.entries(cartItems)
            .filter(([, quantity]) => quantity > 0)
            .map(([id, quantity]) => ({ id, quantity }))

        setIsSubmitting(true)
        try {
            const response = await axios.post(
                url + '/api/order/place',
                {
                    address: data,
                    items,
                    paymentMethod,
                    promoCode: quote.promoCode,
                    expectedAmountPaise: quote.amountPaise,
                },
                { headers: { token } }
            )

            if (!response.data.success) {
                throw new Error(response.data.message || 'We could not place your order.')
            }

            if (paymentMethod === 'cod') {
                setCartItems({})
                setAppliedPromoCode('')
                toast.success('Order placed. Please pay in cash when it is delivered.')
                navigate('/myorders')
                return
            }

            if (!response.data.session_url) {
                throw new Error('Stripe did not provide a checkout link. Please try again.')
            }
            window.location.assign(response.data.session_url)
        } catch (error) {
            toast.error(error.response?.data?.message || error.message || 'We could not place your order.')
            setIsSubmitting(false)
        }
    }
    useEffect(() => {
        if (!isInitialDataLoaded) return

        if (!token) {
            toast.error("To place an order sign in first")
            navigate('/cart')
        } else if (subtotalPaise === 0) {
            navigate('/cart')
        }
    }, [isInitialDataLoaded, token, subtotalPaise, navigate])

    return (
        <form onSubmit={placeOrder} className='place-order'>
            <header className='place-order-heading'>
                <p className='place-order-eyebrow'>
                    <span className='place-order-eyebrow-mark' aria-hidden='true' />
                    ONE LAST STEP
                </p>
                <h1>
                    Let&apos;s get it <span>to your table.</span>
                </h1>
                <p>Share where to deliver your Plateful favorites.</p>
            </header>

            <div className='place-order-layout'>
                <section className='place-order-left' aria-labelledby='delivery-title'>
                    <div className='place-order-section-heading'>
                        <span className='place-order-step-number'>01</span>
                        <div>
                            <p className='place-order-section-eyebrow'>DELIVERY DETAILS</p>
                            <h2 id='delivery-title'>Where should we bring it?</h2>
                        </div>
                    </div>
                    <p className='place-order-section-intro'>
                        Add your details and we&apos;ll take it from here.
                    </p>

                    <div className='place-order-fields'>
                        <div className='place-order-field-row'>
                            <div className='place-order-field'>
                                <label htmlFor='firstName'>First name</label>
                                <input
                                    required
                                    id='firstName'
                                    name='firstName'
                                    onChange={onChangeHandler}
                                    value={data.firstName}
                                    type='text'
                                    autoComplete='given-name'
                                    placeholder='e.g. Alex'
                                />
                            </div>
                            <div className='place-order-field'>
                                <label htmlFor='lastName'>Last name <span>OPTIONAL</span></label>
                                <input
                                    id='lastName'
                                    name='lastName'
                                    onChange={onChangeHandler}
                                    value={data.lastName}
                                    type='text'
                                    autoComplete='family-name'
                                    placeholder='e.g. Morgan'
                                />
                            </div>
                        </div>

                        <div className='place-order-field'>
                            <label htmlFor='email'>Email address</label>
                            <input
                                required
                                id='email'
                                name='email'
                                onChange={onChangeHandler}
                                value={data.email}
                                type='email'
                                autoComplete='email'
                                placeholder='you@example.com'
                            />
                        </div>

                        <div className='place-order-field'>
                            <label htmlFor='street'>Street address</label>
                            <input
                                required
                                id='street'
                                name='street'
                                onChange={onChangeHandler}
                                value={data.street}
                                type='text'
                                autoComplete='street-address'
                                placeholder='House number and street'
                            />
                        </div>

                        <div className='place-order-field-row'>
                            <div className='place-order-field'>
                                <label htmlFor='city'>City</label>
                                <input
                                    required
                                    id='city'
                                    name='city'
                                    onChange={onChangeHandler}
                                    value={data.city}
                                    type='text'
                                    autoComplete='address-level2'
                                    placeholder='Your city'
                                />
                            </div>
                            <div className='place-order-field'>
                                <label htmlFor='state'>State</label>
                                <input
                                    required
                                    id='state'
                                    name='state'
                                    onChange={onChangeHandler}
                                    value={data.state}
                                    type='text'
                                    autoComplete='address-level1'
                                    placeholder='Your state'
                                />
                            </div>
                        </div>

                        <div className='place-order-field-row'>
                            <div className='place-order-field'>
                                <label htmlFor='zipcode'>Zip code</label>
                                <input
                                    required
                                    id='zipcode'
                                    name='zipcode'
                                    onChange={onChangeHandler}
                                    value={data.zipcode}
                                    type='text'
                                    autoComplete='postal-code'
                                    placeholder='Postal code'
                                />
                            </div>
                            <div className='place-order-field'>
                                <label htmlFor='country'>Country</label>
                                <input
                                    required
                                    id='country'
                                    name='country'
                                    onChange={onChangeHandler}
                                    value={data.country}
                                    type='text'
                                    autoComplete='country-name'
                                    placeholder='Your country'
                                />
                            </div>
                        </div>

                        <div className='place-order-field'>
                            <label htmlFor='phone'>Phone number</label>
                            <input
                                required
                                id='phone'
                                name='phone'
                                onChange={onChangeHandler}
                                value={data.phone}
                                type='tel'
                                autoComplete='tel'
                                placeholder='Your contact number'
                            />
                        </div>
                    </div>

                    <fieldset className='place-order-payment-method'>
                        <legend>Choose how to pay</legend>
                        <label className={paymentMethod === 'stripe' ? 'is-selected' : ''}>
                            <input
                                type='radio'
                                name='paymentMethod'
                                value='stripe'
                                checked={paymentMethod === 'stripe'}
                                disabled={isSubmitting}
                                onChange={() => setPaymentMethod('stripe')}
                            />
                            <span>
                                <strong>Pay online with Stripe</strong>
                                <small>Secure card and other available payment methods</small>
                            </span>
                        </label>
                        <label className={paymentMethod === 'cod' ? 'is-selected' : ''}>
                            <input
                                type='radio'
                                name='paymentMethod'
                                value='cod'
                                checked={paymentMethod === 'cod'}
                                disabled={isSubmitting}
                                onChange={() => setPaymentMethod('cod')}
                            />
                            <span>
                                <strong>Cash on delivery</strong>
                                <small>Pay in cash when your order arrives</small>
                            </span>
                        </label>
                    </fieldset>
                </section>

                <aside className='place-order-right' aria-labelledby='order-summary-title'>
                    <div className='place-order-progress' role='group' aria-label='Checkout progress'>
                        <span className='is-current'><b>01</b> Delivery</span>
                        <span className='place-order-progress-line' aria-hidden='true' />
                        <span className={paymentMethod === 'cod' ? 'is-current' : ''}>
                            <b>02</b> {paymentMethod === 'cod' ? 'Cash on delivery' : 'Online payment'}
                        </span>
                    </div>

                    <p className='place-order-summary-eyebrow'>A LITTLE SOMETHING DELICIOUS</p>
                    <h2 id='order-summary-title'>Order summary</h2>
                    <p className='place-order-summary-intro'>
                        {itemCount} {itemCount === 1 ? 'item is' : 'items are'} almost on the way.
                    </p>

                    <div className='place-order-summary-lines'>
                        <div className='place-order-summary-line'>
                            <span>Subtotal</span>
                            <strong>{currency}{formatPaise(subtotalPaise)}</strong>
                        </div>
                        <div className='place-order-summary-line'>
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
                        <div className='place-order-summary-line'>
                            <span>Platform fee</span>
                            <strong>{currency}{formatPaise(quote.platformFeePaise)}</strong>
                        </div>
                        {quote.discountPaise > 0 && (
                            <div className='place-order-summary-line place-order-summary-discount'>
                                <span>Promo ({quote.promoCode})</span>
                                <strong>−{currency}{formatPaise(quote.discountPaise)}</strong>
                            </div>
                        )}
                    </div>

                    <div className='place-order-summary-total'>
                        <span>Total</span>
                        <strong>{currency}{formatPaise(quote.amountPaise)}</strong>
                    </div>

                    {appliedPromoCode && quote.promoError && (
                        <div className='place-order-promo-warning' role='alert'>
                            <p>{quote.promoError}</p>
                            <button type='button' onClick={() => setAppliedPromoCode('')}>
                                Remove promo code
                            </button>
                        </div>
                    )}

                    {hasUnavailableItems && (
                        <div className='place-order-unavailable-warning' role='alert'>
                            <p>Some items in your cart are sold out.</p>
                            <button type='button' onClick={() => navigate('/cart')}>
                                Review your cart
                            </button>
                        </div>
                    )}

                    <button
                        className='place-order-submit'
                        type='submit'
                        disabled={isSubmitting || hasUnavailableItems || Boolean(appliedPromoCode && quote.promoError)}
                    >
                        {isSubmitting
                            ? 'Placing your order…'
                            : paymentMethod === 'cod'
                                ? 'Place COD order'
                                : 'Continue to Stripe'}
                        <span aria-hidden='true'>↗</span>
                    </button>
                    <p className='place-order-secure-note'>
                        {paymentMethod === 'cod'
                            ? 'No online payment is taken. Please pay the delivery person in cash.'
                            : 'You will be redirected to Stripe to complete payment securely.'}
                    </p>
                </aside>
            </div>
        </form>
    )
}

export default PlaceOrder