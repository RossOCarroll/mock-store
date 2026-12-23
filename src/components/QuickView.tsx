import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MAX_QUANTITY } from '../context/cartReducer.ts'
import { useCart } from '../hooks/useCart.ts'
import { useDialog } from '../hooks/useDialog.ts'
import type { Product } from '../types.ts'
import { getSizes, getStock, hasSizes, ONE_SIZE } from '../utils/variants.ts'
import { CloseIcon } from './Icons.tsx'
import ProductBadges from './ProductBadges.tsx'
import ProductImage from './ProductImage.tsx'
import ProductPrice from './ProductPrice.tsx'
import QuantityStepper from './QuantityStepper.tsx'
import SizePicker from './SizePicker.tsx'
import Swatches from './Swatches.tsx'
import './QuickView.css'

const LOW_STOCK = 3

// Product details in a modal, opened from a card's eye button. Mounted only while open.
interface QuickViewProps {
  product: Product
  initialColorIndex?: number
  /** Must be stable (see useDialog). */
  onClose: () => void
}

function QuickView({ product, initialColorIndex = 0, onClose }: QuickViewProps) {
  const { id, name, category, description, colors } = product
  const [colorIndex, setColorIndex] = useState(initialColorIndex)
  const [chosenSize, setChosenSize] = useState<string | null>(null)
  const [chosenQuantity, setQuantity] = useState(1)
  const [isSizeMissing, setIsSizeMissing] = useState(false)
  const { addItem } = useCart()
  const panelRef = useRef<HTMLDivElement>(null)
  const sizeFieldRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const color = colors[colorIndex].name
  const needsSize = hasSizes(product)
  const isColorInStock = getStock(product, color) > 0
  // A chosen size stays chosen when switching color, unless it's sold out in the new one.
  const size = !needsSize ? ONE_SIZE : chosenSize && getStock(product, color, chosenSize) > 0 ? chosenSize : null
  const stock = size ? getStock(product, color, size) : MAX_QUANTITY
  const maxQuantity = Math.min(MAX_QUANTITY, stock)
  const quantity = Math.min(chosenQuantity, maxQuantity)

  useDialog({ isOpen: true, onClose, panelRef, initialFocusRef: closeButtonRef })

  const addToBag = () => {
    if (!size) {
      setIsSizeMissing(true)
      sizeFieldRef.current?.scrollIntoView({ block: 'center' })
      return
    }
    onClose()
    addItem(id, color, size, quantity)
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
                Color: <span>{color}</span>
              </p>
              <Swatches colors={colors} selectedIndex={colorIndex} onSelect={setColorIndex} size="large" />
            </div>

            {needsSize && (
              <div className="quick-view__field" ref={sizeFieldRef}>
                <p className="quick-view__label">Size{size && <span>: {size}</span>}</p>
                <SizePicker
                  sizes={getSizes(product).map((option) => ({ size: option, isAvailable: getStock(product, color, option) > 0 }))}
                  selected={size}
                  onSelect={setChosenSize}
                />
              </div>
            )}
            <p className="quick-view__stock" aria-live="polite" data-testid="quick-view-stock">
              {isSizeMissing && !size && isColorInStock
                ? 'Choose a size first.'
                : size && stock > 0 && stock <= LOW_STOCK && `Only ${stock} left`}
            </p>

            <div className="quick-view__actions">
              {isColorInStock && (
                <div className="quick-view__field quick-view__quantity">
                  <p className="quick-view__label">Quantity</p>
                  <QuantityStepper value={quantity} onChange={setQuantity} max={maxQuantity} label={`Quantity of ${name}`} />
                </div>
              )}

              <button
                type="button"
                className="button quick-view__add"
                onClick={addToBag}
                disabled={!isColorInStock}
                data-testid="quick-view-add"
              >
                {isColorInStock ? 'Add to bag' : 'Sold out'}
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
