import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { MAX_NOTE_LENGTH, MAX_QUANTITY } from '../context/cartReducer.ts'
import { isOnSale } from '../data/products.ts'
import { FREE_SHIPPING_THRESHOLD, SHIPPING_RATES } from '../data/store.ts'
import { useCart } from '../hooks/useCart.ts'
import type { CartLine as CartLineData } from '../types.ts'
import { useDialog } from '../hooks/useDialog.ts'
import { useProducts } from '../hooks/useProducts.ts'
import { formatPrice } from '../utils/formatPrice.ts'
import { formatOptions } from '../utils/variants.ts'
import { CloseIcon, PlusIcon, TrashIcon } from './Icons.tsx'
import ProductImage from './ProductImage.tsx'
import QuantityStepper from './QuantityStepper.tsx'
import './CartDrawer.css'

function CartDrawer() {
  const { lines, hasPendingItems, count, bagTotal, discount, subtotal, isOpen, closeCart } = useCart()
  const { status, retry } = useProducts()
  const panelRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useDialog({ isOpen, onClose: closeCart, panelRef, initialFocusRef: closeButtonRef })

  return (
    <div className={`cart-drawer${isOpen ? ' cart-drawer--open' : ''}`} inert={!isOpen} data-testid="cart-drawer">
      <div className="cart-drawer__backdrop" onClick={closeCart} />

      <aside ref={panelRef} className="cart-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
        <header className="cart-drawer__header">
          <h2 id="cart-drawer-title" className="cart-drawer__title">
            Your bag <span className="cart-drawer__count">({count})</span>
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="round-button round-button--dark"
            onClick={closeCart}
            aria-label="Close bag"
            data-testid="cart-close"
          >
            <CloseIcon />
          </button>
        </header>

        {hasPendingItems ? (
          <div className="cart-drawer__empty" aria-live="polite" data-testid="cart-pending">
            {status === 'error' ? (
              <>
                <p>We couldn't load your bag. Your items are still saved.</p>
                <button type="button" className="button" onClick={retry}>
                  Try again
                </button>
              </>
            ) : (
              <p>Loading your bag…</p>
            )}
          </div>
        ) : lines.length === 0 ? (
          <div className="cart-drawer__empty" data-testid="cart-empty">
            <p>Your bag is empty.</p>
            <button type="button" className="button" onClick={closeCart}>
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <div className="cart-drawer__body">
              <ShippingProgress subtotal={subtotal} />

              <div className="cart-drawer__columns" aria-hidden="true">
                <span>Product</span>
                <span>Total</span>
              </div>
              <ul className="cart-drawer__lines">
                {lines.map((line) => (
                  <CartLine key={line.key} line={line} />
                ))}
              </ul>

              <DiscountForm />

              <div className="cart-drawer__extras">
                <OrderNote />
                <details className="disclosure">
                  <summary className="disclosure__summary">
                    Estimate shipping <PlusIcon size={16} />
                  </summary>
                  <ul className="shipping-rates">
                    {SHIPPING_RATES.map((rate) => (
                      <li key={rate.id}>
                        <span>
                          {rate.label} <span className="shipping-rates__eta">· {rate.eta}</span>
                        </span>
                        <span>{formatPrice(rate.price)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="disclosure__hint">Standard shipping is free on orders over {formatPrice(FREE_SHIPPING_THRESHOLD)}.</p>
                </details>
              </div>
            </div>

            <footer className="cart-drawer__footer">
              <div className="cart-drawer__row">
                <span>Bag total</span>
                <span>{formatPrice(bagTotal)}</span>
              </div>
              {discount && discount.amount > 0 && (
                <div className="cart-drawer__row cart-drawer__row--discount">
                  <span>Discount ({discount.code})</span>
                  <span data-testid="cart-discount">−{formatPrice(discount.amount)}</span>
                </div>
              )}
              <div className="cart-drawer__subtotal">
                <span>Subtotal</span>
                <span data-testid="cart-subtotal">{formatPrice(subtotal)}</span>
              </div>
              <p className="cart-drawer__note">Taxes and shipping calculated at checkout</p>
              <div className="cart-drawer__actions">
                <Link to="/checkout" className="button" onClick={closeCart} data-testid="cart-checkout">
                  Checkout
                </Link>
                <button type="button" className="button button--outline" data-testid="cart-view-bag">
                  View bag
                </button>
              </div>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}

function ShippingProgress({ subtotal }: { subtotal: number }) {
  const remaining = FREE_SHIPPING_THRESHOLD - subtotal
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)

  return (
    <div className="shipping-progress" aria-live="polite">
      <p className="shipping-progress__text">
        {remaining > 0 ? `Spend ${formatPrice(remaining)} more to reach free shipping.` : "You've unlocked free shipping."}
      </p>
      <div className="shipping-progress__track" aria-hidden="true">
        <div className="shipping-progress__bar" style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}

function CartLine({ line }: { line: CartLineData }) {
  const { setQuantity, removeItem, closeCart } = useCart()
  const { key, product, color, size, quantity, stock } = line

  return (
    <li className="cart-line" data-testid={`cart-line-${key}`}>
      <div className="cart-line__media" aria-hidden="true">
        <ProductImage product={product} />
      </div>

      <div className="cart-line__info">
        <h3 className="cart-line__name">
          <Link to={`/products/${product.id}`} onClick={closeCart}>
            {product.name}
          </Link>
        </h3>
        <p className="cart-line__meta">{formatOptions(color, size)}</p>
        <p className="cart-line__unit">
          {formatPrice(product.price)}
          {isOnSale(product) && (
            <s className="cart-line__was">
              <span className="visually-hidden">Was </span>
              {formatPrice(product.compareAtPrice)}
            </s>
          )}
        </p>
        <div className="cart-line__controls">
          <QuantityStepper
            value={quantity}
            onChange={(next) => setQuantity(key, next)}
            max={Math.min(MAX_QUANTITY, stock)}
            label={`Quantity of ${product.name}`}
            testId={`cart-qty-${key}`}
          />
          <button
            type="button"
            className="cart-line__remove"
            onClick={() => removeItem(key)}
            aria-label={`Remove ${product.name} from bag`}
            data-testid={`cart-remove-${key}`}
          >
            <TrashIcon />
          </button>
        </div>
        {quantity === stock && stock < MAX_QUANTITY && (
          <p className="cart-line__meta" data-testid={`cart-stock-${key}`}>
            Only {stock} left
          </p>
        )}
      </div>

      <p className="cart-line__total">{formatPrice(product.price * quantity)}</p>
    </li>
  )
}

function DiscountForm() {
  const { discount, applyDiscount, removeDiscount } = useCart()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = applyDiscount(code)
    setError(result.ok ? '' : result.error)
    if (result.ok) setCode('')
  }

  return (
    <section className="discount" aria-labelledby="discount-title">
      <h3 id="discount-title" className="discount__title">
        Discount
      </h3>

      {discount ? (
        <div className="discount__applied" data-testid="discount-applied">
          <div>
            <p className="discount__code">{discount.code}</p>
            <p className="discount__description">
              {discount.shortfall > 0
                ? `Spend ${formatPrice(discount.shortfall)} more to use this code.`
                : discount.description}
            </p>
          </div>
          <button type="button" className="discount__remove" onClick={removeDiscount} aria-label={`Remove code ${discount.code}`}>
            <CloseIcon size={18} />
          </button>
        </div>
      ) : (
        <form className="discount__form" onSubmit={onSubmit} noValidate>
          <label htmlFor="discount-code" className="visually-hidden">
            Discount code
          </label>
          <input
            id="discount-code"
            className="discount__input"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="Enter discount code"
            autoComplete="off"
            aria-invalid={Boolean(error)}
            aria-describedby="discount-message"
            data-testid="discount-input"
          />
          <button type="submit" className="button discount__apply" data-testid="discount-apply">
            Apply
          </button>
        </form>
      )}

      <p id="discount-message" className={`discount__message${error ? ' discount__message--error' : ''}`} aria-live="polite">
        {error || (!discount && 'Try WELCOME10 or SUMMER25.')}
      </p>
    </section>
  )
}

function OrderNote() {
  const { note, setNote } = useCart()

  return (
    <details className="disclosure">
      <summary className="disclosure__summary">
        Order note {note && <span className="disclosure__badge">Added</span>} <PlusIcon size={16} />
      </summary>
      <label htmlFor="order-note" className="visually-hidden">
        Order note
      </label>
      <textarea
        id="order-note"
        className="disclosure__textarea"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={MAX_NOTE_LENGTH}
        rows={3}
        placeholder="Gift message or delivery instructions"
        data-testid="order-note"
      />
    </details>
  )
}

export default CartDrawer
