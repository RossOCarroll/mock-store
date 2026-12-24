import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import AuthForm from '../components/AuthForm.tsx'
import Field from '../components/Field.tsx'
import { releaseCheckout, startCheckout } from '../data/orders.ts'
import { clearPendingCheckout, readPendingCheckout, savePendingCheckout } from '../data/pendingCheckout.ts'
import { getShippingPrice, SHIPPING_RATES } from '../data/store.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useCart } from '../hooks/useCart.ts'
import { useProducts } from '../hooks/useProducts.ts'
import type { Address } from '../types.ts'
import { formatPrice } from '../utils/formatPrice.ts'
import { getErrorMessage } from '../utils/getErrorMessage.ts'
import { formatOptions } from '../utils/variants.ts'
import './CheckoutPage.css'

const EMPTY_ADDRESS: Address = { fullName: '', line1: '', line2: '', city: '', region: '', postalCode: '', country: '' }

const ADDRESS_FIELDS: { name: keyof Address; label: string; autoComplete: string; isOptional?: boolean }[] = [
  { name: 'fullName', label: 'Full name', autoComplete: 'name' },
  { name: 'line1', label: 'Address', autoComplete: 'address-line1' },
  { name: 'line2', label: 'Apartment, suite, etc.', autoComplete: 'address-line2', isOptional: true },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'region', label: 'State / region', autoComplete: 'address-level1' },
  { name: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
  { name: 'country', label: 'Country', autoComplete: 'country-name' },
]

function CheckoutPage() {
  const { user, isLoading } = useAuth()
  const { status, retry, refresh } = useProducts()
  const { lines, note, hasPendingItems, bagTotal, discount, subtotal } = useCart()
  const navigate = useNavigate()
  // Filled in when coming back from Stripe without having paid.
  const [address, setAddress] = useState(() => readPendingCheckout()?.address ?? EMPTY_ADDRESS)
  const [shippingMethod, setShippingMethod] = useState(() => readPendingCheckout()?.shippingMethod ?? SHIPPING_RATES[0].id)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [isReleasing, setIsReleasing] = useState(() => readPendingCheckout() !== null)
  const userId = user?.id

  // Back from Stripe, by its back link or the browser's back button: free the stock the unpaid order holds,
  // or this customer could see their own items as sold out.
  useEffect(() => {
    if (!userId) return
    let isStale = false

    const release = async () => {
      if (!readPendingCheckout()) return
      try {
        const paidOrderId = await releaseCheckout()
        clearPendingCheckout()
        if (paidOrderId) {
          if (!isStale) await navigate(`/account?order=${paidOrderId}`, { replace: true })
          return
        }
        await refresh()
      } catch (cause) {
        // Starting a new payment releases the old order too, and otherwise it expires.
        console.error(cause)
      }
      if (isStale) return
      setIsReleasing(false)
      setIsBusy(false)
    }
    release()

    // The back button can bring this page back exactly as it was left, without running it again.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) release()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => {
      isStale = true
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [userId, navigate, refresh])

  const shipping = getShippingPrice(shippingMethod, subtotal)
  const total = subtotal + shipping

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsBusy(true)
    try {
      const url = await startCheckout({
        lines,
        address,
        shippingMethod,
        discountCode: discount?.code ?? null,
        note,
        expectedTotal: total,
      })
      savePendingCheckout({ address, shippingMethod })
      // The bag is kept until the payment is confirmed (see PaymentResult).
      window.location.assign(url)
    } catch (cause) {
      setError(getErrorMessage(cause))
      setIsBusy(false)
      // Stock or prices have probably changed.
      refresh().catch((reason: unknown) => console.error(reason))
    }
  }

  let content
  if (status === 'error') {
    content = (
      <div role="alert">
        <p>We couldn't load your bag. Your items are still saved.</p>
        <button type="button" className="button" onClick={retry}>
          Try again
        </button>
      </div>
    )
  } else if (isLoading || hasPendingItems || (user && isReleasing)) {
    content = <p role="status">Loading…</p>
  } else if (lines.length === 0) {
    content = (
      <>
        <p>Your bag is empty.</p>
        <Link to="/#shop" className="button">
          Continue shopping
        </Link>
      </>
    )
  } else {
    content = (
      <div className="checkout">
        {user ? (
          <form className="checkout__form" onSubmit={onSubmit} data-testid="checkout-form">
            <h2 className="page__heading">Shipping address</h2>
            <div className="checkout__fields">
              {ADDRESS_FIELDS.map(({ name, label, autoComplete, isOptional }) => (
                <Field
                  key={name}
                  label={label}
                  autoComplete={autoComplete}
                  required={!isOptional}
                  maxLength={150}
                  value={address[name]}
                  onChange={(event) => setAddress({ ...address, [name]: event.target.value })}
                  data-testid={`checkout-${name}`}
                />
              ))}
            </div>

            <fieldset className="checkout__shipping">
              <legend className="page__heading">Shipping method</legend>
              {SHIPPING_RATES.map((rate) => {
                const price = getShippingPrice(rate.id, subtotal)
                return (
                  <label key={rate.id} className="checkout__rate">
                    <input
                      type="radio"
                      name="shipping"
                      checked={shippingMethod === rate.id}
                      onChange={() => setShippingMethod(rate.id)}
                      data-testid={`shipping-${rate.id}`}
                    />
                    <span>
                      {rate.label} · {rate.eta}
                    </span>
                    <span>{price === 0 ? 'Free' : formatPrice(price)}</span>
                  </label>
                )
              })}
            </fieldset>

            <p className="form-hint">This is a demo store, so nothing is charged or shipped. On the next page, pay with the test card 4242 4242 4242 4242, any future date and any CVC. Don't enter a real card.</p>
            {error && (
              <p className="form-error" role="alert" data-testid="checkout-error">
                {error}
              </p>
            )}
            <button type="submit" className="button" disabled={isBusy} data-testid="place-order">
              {isBusy ? 'Opening payment…' : 'Continue to payment'}
            </button>
          </form>
        ) : (
          <section>
            <h2 className="page__heading">Log in to check out</h2>
            <AuthForm />
          </section>
        )}

        <aside className="checkout__summary" aria-label="Order summary">
          <h2 className="page__heading">Your order</h2>
          <ul>
            {lines.map((line) => (
              <li key={line.key}>
                <span>
                  {line.quantity} × {line.product.name} ({formatOptions(line.color, line.size)})
                </span>
                <span>{formatPrice(line.product.price * line.quantity)}</span>
              </li>
            ))}
            <li className="checkout__divider">
              <span>Bag total</span>
              <span>{formatPrice(bagTotal)}</span>
            </li>
            {discount && discount.amount > 0 && (
              <li>
                <span>Discount ({discount.code})</span>
                <span>−{formatPrice(discount.amount)}</span>
              </li>
            )}
            <li>
              <span>Shipping</span>
              <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
            </li>
            <li className="checkout__total">
              <span>Total</span>
              <span data-testid="checkout-total">{formatPrice(total)}</span>
            </li>
          </ul>
        </aside>
      </div>
    )
  }

  return (
    <main className="container page">
      <h1 className="page__title">Checkout</h1>
      {content}
    </main>
  )
}

export default CheckoutPage
