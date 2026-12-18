import { useState } from 'react'
import { isOnSale } from '../data/products.js'
import { formatPrice } from '../utils/formatPrice.js'
import './ProductCard.css'

function ProductCard({ product }) {
  const { id, name, price, compareAtPrice, emoji, colors, isNew, inStock } = product
  const [colorIndex, setColorIndex] = useState(0)
  const onSale = isOnSale(product)

  return (
    <article className="product-card" data-testid={`product-card-${id}`}>
      <div className="product-card__media">
        <div className="product-card__badges">
          {isNew && <span className="product-card__badge">New</span>}
          {onSale && <span className="product-card__badge product-card__badge--sale">Sale</span>}
          {!inStock && <span className="product-card__badge product-card__badge--muted">Sold out</span>}
        </div>
        <span className="product-card__emoji" aria-hidden="true">
          {emoji}
        </span>
      </div>

      <div className="product-card__info">
        <h3 className="product-card__name">{name}</h3>
        <p className="product-card__price">
          {onSale ? (
            <>
              <span className="product-card__price-sale">{formatPrice(price)}</span>
              <s className="product-card__price-was">
                <span className="visually-hidden">Was </span>
                {formatPrice(compareAtPrice)}
              </s>
            </>
          ) : (
            formatPrice(price)
          )}
        </p>
      </div>

      {colors.length > 1 && (
        <div className="product-card__swatches" role="group" aria-label="Color">
          {colors.map((c, i) => (
            <button
              key={c.name}
              type="button"
              className={`product-card__swatch${i === colorIndex ? ' product-card__swatch--active' : ''}`}
              style={{ '--swatch': c.hex }}
              aria-label={c.name}
              aria-pressed={i === colorIndex}
              title={c.name}
              onClick={() => setColorIndex(i)}
            />
          ))}
        </div>
      )}

      <button
        type="button"
        className="button button--outline product-card__add"
        disabled={!inStock}
        data-testid={`add-to-bag-${id}`}
      >
        {inStock ? 'Add to bag' : 'Sold out'}
      </button>
    </article>
  )
}

export default ProductCard
