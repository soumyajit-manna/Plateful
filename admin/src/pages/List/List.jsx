import { useCallback, useEffect, useState } from 'react'
import './List.css'
import { toast } from 'react-toastify';
import PropTypes from 'prop-types'
import adminApi from '../../utils/adminApi'
import FoodEditModal from '../../components/FoodEditModal/FoodEditModal'

const List = ({ url }) => {

  const [list, setList] = useState([]);
  const [updatingIds, setUpdatingIds] = useState(() => new Set());
  const [editingItem, setEditingItem] = useState(null);

  const fetchList = useCallback(async () => {
    try {
      const response = await adminApi.get(`${url}/api/food/list`)
      if (response.data.success) {
        setList(response.data.data);
      }
      else {
        toast.error(response.data.message || "Could not load menu.")
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load menu.")
    }
  }, [url])

  const removeFood = async (foodId) => {
    try {
      const response = await adminApi.post(`${url}/api/food/remove`, {
        id: foodId
      })
      if (response.data.success) {
        toast.success(response.data.message);
        await fetchList();
      }
      else {
        toast.error(response.data.message || "Could not remove menu item.")
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not remove menu item.")
    }
  }

  const toggleAvailability = async (item) => {
    const isAvailable = item.isAvailable === false;
    setUpdatingIds((current) => new Set(current).add(item._id));

    try {
      const response = await adminApi.patch(`${url}/api/food/availability`, {
        id: item._id,
        isAvailable,
      });
      if (!response.data.success) {
        toast.error(response.data.message || "Could not update availability.");
        return;
      }

      setList((current) => current.map((food) =>
        food._id === item._id ? response.data.data : food
      ));
      toast.success(response.data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update availability.")
    } finally {
      setUpdatingIds((current) => {
        const next = new Set(current);
        next.delete(item._id);
        return next;
      });
    }
  }

  useEffect(() => {
    fetchList();
  }, [fetchList])

  return (
    <div className='list add flex-col'>
      <p>All Foods List</p>
      <div className='list-table'>
        <div className="list-table-format title">
          <b>Image</b>
          <b>Name</b>
          <b>Category</b>
          <b>Price</b>
          <b>Availability</b>
          <b>Action</b>
        </div>
        {list.map((item, index) => {
          return (
            <div key={index} className='list-table-format'>
              <img
                src={/^https?:\/\//i.test(item.image) ? item.image : `${url}/images/${item.image}`}
                alt=""
              />
              <p>{item.name}</p>
              <p>{item.category}</p>
              <p>₹{item.price}</p>
              <button
                className={`food-availability-toggle ${item.isAvailable === false ? 'is-sold-out' : 'is-available'}`}
                type="button"
                aria-label={`${item.name}: ${item.isAvailable === false ? 'sold out, mark available' : 'available, mark sold out'}`}
                aria-pressed={item.isAvailable !== false}
                disabled={updatingIds.has(item._id)}
                onClick={() => toggleAvailability(item)}
              >
                {updatingIds.has(item._id)
                  ? 'Saving…'
                  : item.isAvailable === false ? 'Sold out' : 'Available'}
              </button>
              <div className="food-item-actions">
                <button
                  className="food-edit-button"
                  type="button"
                  onClick={() => setEditingItem(item)}
                >
                  Edit
                </button>
                <button
                  className="food-remove-button"
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeFood(item._id)}
                >
                  ×
                </button>
              </div>
            </div>
          )
        })}
      </div>
      {editingItem && (
        <FoodEditModal
          key={editingItem._id}
          item={editingItem}
          url={url}
          onClose={() => setEditingItem(null)}
          onUpdated={(updatedItem) => {
            setList((current) => current.map((food) =>
              food._id === updatedItem._id ? updatedItem : food
            ))
          }}
        />
      )}
    </div>
  )
}

List.propTypes = {
  url: PropTypes.string.isRequired,
}

export default List
