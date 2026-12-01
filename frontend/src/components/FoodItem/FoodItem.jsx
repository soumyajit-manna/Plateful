import { useContext } from 'react';
import './FoodItem.css';
import { StoreContext } from '../../context/StoreContext';
import { toast } from 'react-toastify';
import { foodImageUrl } from '../../utils/foodImageUrl';

const FoodItem = ({
    id,
    name,
    price,
    description,
    image,
    imageUrl,
    category,
    imagePriority = false,
    style,
    onOpenDetails,
}) => {
    const { cartItems, addToCart, removeFromCart, url } = useContext(StoreContext);
    const quantity = cartItems[id] || 0;
    const openDetails = () => {
        onOpenDetails?.({ id, name, price, description, image, imageUrl, category });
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
                    {quantity === 0 ? (
                        <button
                            className='food-item-add'
                            type='button'
                            aria-label={`Add ${name} to cart`}
                            onClick={() => {
                                addToCart(id)
                                toast.success(`${name} added to your cart`)
                            }}
                        >
                            <span className='food-item-add-icon' aria-hidden='true'>
                                <svg viewBox='0 0 24 24'>
                                    <path d='M12 5v14M5 12h14' />
                                </svg>
                            </span>
                            <span>Add</span>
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
                                onClick={() => addToCart(id)}
                            >
                                <svg viewBox='0 0 20 20' aria-hidden='true'>
                                    <path d='M10 4v12M4 10h12' />
                                </svg>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
};

export default FoodItem;
