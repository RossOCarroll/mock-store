import { useCallback, useState } from 'react'
import { useCart } from '../hooks/useCart.ts'
import type { Product } from '../types.ts'
import { BagIcon, EyeIcon } from './Icons.tsx'
import ProductBadges from './ProductBadges.tsx'
import ProductImage from './ProductImage.tsx'
import ProductPrice from './ProductPrice.tsx'
import QuickView from './QuickView.tsx'
import Swatches from './Swatches.tsx'
import './ProductCard.css'

function ProductCard({ product }: { product: Product }) {
  const { id, name, colors, inStock } = product
  const [colorIndex, setColorIndex] = useState(0)
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
  const { addItem } = useCart()

  // Stable so useDialog inside QuickView doesn't re-run on every render.
  const closeQuickView = useCallback(() => setIsQuickViewOpen(false), [])

  return (
    <article className="product-card" data-testid={`product-card-${id}`}>
      <div className="product-card__media">
        <ProductImage product={product} alt={name} />
        <ProductBadges product={product} />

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
