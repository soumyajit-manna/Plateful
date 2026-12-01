import { useCallback, useEffect, useState } from 'react'
import './List.css'
import { toast } from 'react-toastify';
import PropTypes from 'prop-types'
import adminApi from '../../utils/adminApi'

const List = ({ url }) => {

  const [list, setList] = useState([]);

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
              <p className='cursor' onClick={() => removeFood(item._id)}>x</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

List.propTypes = {
  url: PropTypes.string.isRequired,
}

export default List
