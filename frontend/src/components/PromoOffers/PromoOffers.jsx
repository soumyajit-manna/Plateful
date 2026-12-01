import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { PROMO_CODE_OFFERS } from '../../utils/promoPricing'
import './PromoOffers.css'

const offers = Object.entries(PROMO_CODE_OFFERS).map(([code, offer], index) => ({
    code,
    ...offer,
    index: String(index + 1).padStart(2, '0'),
}))

const PromoOffers = () => {
    const sectionRef = useRef(null)
    const copyTimerRef = useRef(null)
    const [isVisible, setIsVisible] = useState(false)
    const [copiedCode, setCopiedCode] = useState('')

    useEffect(() => {
        const section = sectionRef.current
        if (!section) return undefined

        if (!('IntersectionObserver' in window)) {
            setIsVisible(true)
            return undefined
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true)
                observer.disconnect()
            }
        }, { threshold: 0.15 })

        observer.observe(section)
        return () => observer.disconnect()
    }, [])

    useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

    const copyCode = async (code) => {
        try {
            if (!navigator.clipboard?.writeText) {
                throw new Error('Clipboard access is unavailable.')
            }

            await navigator.clipboard.writeText(code)
            setCopiedCode(code)
            toast.success(`${code} copied. Apply it in your cart.`)
            window.clearTimeout(copyTimerRef.current)
            copyTimerRef.current = window.setTimeout(() => setCopiedCode(''), 2200)
        } catch {
            toast.error(`Could not copy the code. Enter ${code} manually in your cart.`)
        }
    }

    return (
        <section
            ref={sectionRef}
            className={`home-promos${isVisible ? ' is-visible' : ''}`}
            aria-labelledby='home-promos-title'
        >
            <div className='home-promos-orbit home-promos-orbit--one' aria-hidden='true' />
            <div className='home-promos-orbit home-promos-orbit--two' aria-hidden='true' />

            <div className='home-promos-heading'>
                <p className='home-promos-eyebrow'>
                    <span aria-hidden='true'>✦</span>
                    A LITTLE EXTRA, ON US
                </p>
                <h2 id='home-promos-title'>
                    Good food deserves <span>a little extra.</span>
                </h2>
                <p>Pick an offer, copy its code, and make your next order feel even better.</p>
                <a className='home-promos-menu-link' href='#explore-menu'>
                    Find your next favorite
                    <span aria-hidden='true'>↘</span>
                </a>
            </div>

            <div className='home-promos-offers'>
                {offers.map((offer) => (
                    <article
                        className={`home-promo-card home-promo-card--${offer.index}`}
                        key={offer.code}
                    >
                        <div className='home-promo-card-top'>
                            <span className='home-promo-index'>OFFER {offer.index}</span>
                            <span className='home-promo-spark' aria-hidden='true'>✳</span>
                        </div>

                        <p className='home-promo-discount'>
                            {offer.discountPercent}<span>%</span>
                            <small>OFF</small>
                        </p>
                        <p className='home-promo-qualifier'>
                            on food subtotal of <strong>₹{offer.minimumSubtotalPaise / 100}+</strong>
                        </p>

                        <div className='home-promo-perks'>
                            <span aria-hidden='true'>✓</span>
                            Free delivery included
                        </div>

                        <div className='home-promo-code-row'>
                            <div>
                                <span>YOUR CODE</span>
                                <strong>{offer.code}</strong>
                            </div>
                            <button
                                type='button'
                                className={copiedCode === offer.code ? 'is-copied' : ''}
                                onClick={() => copyCode(offer.code)}
                                aria-label={`${copiedCode === offer.code ? 'Copied' : 'Copy'} promo code ${offer.code}`}
                            >
                                {copiedCode === offer.code ? (
                                    <>
                                        <span aria-hidden='true'>✓</span>
                                        Copied
                                    </>
                                ) : (
                                    <>
                                        <svg viewBox='0 0 20 20' aria-hidden='true'>
                                            <rect x='7' y='6' width='9' height='11' rx='1.5' />
                                            <path d='M13 6V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v9A1.5 1.5 0 0 0 4.5 15H7' />
                                        </svg>
                                        Copy code
                                    </>
                                )}
                            </button>
                        </div>
                    </article>
                ))}
            </div>

            <p className='home-promos-footnote'>
                Free delivery starts at ₹399, even without a code. A ₹5 platform fee applies to every order.
            </p>
        </section>
    )
}

export default PromoOffers
