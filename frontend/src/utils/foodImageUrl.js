export const foodImageUrl = (image, apiUrl) => {
    if (!image) return ''
    return /^https?:\/\//i.test(image) ? image : `${apiUrl}/images/${image}`
}
