import { createContext, useEffect, useState } from "react";
import { menu_list } from "../assets/assets";
import axios from "axios";
import { toast } from "react-toastify";
import PropTypes from "prop-types";
export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {

    const url = "https://plateful-ymms.onrender.com"
    const [food_list, setFoodList] = useState([]);
    const [foodListLoaded, setFoodListLoaded] = useState(false);
    const [cartItems, setCartItems] = useState({});
    const [appliedPromoCode, setAppliedPromoCode] = useState("");
    const [token, setToken] = useState("")
    const [isInitialDataLoaded, setIsInitialDataLoaded] = useState(false)
    const currency = "₹";
    const deliveryCharge = 20;

    const addToCart = async (itemId) => {
        const food = food_list.find((item) => item._id === itemId);
        if (!food) {
            toast.error("This menu item is no longer available.");
            return false;
        }
        if (food.isAvailable === false) {
            toast.error("This item is sold out.");
            return false;
        }

        if (token) {
            try {
                const response = await axios.post(
                    url + "/api/cart/add",
                    { itemId },
                    { headers: { token } }
                );
                if (!response.data.success) {
                    toast.error(response.data.message || "Could not add this item.");
                    return false;
                }
            } catch (error) {
                toast.error(error.response?.data?.message || "Could not add this item.");
                return false;
            }
        }

        setCartItems((prev) => ({
            ...prev,
            [itemId]: (prev[itemId] || 0) + 1,
        }));
        return true;
    }

    const removeFromCart = async (itemId) => {
        setCartItems((prev) => ({ ...prev, [itemId]: prev[itemId] - 1 }))
        if (token) {
            await axios.post(url + "/api/cart/remove", { itemId }, { headers: { token } });
        }
    }

    const getTotalCartAmount = () => {
        let totalAmount = 0;
        for (const item in cartItems) {
            if (cartItems[item] > 0) {
                const itemInfo = food_list.find((product) => product._id === item);
                if (itemInfo) {
                    totalAmount += itemInfo.price * cartItems[item];
                }
            }
        }
        return totalAmount;
    }

    const fetchFoodList = async () => {
        try {
            const response = await axios.get(url + "/api/food/list");
            setFoodList(response.data.data)
        } finally {
            setFoodListLoaded(true)
        }
    }

    const loadCartData = async (token) => {
        try {
            const response = await axios.post(url + "/api/cart/get", {}, { headers: token });
            const cartData = response.data.cartData;
            if (!response.data.success || !cartData || typeof cartData !== 'object' || Array.isArray(cartData)) {
                throw new Error(response.data.message || 'Could not load cart data');
            }
            setCartItems(cartData);
        } catch (error) {
            if (error.response?.status === 401) {
                localStorage.removeItem('token');
                setToken('');
                setCartItems({});
                return;
            }
            throw error;
        }
    }

    useEffect(() => {
        async function loadData() {
            const storedToken = localStorage.getItem("token")
            const initialRequests = [fetchFoodList()]

            if (storedToken) {
                setToken(storedToken)
                initialRequests.push(loadCartData({ token: storedToken }))
            }

            const results = await Promise.allSettled(initialRequests)
            results.forEach((result) => {
                if (result.status === 'rejected') {
                    console.error('Could not load initial app data:', result.reason)
                }
            })
            setIsInitialDataLoaded(true)
        }
        loadData()
    }, [])

    const contextValue = {
        url,
        food_list,
        foodListLoaded,
        isInitialDataLoaded,
        menu_list,
        cartItems,
        appliedPromoCode,
        setAppliedPromoCode,
        addToCart,
        removeFromCart,
        getTotalCartAmount,
        token,
        setToken,
        loadCartData,
        setCartItems,
        currency,
        deliveryCharge
    };

    return (
        <StoreContext.Provider value={contextValue}>
            {props.children}
        </StoreContext.Provider>
    )

}

StoreContextProvider.propTypes = {
    children: PropTypes.node.isRequired,
};

export default StoreContextProvider;
