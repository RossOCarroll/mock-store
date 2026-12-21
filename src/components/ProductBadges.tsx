import { isOnSale } from '../data/products.ts'
import type { Product } from '../types.ts'
import './ProductBadges.css'

function ProductBadges({ product }: { product: Product }) {
  return (
    <div className="badges">
      {product.isNew && <span className="badges__badge">New</span>}
      {isOnSale(product) && <span className="badges__badge badges__badge--sale">Sale</span>}
      {!product.inStock && <span className="badges__badge badges__badge--muted">Sold out</span>}
    </div>
  )
}

export default ProductBadges
