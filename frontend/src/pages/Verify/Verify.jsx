import axios from 'axios';
import { useCallback, useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import './Verify.css'
import { StoreContext } from '../../context/StoreContext';

const Verify = () => {
    const {
        url,
        token,
        isInitialDataLoaded,
        setCartItems,
        setAppliedPromoCode,
    } = useContext(StoreContext)
    const [searchParams] = useSearchParams();
    const orderId = searchParams.get("orderId")
    const sessionId = searchParams.get("session_id")
    const isCancelled = searchParams.get("cancelled") === "true"
    const [status, setStatus] = useState('checking')
    const [errorMessage, setErrorMessage] = useState('')
    const [isRetrying, setIsRetrying] = useState(false)
    const navigate = useNavigate();

    const checkPayment = useCallback(async () => {
        setIsRetrying(true)
        setErrorMessage('')

        try {
            const response = isCancelled
                ? await axios.post(
                    url + "/api/order/cancel-checkout",
                    { orderId },
                    { headers: { token } }
                )
                : await axios.post(
                    url + "/api/order/verify",
                    { orderId, sessionId },
                    { headers: { token } }
                )

            if (response.data.success && response.data.paid) {
                setCartItems({})
                setAppliedPromoCode('')
                navigate("/myorders", { replace: true });
                return
            }

            if (response.data.success && response.data.cancelled) {
                setStatus('cancelled')
                return
            }

            if (response.data.pending) {
                setStatus('pending')
                return
            }

            setStatus('error')
            setErrorMessage(response.data.message || 'We could not confirm your payment.')
        } catch (error) {
            setStatus('error')
            setErrorMessage(
                error.response?.data?.message ||
                'We could not check your payment right now. Please try again.'
            )
        } finally {
            setIsRetrying(false)
        }
    }, [isCancelled, navigate, orderId, sessionId, setAppliedPromoCode, setCartItems, token, url])

    useEffect(() => {
        if (!isInitialDataLoaded) return

        if (!token) {
            setStatus('sign-in')
            return
        }

        if (!orderId || (!isCancelled && !sessionId)) {
            setStatus('error')
            setErrorMessage('This payment link is incomplete. Check your orders before trying again.')
            return
        }

        checkPayment()
    }, [checkPayment, isCancelled, isInitialDataLoaded, orderId, searchParams, sessionId, token])

    const isChecking = status === 'checking' || isRetrying
    const isPending = status === 'pending'
    const isCancelledStatus = status === 'cancelled'
    const isSignIn = status === 'sign-in'
    const hasError = status === 'error'

    return (
        <main className='verify' aria-live='polite'>
            <section className={`verify-card${hasError ? ' verify-card--error' : ''}`}>
                {isChecking ? (
                    <>
                        <div className='verify-orbit' aria-hidden='true'>
                            <span className='verify-orbit-ring' />
                            <span className='verify-emblem'>
                                <svg viewBox='0 0 32 32' fill='none'>
                                    <path d='M16 3.5 26 7v7.4c0 6.5-4.1 11.6-10 14.1-5.9-2.5-10-7.6-10-14.1V7l10-3.5Z' />
                                    <path d='m11.5 15.8 3 3 6-6.2' />
                                </svg>
                            </span>
                        </div>
                        <p className='verify-eyebrow'>SECURE CHECKOUT</p>
                        <h1>{isCancelled ? 'Closing your checkout safely.' : 'Checking your Stripe payment.'}</h1>
                        <p className='verify-copy'>
                            We are checking the payment directly with Stripe. Your cart will stay saved if checkout was cancelled.
                        </p>
                        <div className='verify-loading-track' aria-hidden='true'><span /></div>
                        <p className='verify-status' role='status'>
                            <span className='verify-status-dot' aria-hidden='true' />
                            {isCancelled ? 'Confirming checkout cancellation' : 'Confirming payment status'}
                        </p>
                    </>
                ) : (
                    <>
                        <div className={`verify-emblem verify-emblem--error${isPending ? ' verify-emblem--pending' : ''}`} aria-hidden='true'>
                            {isPending ? '…' : isCancelledStatus ? '×' : isSignIn ? 'P' : '!'}
                        </div>
                        <p className='verify-eyebrow'>
                            {isPending ? 'PAYMENT PROCESSING' : isCancelledStatus ? 'CHECKOUT CANCELLED' : 'PAYMENT UPDATE'}
                        </p>
                        <h1>
                            {isPending
                                ? 'Your payment is still processing.'
                                : isCancelledStatus
                                    ? 'No payment was taken.'
                                    : isSignIn
                                        ? 'Sign in to check your order.'
                                        : 'We could not confirm your payment.'}
                        </h1>
                        <p className='verify-copy'>
                            {isPending
                                ? 'Stripe has not confirmed the payment yet. Check your order again in a moment; do not pay twice.'
                                : isCancelledStatus
                                    ? 'Your cart is still saved. You can try Stripe again or choose cash on delivery.'
                                    : isSignIn
                                        ? 'Sign in with the account used to place the order, then check your order status.'
                                        : errorMessage}
                        </p>
                        <div className='verify-actions'>
                            <Link className='verify-return' to={isPending ? '/myorders' : isSignIn ? '/' : '/cart'}>
                                {isPending ? 'Check my orders' : isSignIn ? 'Go to sign in' : 'Return to cart'}
                                <span aria-hidden='true'>↗</span>
                            </Link>
                            {(hasError || isPending) && (
                                <button className='verify-retry' type='button' onClick={checkPayment} disabled={isRetrying}>
                                    {isRetrying ? 'Checking…' : 'Try again'}
                                </button>
                            )}
                        </div>
                    </>
                )}
            </section>
        </main>
    )
}

export default Verify
