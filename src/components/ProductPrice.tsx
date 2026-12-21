import { isOnSale } from '../data/products.ts'
import type { Product } from '../types.ts'
import { formatPrice } from '../utils/formatPrice.ts'
import './ProductPrice.css'

// Price with the original crossed out when on sale. `size="large"` for the quick view.
interface ProductPriceProps {
  product: Product
  size?: 'large'
}

function ProductPrice({ product, size }: ProductPriceProps) {
  return (
    <p className={`price${size === 'large' ? ' price--large' : ''}`}>
      <span className="price__current">{formatPrice(product.price)}</span>
      {isOnSale(product) && (
        <s className="price__was">
          <span className="visually-hidden">Was </span>
          {formatPrice(product.compareAtPrice)}
        </s>
      )}
    </p>
  )
}

export default ProductPrice
