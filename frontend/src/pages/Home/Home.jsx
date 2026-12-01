import './Home.css'
import Header from '../../components/Header/Header'
import ExploreMenu from '../../components/ExploreMenu/ExploreMenu'
import FoodItem from '../../components/FoodItem/FoodItem'
import { useContext, useEffect, useState } from 'react'
import FoodDisplay from '../../components/FoodDisplay/FoodDisplay'
import AppDownload from '../../components/AppDownload/AppDownload'
import MobileCartBar from '../../components/MobileCartBar/MobileCartBar'
import FoodDetailsSheet from '../../components/FoodDetailsSheet/FoodDetailsSheet'
import PromoOffers from '../../components/PromoOffers/PromoOffers'
import { StoreContext } from '../../context/StoreContext'
import { menu_list } from '../../assets/assets'
import { foodImageUrl } from '../../utils/foodImageUrl'

const FEATURED_DISH_NAMES = {
    Combo: 'egg chicken fried rice combo',
    Salad: 'greek salad',
    Rolls: 'lasagna rolls',
    Biryani: 'spiced mutton biryani',
    Chicken: 'murgh lababdar',
    Cake: 'cup cake',
    'Ice Cream': 'fried ice cream',
    Pizza: 'chicken oriental pizza',
    'Pure Veg': 'rice zucchini',
    Sandwich: 'vegan sandwich',
    Pasta: 'creamy pasta',
    Deserts: 'fruit ice cream',
    Noodles: 'somen noodles',
}

