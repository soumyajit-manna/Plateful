import { useContext, useEffect, useRef } from 'react';
import './FoodDetailsSheet.css';
import { StoreContext } from '../../context/StoreContext';
import { toast } from 'react-toastify';
import { foodImageUrl } from '../../utils/foodImageUrl';

const FoodDetailsSheet = ({ dish, onClose }) => {
    const dialogRef = useRef(null);
    const { cartItems, addToCart, removeFromCart, url } = useContext(StoreContext);
    const quantity = dish ? cartItems[dish.id] || 0 : 0;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (dish && !dialog.open) {
            dialog.showModal();
        } else if (!dish && dialog.open) {
            dialog.close();
        }
    }, [dish]);

    const closeSheet = () => dialogRef.current?.close();
    const handleDialogKeyDown = (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            closeSheet();
        }
    };

    const handleBackdropClick = (event) => {
        if (event.target !== event.currentTarget) return;

        const bounds = event.currentTarget.getBoundingClientRect();
        const clickedOutside = event.clientX < bounds.left
            || event.clientX > bounds.right
            || event.clientY < bounds.top
            || event.clientY > bounds.bottom;

        if (clickedOutside) closeSheet();
    };

    return (
        <dialog
            ref={dialogRef}
            className='food-details-sheet'
            aria-labelledby={dish ? 'food-details-title' : undefined}
            aria-describedby={dish?.description ? 'food-details-description' : undefined}
            onClose={onClose}
            onClick={handleBackdropClick}
            onKeyDown={handleDialogKeyDown}
        >
            {dish && (
                <div className='food-details-sheet-panel'>
                    <button
                        className='food-details-sheet-close'
                        type='button'
                        aria-label='Close dish details'
                        onClick={closeSheet}
                    >
                        <svg viewBox='0 0 20 20' aria-hidden='true'>
                            <path d='m5 5 10 10M15 5 5 15' />
                        </svg>
                    </button>

                    <div className='food-details-sheet-image'>
                        <img
                            src={dish.imageUrl || foodImageUrl(dish.image, url)}
                            alt={dish.name}
                        />
                        {dish.category && (
                            <span className='food-details-sheet-category'>{dish.category}</span>
                        )}
                    </div>

                    <div className='food-details-sheet-info'>
                        <p className='food-details-sheet-eyebrow'>A CLOSER LOOK</p>
                        <h2 id='food-details-title'>{dish.name}</h2>
                        {dish.description && (
                            <p id='food-details-description' className='food-details-sheet-description'>
                                {dish.description}
                            </p>
                        )}

                        <div className='food-details-sheet-footer'>
                            <div className='food-details-sheet-price'>
                                <span>Price</span>
                                <p><span>₹</span>{dish.price}</p>
                            </div>
                            {quantity === 0 ? (
                                <button
                                    className='food-details-sheet-add'
                                    type='button'
                                    onClick={() => {
                                        addToCart(dish.id);
                                        toast.success(`${dish.name} added to your cart`);
                                    }}
                                >
                                    Add to cart
                                    <span>₹{dish.price}</span>
                                </button>
                            ) : (
                                <div className='food-details-sheet-quantity'>
                                    <span>In your cart</span>
                                    <div className='food-item-counter' role='group' aria-label={`Quantity controls for ${dish.name}`}>
                                        <button
                                            type='button'
                                            aria-label={`Remove one ${dish.name}`}
                                            onClick={() => removeFromCart(dish.id)}
                                        >
                                            <svg viewBox='0 0 20 20' aria-hidden='true'>
                                                <path d='M4 10h12' />
                                            </svg>
                                        </button>
                                        <span aria-live='polite'>{quantity}</span>
                                        <button
                                            type='button'
                                            aria-label={`Add one ${dish.name}`}
                                            onClick={() => addToCart(dish.id)}
                                        >
                                            <svg viewBox='0 0 20 20' aria-hidden='true'>
                                                <path d='M10 4v12M4 10h12' />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </dialog>
    );
};

export default FoodDetailsSheet;
