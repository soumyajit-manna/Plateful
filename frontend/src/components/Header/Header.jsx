import './Header.css'
import { useEffect, useRef, useState } from 'react'

const Header = () => {
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
        typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
    const backgroundVideoRef = useRef(null)

    useEffect(() => {
        const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
        const updateMotionPreference = () => setPrefersReducedMotion(motionPreference.matches)

        motionPreference.addEventListener('change', updateMotionPreference)
        return () => motionPreference.removeEventListener('change', updateMotionPreference)
    }, [])

    useEffect(() => {
        if (prefersReducedMotion) backgroundVideoRef.current?.pause()
    }, [prefersReducedMotion])

    return (
        <section className="header">
            <div className="header-backdrop" aria-hidden="true">
                <video
                    key={prefersReducedMotion ? 'reduced-motion' : 'motion'}
                    ref={backgroundVideoRef}
                    className="header-background-video"
                    autoPlay={!prefersReducedMotion}
                    muted
                    loop
                    playsInline
                    preload={prefersReducedMotion ? 'none' : 'auto'}
                    poster="/chef-plating-poster.jpg"
                >
                    <source src="/chef-plating.mp4" type="video/mp4" />
                </video>
                <img
                    className="header-background-poster"
                    src="/chef-plating-poster.jpg"
                    alt=""
                />
            </div>
            <div className="header-copy">
                <p className="header-eyebrow">
                    <span className="header-eyebrow-mark" aria-hidden="true">✦</span>
                    A LITTLE JOY, MADE FOR YOU
                </p>
                <h1>
                    Your next
                    <span>great meal.</span>
                </h1>
                <p className="header-description">
                    Find feel-good favorites and a little treat for your day.
                </p>
                <div className="header-actions">
                    <a className="header-primary-action" href="#explore-menu">
                        Explore the menu
                        <span className="header-action-arrow" aria-hidden="true">↗</span>
                    </a>
                    <a className="header-secondary-action" href="#app-download">
                        Discover our app
                    </a>
                </div>
                <div className="header-note">
                    <span className="header-note-icon" aria-hidden="true">✦</span>
                    <span>
                        <strong>Freshly made</strong>
                        <small>Feel-good favorites for your day</small>
                    </span>
                </div>
            </div>
            <div className="header-floating-note" aria-hidden="true">
                <span>✦</span>
                Your next favorite
            </div>
        </section>
    )
}

export default Header
