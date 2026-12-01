import { useCallback, useEffect, useState } from 'react'
import './Orders.css'
import { toast } from 'react-toastify';
import { assets } from '../../assets/assets';
import PropTypes from 'prop-types'
import adminApi from '../../utils/adminApi'

const formatOrderDate = (date) => {
    const parsedDate = new Date(date)
    if (Number.isNaN(parsedDate.getTime())) {
        return "Date unavailable"
    }

    const formattedDate = new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
    }).format(parsedDate)

    return `${formattedDate} IST`
}

const Order = ({ url }) => {


    const [orders, setOrders] = useState([]);

    const fetchAllOrders = useCallback(async () => {
        try {
            const response = await adminApi.get(`${url}/api/order/list`)
            if (response.data.success) {
                setOrders(response.data.data);
            }
            else {
                toast.error(response.data.message || "Could not load orders.")
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not load orders.")
        }
    }, [url])

    const statusHandler = async (event, orderId) => {
        try {
            const response = await adminApi.post(`${url}/api/order/status`, {
                orderId,
                status: event.target.value
            })
            if (response.data.success) {
                await fetchAllOrders();
                toast.success(response.data.message)
            }
            else {
                toast.error(response.data.message || "Could not update order status.")
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not update order status.")
        }
    }


    useEffect(() => {
        fetchAllOrders();
    }, [fetchAllOrders])

    return (
        <div className='order add'>
            <h3>Order Page</h3>
            <div className="order-list">
                {orders.map((order, index) => (
                    <div key={index} className='order-item'>
                        <img src={assets.parcel_icon} alt="" />
                        <div>
                            <p className='order-item-food'>
                                {order.items.map((item, index) => {
                                    if (index === order.items.length - 1) {
                                        return item.name + " x " + item.quantity
                                    }
                                    else {
                                        return item.name + " x " + item.quantity + ", "
                                    }
                                })}
                            </p>
                            <p className='order-item-date'>Ordered: {formatOrderDate(order.date)}</p>
                            <p className='order-item-name'>{order.address.firstName + " " + order.address.lastName}</p>
                            <div className='order-item-address'>
                                <p>{order.address.street + ","}</p>
                                <p>{order.address.city + ", " + order.address.state + ", " + order.address.country + ", " + order.address.zipcode}</p>
                            </div>
                            <p className='order-item-phone'>{order.address.phone}</p>
                            <p className='order-item-payment'>
                                Payment: {order.paymentMethod === 'cod'
                                    ? (order.payment ? 'Cash collected' : 'Cash on delivery — collect at door')
                                    : (order.paymentStatus === 'paid' || order.payment
                                        ? 'Paid online'
                                        : 'Online payment pending')}
                            </p>
                        </div>
                        <p>Items : {order.items.length}</p>
                        <p>₹{order.amount}</p>
                        <select onChange={(e) => statusHandler(e, order._id)} value={order.status} name="" id="">
                            <option value="Food Processing">Food Processing</option>
                            <option value="Out for delivery">Out for delivery</option>
                            <option value="Delivered">Delivered</option>
                        </select>
                    </div>
                ))}
            </div>
        </div>
    )
}

Order.propTypes = {
    url: PropTypes.string.isRequired,
}

export default Order
