import { useCallback, useState } from 'react'
import { useCart } from '../hooks/useCart.js'
import { BagIcon, EyeIcon } from './Icons.jsx'
import ProductBadges from './ProductBadges.jsx'
import ProductPrice from './ProductPrice.jsx'
import QuickView from './QuickView.jsx'
import Swatches from './Swatches.jsx'
import './ProductCard.css'

function ProductCard({ product }) {
  const { id, name, emoji, colors, inStock } = product
  const [colorIndex, setColorIndex] = useState(0)
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
  const { addItem } = useCart()

  // Stable so useDialog inside QuickView doesn't re-run on every render.
  const closeQuickView = useCallback(() => setIsQuickViewOpen(false), [])

  return (
    <article className="product-card" data-testid={`product-card-${id}`}>
      <div className="product-card__media">
        <ProductBadges product={product} />
        <span className="product-card__emoji" aria-hidden="true">
          {emoji}
        </span>

        <div className="product-card__actions">
          <button
            type="button"
            className="round-button round-button--light"
            onClick={() => setIsQuickViewOpen(true)}
            aria-label={`Quick view ${name}`}
            data-testid={`quick-view-${id}`}
          >
            <EyeIcon />
          </button>
          {inStock && (
            <button
              type="button"
              className="round-button round-button--accent"
              onClick={() => addItem(id, colors[colorIndex].name)}
              aria-label={`Add ${name} in ${colors[colorIndex].name} to bag`}
              data-testid={`add-to-bag-${id}`}
            >
              <BagIcon />
            </button>
          )}
        </div>
      </div>

      <div className="product-card__info">
        <h3 className="product-card__name">{name}</h3>
        <ProductPrice product={product} />
      </div>

      {colors.length > 1 && <Swatches colors={colors} selectedIndex={colorIndex} onSelect={setColorIndex} />}

      {isQuickViewOpen && (
        <QuickView product={product} initialColorIndex={colorIndex} onClose={closeQuickView} />
      )}
    </article>
  )
}

export default ProductCard
