import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import AuthForm from '../components/AuthForm.tsx'
import OrderList from '../components/OrderList.tsx'
import PaymentResult from '../components/PaymentResult.tsx'
import { useAuth } from '../hooks/useAuth.ts'
import { getErrorMessage } from '../utils/getErrorMessage.ts'

function AccountPage() {
  const { user, isLoading, isAdmin, signOut } = useAuth()
  const [params, setParams] = useSearchParams()
  const [error, setError] = useState('')
  // Stripe sends the customer back to /account?order={id}. It's kept here because it's removed from the URL
  // once paid, so that refreshing the page later doesn't empty a new bag.
  const [returnedOrderId] = useState(() => params.get('order'))
  const [isPaid, setIsPaid] = useState(false)
  const onPaid = useCallback(() => {
    setIsPaid(true)
    setParams({}, { replace: true })
  }, [setParams])

  if (isLoading) {
    return (
      <main className="container page">
        <p role="status">Loading…</p>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="container page">
        <h1 className="page__title">Your account</h1>
        <p className="page__intro">Log in to see your orders and keep your bag on every device.</p>
        <AuthForm />
      </main>
    )
  }

  return (
    <main className="container page">
      <h1 className="page__title">Your account</h1>
      {returnedOrderId && <PaymentResult orderId={returnedOrderId} onPaid={onPaid} />}
      <div className="page__bar">
        <p data-testid="account-email">Logged in as {user.email}</p>
        <div className="page__actions">
          {isAdmin && (
            <Link to="/admin" className="text-button" data-testid="account-admin">
              Manage store
            </Link>
          )}
          <button
            type="button"
            className="text-button"
            onClick={() => signOut().catch((cause: unknown) => setError(getErrorMessage(cause)))}
            data-testid="account-logout"
          >
            Log out
          </button>
        </div>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <h2 className="page__heading">Orders</h2>
      {/* The key reloads the list for another customer, or once a payment is confirmed. */}
      <OrderList key={`${user.id}:${isPaid}`} userId={user.id} emptyMessage="You haven't placed any orders yet." />
    </main>
  )
}

export default AccountPage
