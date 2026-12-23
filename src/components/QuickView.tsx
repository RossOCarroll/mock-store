import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MAX_QUANTITY } from '../context/cartReducer.ts'
import { useCart } from '../hooks/useCart.ts'
import { useDialog } from '../hooks/useDialog.ts'
import type { Product } from '../types.ts'
import { CloseIcon } from './Icons.tsx'
import ProductBadges from './ProductBadges.tsx'
import ProductImage from './ProductImage.tsx'
import ProductPrice from './ProductPrice.tsx'
import QuantityStepper from './QuantityStepper.tsx'
import Swatches from './Swatches.tsx'
import './QuickView.css'

// Product details in a modal, opened from a card's eye button. Mounted only while open.
interface QuickViewProps {
  product: Product
  initialColorIndex?: number
  /** Must be stable (see useDialog). */
  onClose: () => void
}

function QuickView({ product, initialColorIndex = 0, onClose }: QuickViewProps) {
  const { id, name, category, description, colors, inStock } = product
  const [colorIndex, setColorIndex] = useState(initialColorIndex)
  const [quantity, setQuantity] = useState(1)
  const { addItem } = useCart()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useDialog({ isOpen: true, onClose, panelRef, initialFocusRef: closeButtonRef })

  const addToBag = () => {
    onClose()
    addItem(id, colors[colorIndex].name, quantity)
  }

  return createPortal(
    <div className="quick-view" data-testid="quick-view">
      <div className="quick-view__backdrop" onClick={onClose} />

      <div
        ref={panelRef}
        className="quick-view__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`quick-view-title-${id}`}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="round-button round-button--dark quick-view__close"
          onClick={onClose}
          aria-label="Close quick view"
        >
          <CloseIcon />
        </button>

        <div className="quick-view__body">
          <div className="quick-view__media">
            <ProductImage product={product} alt={name} loading="eager" />
            <ProductBadges product={product} />
          </div>

          <div className="quick-view__info">
            <p className="quick-view__category">{category}</p>
            <h2 id={`quick-view-title-${id}`} className="quick-view__name">
              {name}
            </h2>
            <ProductPrice product={product} size="large" />
            <p className="quick-view__description">{description}</p>

            <div className="quick-view__field">
              <p className="quick-view__label">
                Color: <span>{colors[colorIndex].name}</span>
              </p>
              <Swatches colors={colors} selectedIndex={colorIndex} onSelect={setColorIndex} size="large" />
            </div>

            <div className="quick-view__actions">
              {inStock && (
                <div className="quick-view__field quick-view__quantity">
                  <p className="quick-view__label">Quantity</p>
                  <QuantityStepper value={quantity} onChange={setQuantity} max={MAX_QUANTITY} label={`Quantity of ${name}`} />
                </div>
              )}

              <button
                type="button"
                className="button quick-view__add"
                onClick={addToBag}
                disabled={!inStock}
                data-testid="quick-view-add"
              >
                {inStock ? 'Add to bag' : 'Sold out'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default QuickView
