import { useContext, useState } from 'react';
import './FoodDisplay.css';
import { StoreContext } from '../../context/StoreContext';
import FoodItem from '../FoodItem/FoodItem';
import PropTypes from 'prop-types';

const FoodDisplay = ({ category, setCategory, onOpenDetails }) => {
    const { food_list, foodListLoaded } = useContext(StoreContext);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortOrder, setSortOrder] = useState('recommended');
    const renderSortControl = (className) => (
        <label className={`food-display-sort ${className}`}>
            <span>Sort by</span>
            <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                aria-label='Sort dishes'
            >
                <option value='recommended'>Recommended</option>
                <option value='price-low-high'>Price: low to high</option>
                <option value='price-high-low'>Price: high to low</option>
            </select>
            <svg viewBox='0 0 20 20' aria-hidden='true'>
                <path d='m5 7.5 5 5 5-5' />
            </svg>
        </label>
    );
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const visibleFood = food_list
        .filter((item) => category === 'All' || category === item.category)
        .filter((item) => {
            if (!normalizedQuery) return true;
            return `${item.name} ${item.description} ${item.category}`
                .toLowerCase()
                .includes(normalizedQuery);
        })
        .sort((first, second) => {
            if (sortOrder === 'price-low-high') return first.price - second.price;
            if (sortOrder === 'price-high-low') return second.price - first.price;
            return 0;
        });

    return (
        <section className='food-display' id='food-display' aria-labelledby='food-display-title'>
            <div className='food-display-heading'>
                <div className='food-display-intro'>
                    <p className='food-display-eyebrow'>
                        <span className='food-display-eyebrow-mark' aria-hidden='true' />
                        GOOD FOOD, GOOD MOOD
                    </p>
                    <h2 id='food-display-title'>
                        Top dishes <span>near you.</span>
                    </h2>
                    <p className='food-display-description'>
                        {category === 'All'
                            ? 'Comforting favorites, bright flavors, and something new to fall for.'
                            : `A few delicious ${category.toLowerCase()} picks, made for your next craving.`}
                    </p>
                </div>
                <div className='food-display-mobile-actions'>
                    <div className='food-display-count' aria-live='polite'>
                        <strong>{visibleFood.length}</strong>
                        <span>{visibleFood.length === 1 ? 'dish to discover' : 'dishes to discover'}</span>
                    </div>
                    {renderSortControl('food-display-sort--mobile')}
                </div>
            </div>

            <div className='food-display-toolbar' role='search' aria-label='Find and sort dishes'>
                <label className='food-display-search'>
                    <svg viewBox='0 0 24 24' aria-hidden='true'>
                        <circle cx='10.8' cy='10.8' r='6.8' />
                        <path d='m16 16 4.2 4.2' />
                    </svg>
                    <input
                        type='search'
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder='Search dishes or ingredients'
                        aria-label='Search dishes or ingredients'
                    />
                    {searchQuery && (
                        <button
                            className='food-display-clear-search'
                            type='button'
                            aria-label='Clear dish search'
                            onClick={() => setSearchQuery('')}
                        >
                            <svg viewBox='0 0 20 20' aria-hidden='true'>
                                <path d='m5 5 10 10M15 5 5 15' />
                            </svg>
                        </button>
                    )}
                </label>
                {renderSortControl('food-display-sort--desktop')}
            </div>

            <div className='food-display-list' aria-busy={!foodListLoaded}>
                {!foodListLoaded ? (
                    <div className='food-display-loading' role='status'>
                        <span className='food-display-loading-spinner' aria-hidden='true' />
                        <span>Getting your dishes ready...</span>
                    </div>
                ) : visibleFood.length === 0 ? (
                    <div className='food-display-empty' role='status'>
                        <span className='food-display-empty-mark' aria-hidden='true'>⌕</span>
                        <h3>No dishes found just yet.</h3>
                        <p>Try another search or clear your filters to explore the full menu.</p>
                        <button
                            type='button'
                            onClick={() => {
                                setSearchQuery('');
                                setSortOrder('recommended');
                                setCategory('All');
                            }}
                        >
                            Clear search and filters
                        </button>
                    </div>
                ) : (
                    visibleFood.map((item, index) => (
                        <FoodItem
                            key={item._id}
                            id={item._id}
                            name={item.name}
                            description={item.description}
                            price={item.price}
                            image={item.image}
                            category={item.category}
                            isAvailable={item.isAvailable !== false}
                            imagePriority={index < 3}
                            style={{ animationDelay: `${Math.min(index * 35, 280)}ms` }}
                            onOpenDetails={onOpenDetails}
                        />
                    ))
                )}
            </div>
        </section>
    );
};

FoodDisplay.propTypes = {
    category: PropTypes.string.isRequired,
    setCategory: PropTypes.func.isRequired,
    onOpenDetails: PropTypes.func.isRequired,
};

export default FoodDisplay;
