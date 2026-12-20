import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MAX_QUANTITY } from '../context/cartReducer.js'
import { useCart } from '../hooks/useCart.js'
import { useDialog } from '../hooks/useDialog.js'
import { CloseIcon } from './Icons.jsx'
import ProductBadges from './ProductBadges.jsx'
import ProductImage from './ProductImage.jsx'
import ProductPrice from './ProductPrice.jsx'
import QuantityStepper from './QuantityStepper.jsx'
import Swatches from './Swatches.jsx'
import './QuickView.css'

// Product details in a modal, opened from a card's eye button. Mounted only while open.
function QuickView({ product, initialColorIndex = 0, onClose }) {
  const { id, name, category, description, colors, inStock } = product
  const [colorIndex, setColorIndex] = useState(initialColorIndex)
  const [quantity, setQuantity] = useState(1)
  const { addItem } = useCart()
  const panelRef = useRef(null)
  const closeButtonRef = useRef(null)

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

          {inStock && (
            <div className="quick-view__field">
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
    </div>,
    document.body,
  )
}

export default QuickView