const Home = () => {

    const [category, setCategory] = useState('All')
    const [featuredCategory, setFeaturedCategory] = useState('Pizza')
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(
        () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
    const [isOrbitSpinning, setIsOrbitSpinning] = useState(
        () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
    const [selectedDish, setSelectedDish] = useState(null)
    const { food_list, url } = useContext(StoreContext)
    const featuredItems = menu_list.map((menuItem, index) => {
        const categoryItems = food_list.filter(
            (item) => item.category?.trim().toLowerCase() === menuItem.menu_name.toLowerCase()
        )
        const preferredDishName = FEATURED_DISH_NAMES[menuItem.menu_name]
        const preferredDish = categoryItems.find(
            (item) => item.name?.trim().toLowerCase() === preferredDishName
        )
        const featuredDish = preferredDish
            || categoryItems.find((item) => item.isAvailable !== false)
            || categoryItems[0]

        return {
            category: menuItem.menu_name,
            dish: featuredDish || food_list[index % Math.max(food_list.length, 1)],
        }
    }).filter((item) => item.dish)
    const featuredDish = featuredItems.find((item) => item.category === featuredCategory)?.dish
        || featuredItems[0]?.dish

    useEffect(() => {
        const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
        const handleMotionPreferenceChange = (event) => {
            setPrefersReducedMotion(event.matches)
            setIsOrbitSpinning(!event.matches)
        }

        motionPreference.addEventListener('change', handleMotionPreferenceChange)
        return () => motionPreference.removeEventListener('change', handleMotionPreferenceChange)
    }, [])

    return (
        <div className="home-page">
            <Header />
            {featuredDish && (
                <section className="home-featured" aria-labelledby="home-featured-title">
                    <div className="home-featured-heading">
                        <div>
                            <p className="home-featured-eyebrow">
                                <span aria-hidden="true">✦</span>
                                A LITTLE MENU SPOTLIGHT
                            </p>
                            <h2 id="home-featured-title">Meet your next <span>favorite.</span></h2>
                        </div>
                        <p className="home-featured-subtitle">
                            A closer look at something delicious from the menu.
                        </p>
                    </div>
                    <div className="home-featured-stage">
                        <div
                            className={`home-featured-orbit${isOrbitSpinning ? ' is-spinning' : ''}`}
                            role="group"
                            aria-label="Choose a featured food category"
                        >
                            {featuredItems.map((item, index) => {
                                const angle = (index / menu_list.length) * Math.PI * 2 - Math.PI / 2
                                const isSelected = item.category === featuredCategory
                                const orbitStyle = {
                                    '--orbit-x': `${Math.cos(angle) * 192}px`,
                                    '--orbit-y': `${Math.sin(angle) * 192}px`,
                                    '--orbit-x-tablet': `${Math.cos(angle) * 177}px`,
                                    '--orbit-y-tablet': `${Math.sin(angle) * 177}px`,
                                    '--orbit-x-mobile': `${Math.cos(angle) * 145}px`,
                                    '--orbit-y-mobile': `${Math.sin(angle) * 145}px`,
                                    '--orbit-x-narrow': `${Math.cos(angle) * 110}px`,
                                    '--orbit-y-narrow': `${Math.sin(angle) * 110}px`,
                                }

                                return (
                                    <button
                                        className={`home-featured-orbit-item${isSelected ? ' is-selected' : ''}`}
                                        key={item.category}
                                        type="button"
                                        aria-label={`Feature ${item.dish.name} from ${item.category}`}
                                        aria-pressed={isSelected}
                                        style={{ ...orbitStyle, animationDelay: `${index * 35}ms` }}
                                        onClick={() => setFeaturedCategory(item.category)}
                                    >
                                        <img src={foodImageUrl(item.dish.image, url)} alt="" />
                                    </button>
                                )
                            })}
                        </div>
                        <div className="home-featured-food">
                            <FoodItem
                                key={`${featuredCategory}-${featuredDish._id}`}
                                id={featuredDish._id}
                                name={featuredDish.name}
                                description={featuredDish.description}
                                price={featuredDish.price}
                                image={featuredDish.image}
                                imageUrl={featuredDish.name?.trim().toLowerCase() === 'chicken oriental pizza'
                                    ? '/chicken-oriental-pizza-pexels.jpg'
                                    : undefined}
                                category={featuredDish.category}
                                imagePriority
                                onOpenDetails={setSelectedDish}
                                footerAction={(
                                    <button
                                        className="home-featured-spin"
                                        type="button"
                                        aria-label={isOrbitSpinning ? 'Pause food orbit' : 'Play food orbit'}
                                        aria-pressed={isOrbitSpinning}
                                        disabled={prefersReducedMotion}
                                        title={prefersReducedMotion
                                            ? 'Orbit spinning is disabled by your reduced motion setting'
                                            : undefined}
                                        onClick={() => setIsOrbitSpinning((isSpinning) => !isSpinning)}
                                    >
                                        <span className="home-featured-spin-icon" aria-hidden="true">
                                            <svg viewBox="0 0 24 24">
                                                {isOrbitSpinning
                                                    ? <path d="M8 5v14M16 5v14" />
                                                    : <path d="m8 5 11 7-11 7V5Z" />}
                                            </svg>
                                        </span>
                                        <span>{isOrbitSpinning ? 'Pause' : 'Play'}</span>
                                    </button>
                                )}
                            />
                        </div>
                    </div>
                </section>
            )}
            <PromoOffers />
            <ExploreMenu category={category} setCategory={setCategory} />
            <FoodDisplay
                category={category}
                setCategory={setCategory}
                onOpenDetails={setSelectedDish}
            />
            <section className="home-promise" aria-labelledby="home-promise-title">
                <div className="home-promise-heading">
                    <p className="home-promise-eyebrow">THE PLATEFUL PROMISE</p>
                    <h2 id="home-promise-title">A little care goes <span>a long way.</span></h2>
                    <p>
                        From the first menu scroll to the final update, we keep the experience
                        thoughtful and easy to follow.
                    </p>
                </div>

                <div className="home-promise-carousel">
                    <ol className="home-promise-list" aria-label="The Plateful promises" aria-live="off">
                        <li>
                            <span className="home-promise-number">01</span>
                            <div>
                                <h3>A menu for every mood</h3>
                                <p>Comfort-food favorites and new discoveries, all in one place.</p>
                            </div>
                        </li>
                        <li>
                            <span className="home-promise-number">02</span>
                            <div>
                                <h3>A clear view at checkout</h3>
                                <p>Review your items, delivery charge, and total before you order.</p>
                            </div>
                        </li>
                        <li>
                            <span className="home-promise-number">03</span>
                            <div>
                                <h3>Your order, easy to revisit</h3>
                                <p>Find the latest order status whenever you need it in My Orders.</p>
                            </div>
                        </li>
                        <li className="home-promise-clone" aria-hidden="true">
                            <span className="home-promise-number">01</span>
                            <div>
                                <h3>A menu for every mood</h3>
                                <p>Comfort-food favorites and new discoveries, all in one place.</p>
                            </div>
                        </li>
                    </ol>
                </div>
            </section>
            <section className="home-how" id="how-it-works" aria-labelledby="home-how-title">
                <div className="home-how-panel">
                    <div className="home-how-heading">
                        <div>
                            <p className="home-how-eyebrow">
                                <span aria-hidden="true">✦</span>
                                GOOD FOOD, THREE LITTLE STEPS
                            </p>
                            <h2 id="home-how-title">From craving to <span>comfort.</span></h2>
                            <p className="home-how-description">
                                A feel-good meal is never far away. Here’s how to make it happen.
                            </p>
                        </div>
                        <a className="home-how-link" href="#explore-menu">
                            Find your favorite
                            <span aria-hidden="true">↗</span>
                        </a>
                    </div>

                    <div className="home-how-carousel">
                        <ol className="home-how-steps" aria-label="How Plateful works" aria-live="off">
                            <li className="home-how-step">
                                <div className="home-how-step-marker">
                                    <span>01</span>
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <circle cx="10.8" cy="10.8" r="6.8" />
                                        <path d="m16 16 4.2 4.2" />
                                    </svg>
                                </div>
                                <h3>Find your craving</h3>
                                <p>Explore the menu and choose what sounds good today.</p>
                            </li>
                            <li className="home-how-step">
                                <div className="home-how-step-marker">
                                    <span>02</span>
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="m4 10 2 10h12l2-10H4Z" />
                                        <path d="M3 10h18M8 10l4-6 4 6" />
                                    </svg>
                                </div>
                                <h3>Make it yours</h3>
                                <p>Add your favorites to the cart and share your delivery details.</p>
                            </li>
                            <li className="home-how-step">
                                <div className="home-how-step-marker">
                                    <span>03</span>
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <rect x="4" y="4.5" width="16" height="15" rx="2" />
                                        <path d="M8 9h8M8 13h5M8 16h3" />
                                    </svg>
                                </div>
                                <h3>Stay in the loop</h3>
                                <p>After checkout, find your latest order status in My Orders.</p>
                            </li>
                            <li className="home-how-step home-how-clone" aria-hidden="true">
                                <div className="home-how-step-marker">
                                    <span>01</span>
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <circle cx="10.8" cy="10.8" r="6.8" />
                                        <path d="m16 16 4.2 4.2" />
                                    </svg>
                                </div>
                                <h3>Find your craving</h3>
                                <p>Explore the menu and choose what sounds good today.</p>
                            </li>
                            <li className="home-how-step home-how-clone" aria-hidden="true">
                                <div className="home-how-step-marker">
                                    <span>02</span>
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="m4 10 2 10h12l2-10H4Z" />
                                        <path d="M3 10h18M8 10l4-6 4 6" />
                                    </svg>
                                </div>
                                <h3>Make it yours</h3>
                                <p>Add your favorites to the cart and share your delivery details.</p>
                            </li>
                            <li className="home-how-step home-how-clone" aria-hidden="true">
                                <div className="home-how-step-marker">
                                    <span>03</span>
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <rect x="4" y="4.5" width="16" height="15" rx="2" />
                                        <path d="M8 9h8M8 13h5M8 16h3" />
                                    </svg>
                                </div>
                                <h3>Stay in the loop</h3>
                                <p>After checkout, find your latest order status in My Orders.</p>
                            </li>
                        </ol>
                    </div>
                </div>
            </section>
            <AppDownload />
            <div className='app-download-bridge' aria-hidden='true'>
                <span className='app-download-bridge-line' />
                <span className='app-download-bridge-dot' />
                <p className='app-download-bridge-label'>
                    GOOD FOOD <span>·</span> GOOD MOOD <span>·</span> ON THE GO
                </p>
                <span className='app-download-bridge-dot' />
                <span className='app-download-bridge-line' />
            </div>
            <MobileCartBar />
            <FoodDetailsSheet
                dish={selectedDish}
                onClose={() => setSelectedDish(null)}
            />
        </div>
    )
}

export default Home