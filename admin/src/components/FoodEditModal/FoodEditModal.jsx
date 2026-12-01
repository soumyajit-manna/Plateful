import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { toast } from 'react-toastify'
import adminApi from '../../utils/adminApi'
import './FoodEditModal.css'

const categories = [
  'Salad',
  'Rolls',
  'Deserts',
  'Sandwich',
  'Cake',
  'Pure Veg',
  'Pasta',
  'Noodles',
  'Biryani',
  'Combo',
  'Chicken',
  'Ice Cream',
  'Pizza',
]

const FoodEditModal = ({ item, url, onClose, onUpdated }) => {
  const dialogRef = useRef(null)
  const [data, setData] = useState({
    name: item.name,
    description: item.description,
    price: String(item.price),
    category: item.category,
  })
  const [image, setImage] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  useEffect(() => {
    if (!image) {
      setPreviewUrl('')
      return undefined
    }

    const objectUrl = URL.createObjectURL(image)
    setPreviewUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [image])

  const onChangeHandler = (event) => {
    const { name, value } = event.target
    setData((current) => ({ ...current, [name]: value }))
  }

  const submitUpdate = async (event) => {
    event.preventDefault()
    if (isSaving) return

    const formData = new FormData()
    formData.append('id', item._id)
    formData.append('name', data.name)
    formData.append('description', data.description)
    formData.append('price', data.price)
    formData.append('category', data.category)
    if (image) {
      formData.append('image', image)
    }

    setIsSaving(true)
    try {
      const response = await adminApi.patch(`${url}/api/food/update`, formData)
      if (!response.data.success) {
        toast.error(response.data.message || 'Could not update menu item.')
        return
      }

      onUpdated(response.data.data)
      toast.success(response.data.message)
      dialogRef.current?.close()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update menu item.')
    } finally {
      setIsSaving(false)
    }
  }

  const currentImage = /^https?:\/\//i.test(item.image)
    ? item.image
    : `${url}/images/${item.image}`

  return (
    <dialog
      ref={dialogRef}
      className="food-edit-modal"
      aria-labelledby="food-edit-title"
      onClose={onClose}
    >
      <form className="food-edit-form" onSubmit={submitUpdate}>
        <div className="food-edit-heading">
          <div>
            <p className="food-edit-eyebrow">MENU MANAGEMENT</p>
            <h2 id="food-edit-title">Edit food item</h2>
          </div>
          <button
            className="food-edit-close"
            type="button"
            aria-label="Close edit form"
            onClick={() => dialogRef.current?.close()}
          >
            ×
          </button>
        </div>

        <div className="food-edit-image-row">
          <img src={previewUrl || currentImage} alt="" />
          <label htmlFor={`food-edit-image-${item._id}`}>
            Change image
            <input
              id={`food-edit-image-${item._id}`}
              type="file"
              accept="image/*"
              onChange={(event) => setImage(event.target.files?.[0] || null)}
            />
          </label>
        </div>

        <label className="food-edit-field">
          <span>Name</span>
          <input
            name="name"
            value={data.name}
            onChange={onChangeHandler}
            maxLength={120}
            required
          />
        </label>

        <label className="food-edit-field">
          <span>Description</span>
          <textarea
            name="description"
            value={data.description}
            onChange={onChangeHandler}
            rows={4}
            required
          />
        </label>

        <div className="food-edit-row">
          <label className="food-edit-field">
            <span>Category</span>
            <select
              name="category"
              value={data.category}
              onChange={onChangeHandler}
              required
            >
              {!categories.includes(data.category) && (
                <option value={data.category}>{data.category}</option>
              )}
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          <label className="food-edit-field">
            <span>Price (₹)</span>
            <input
              name="price"
              type="number"
              min="0.01"
              step="0.01"
              value={data.price}
              onChange={onChangeHandler}
              required
            />
          </label>
        </div>

        <div className="food-edit-actions">
          <button
            className="food-edit-cancel"
            type="button"
            disabled={isSaving}
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button className="food-edit-save" type="submit" disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

FoodEditModal.propTypes = {
  item: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    category: PropTypes.string.isRequired,
    image: PropTypes.string.isRequired,
  }).isRequired,
  url: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
  onUpdated: PropTypes.func.isRequired,
}

export default FoodEditModal
