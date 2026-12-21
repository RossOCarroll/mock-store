import type { Product } from '../types.ts'
import './ProductImage.css'

// Fills its (position: relative) container with the product photo, or shows the emoji
// placeholder for products that have no `image` yet.
interface ProductImageProps {
  product: Pick<Product, 'image' | 'emoji'>
  /** Empty (decorative) by default, for places where the product name is shown next to it. */
  alt?: string
  loading?: 'lazy' | 'eager'
}

function ProductImage({ product, alt = '', loading = 'lazy' }: ProductImageProps) {
  if (!product.image) {
    return (
      <span className="product-image product-image--emoji" aria-hidden="true">
        {product.emoji}
      </span>
    )
  }

  return (
    <img
      className="product-image"
      src={product.image}
      alt={alt}
      loading={loading}
      decoding="async"
      width="1024"
      height="1024"
    />
  )
}

export default ProductImage
