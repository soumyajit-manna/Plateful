import { useContext } from 'react'
import { Link } from 'react-router-dom'
import { StoreContext } from '../../context/StoreContext'
import './MobileCartBar.css'

const MobileCartBar = () => {
    const { cartItems, currency, getTotalCartAmount } = useContext(StoreContext)
    const itemCount = Object.values(cartItems).reduce((total, quantity) => total + Math.max(0, quantity), 0)

    if (itemCount === 0) return null

    const itemLabel = itemCount === 1 ? 'item' : 'items'
    const subtotal = getTotalCartAmount()

    return (
        <Link
            className='mobile-cart-bar'
            to='/cart'
            aria-label={`View cart with ${itemCount} ${itemLabel}, subtotal ${currency}${subtotal}`}
        >
            <span className='mobile-cart-bar-icon' aria-hidden='true'>
                <svg viewBox='0 0 24 24'>
                    <path d='M3.5 10h17l-1.7 9H5.2l-1.7-9Z' />
                    <path d='m7.5 10 3-5m6 5-3-5M8.2 13v3m3.8-3v3m3.8-3v3' />
                </svg>
                <span>{itemCount}</span>
            </span>
            <span className='mobile-cart-bar-details'>
                <span className='mobile-cart-bar-label'>View your cart</span>
                <span className='mobile-cart-bar-count'>{itemCount} {itemLabel}</span>
            </span>
            <span className='mobile-cart-bar-total'>
                <span>Subtotal</span>
                <strong>{currency}{subtotal}</strong>
            </span>
            <span className='mobile-cart-bar-arrow' aria-hidden='true'>↗</span>
        </Link>
    )
}

export default MobileCartBar
