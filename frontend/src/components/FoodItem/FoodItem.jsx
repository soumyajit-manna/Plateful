import { useContext } from 'react';
import './FoodItem.css';
import { StoreContext } from '../../context/StoreContext';
import { toast } from 'react-toastify';
import { foodImageUrl } from '../../utils/foodImageUrl';
import PropTypes from 'prop-types';

const FoodItem = ({
    id,
    name,
    price,
    description,
    image,
    imageUrl,
    category,
    isAvailable = true,
    imagePriority = false,
    style,
    onOpenDetails,
    footerAction,
}) => {
    const { cartItems, addToCart, removeFromCart, url } = useContext(StoreContext);
    const quantity = cartItems[id] || 0;
    const openDetails = () => {
        onOpenDetails?.({ id, name, price, description, image, imageUrl, category, isAvailable });
    };
    const handleAddToCart = async () => {
        const added = await addToCart(id);
        if (added) {
            toast.success(`${name} added to your cart`);
        }
    };

    return (
        <article className='food-item' style={style}>
            <div className='food-item-img-container'>
                <button
                    className='food-item-image-trigger'
                    type='button'
                    aria-label={`View details for ${name}`}
                    aria-haspopup='dialog'
                    onClick={openDetails}
                >
                    <img
                        className='food-item-image'
                        src={imageUrl || foodImageUrl(image, url)}
                        alt=''
                        loading={imagePriority ? 'eager' : 'lazy'}
                        decoding='async'
                    />
                    <span className='food-item-image-shade' aria-hidden='true' />
                </button>
                <div className='food-item-image-meta'>
                    {category && <span className='food-item-category'>{category}</span>}
                    {!isAvailable && <span className='food-item-availability-badge'>Sold out</span>}
                </div>
            </div>

            <div className='food-item-info'>
                <h3 className='food-item-name'>
                    <button
                        className='food-item-details-trigger'
                        type='button'
                        aria-haspopup='dialog'
                        onClick={openDetails}
                    >
                        {name}
                    </button>
                </h3>
                <p className='food-item-desc'>{description}</p>
                <div className='food-item-footer'>
                    <p className='food-item-price'><span>₹</span>{price}</p>
                    <div className='food-item-actions'>
                        {quantity === 0 ? (
                            <button
                                className='food-item-add'
                                type='button'
                                aria-label={`Add ${name} to cart`}
                                disabled={!isAvailable}
                                onClick={handleAddToCart}
                            >
                                <span className='food-item-add-icon' aria-hidden='true'>
                                    <svg viewBox='0 0 24 24'>
                                        <path d='M12 5v14M5 12h14' />
                                    </svg>
                                </span>
                                <span>{isAvailable ? 'Add' : 'Sold out'}</span>
                            </button>
                        ) : (
                            <div className='food-item-counter' role='group' aria-label={`Quantity controls for ${name}`}>
                                <button
                                    type='button'
                                    aria-label={`Remove one ${name}`}
                                    onClick={() => removeFromCart(id)}
                                >
                                    <svg viewBox='0 0 20 20' aria-hidden='true'>
                                        <path d='M4 10h12' />
                                    </svg>
                                </button>
                                <span aria-live='polite'>{quantity}</span>
                                <button
                                    type='button'
                                    aria-label={`Add one ${name}`}
                                    disabled={!isAvailable}
                                    onClick={handleAddToCart}
                                >
                                    <svg viewBox='0 0 20 20' aria-hidden='true'>
                                        <path d='M10 4v12M4 10h12' />
                                    </svg>
                                </button>
                            </div>
                        )}
                        {footerAction}
                    </div>
                </div>
            </div>
        </article>
    );
};

FoodItem.propTypes = {
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    description: PropTypes.string.isRequired,
    image: PropTypes.string.isRequired,
    imageUrl: PropTypes.string,
    category: PropTypes.string,
    isAvailable: PropTypes.bool,
    imagePriority: PropTypes.bool,
    style: PropTypes.object,
    onOpenDetails: PropTypes.func,
    footerAction: PropTypes.node,
};

export default FoodItem;
