import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { useDialog } from '../hooks/useDialog.ts'
import type { Product } from '../types.ts'
import { CloseIcon } from './Icons.tsx'
import ProductBadges from './ProductBadges.tsx'
import ProductImage from './ProductImage.tsx'
import ProductPurchase from './ProductPurchase.tsx'
import './QuickView.css'

// Product details in a modal, opened from a card's eye button. Mounted only while open.
interface QuickViewProps {
  product: Product
  initialColorIndex?: number
  /** Must be stable (see useDialog). */
  onClose: () => void
}

function QuickView({ product, initialColorIndex, onClose }: QuickViewProps) {
  const { id, name } = product
  const panelRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useDialog({ isOpen: true, onClose, panelRef, initialFocusRef: closeButtonRef })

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
            <ProductPurchase
              product={product}
              initialColorIndex={initialColorIndex}
              heading={
                <h2 id={`quick-view-title-${id}`} className="purchase__name">
                  {name}
                </h2>
              }
              onAdd={onClose}
            >
              <Link to={`/products/${id}`} className="text-button" onClick={onClose} data-testid="quick-view-details">
                View full details
              </Link>
            </ProductPurchase>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default QuickView
