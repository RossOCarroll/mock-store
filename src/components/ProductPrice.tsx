import { isOnSale } from '../data/products.js'
import { formatPrice } from '../utils/formatPrice.js'
import './ProductPrice.css'

// Price with the original crossed out when on sale. `size="large"` for the quick view.
function ProductPrice({ product, size }) {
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
