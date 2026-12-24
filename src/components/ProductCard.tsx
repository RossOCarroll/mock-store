import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { useCart } from '../hooks/useCart.ts'
import type { Product } from '../types.ts'
import { getStock, hasSizes, ONE_SIZE } from '../utils/variants.ts'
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
  const color = colors[colorIndex].name
  // Only a product without sizes can be added straight away. Otherwise the button opens the size choice.
  const needsSize = hasSizes(product)

  // Stable so useDialog inside QuickView doesn't re-run on every render.
  const closeQuickView = useCallback(() => setIsQuickViewOpen(false), [])

  return (
    <article className="product-card" data-testid={`product-card-${id}`}>
      <div className="product-card__media">
        {/* The name below links to the same page, so this one is skipped by keyboards and screen readers. */}
        <Link to={`/products/${id}`} tabIndex={-1} aria-hidden="true">
          <ProductImage product={product} alt={name} />
        </Link>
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
          {inStock && (needsSize || getStock(product, color) > 0) && (
            <button
              type="button"
              className="round-button round-button--accent"
              onClick={() => (needsSize ? setIsQuickViewOpen(true) : addItem(id, color, ONE_SIZE))}
              aria-label={needsSize ? `Choose a size of ${name}` : `Add ${name} in ${color} to bag`}
              data-testid={`add-to-bag-${id}`}
            >
              <BagIcon />
            </button>
          )}
        </div>
      </div>

      <div className="product-card__info">
        <h3 className="product-card__name">
          <Link to={`/products/${id}`} data-testid={`product-link-${id}`}>
            {name}
          </Link>
        </h3>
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
