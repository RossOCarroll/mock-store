import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import AuthForm from '../components/AuthForm.tsx'
import OrderList from '../components/OrderList.tsx'
import { useAuth } from '../hooks/useAuth.ts'
import { getErrorMessage } from '../utils/getErrorMessage.ts'

function AccountPage() {
  const { user, isLoading, isAdmin, signOut } = useAuth()
  const location = useLocation()
  const [error, setError] = useState('')
  // Set by CheckoutPage when it sends the customer here.
  const hasJustOrdered = Boolean((location.state as { hasJustOrdered?: boolean } | null)?.hasJustOrdered)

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
      {hasJustOrdered && (
        <p className="page__notice" role="status" data-testid="order-confirmation">
          Thank you! Your order has been placed.
        </p>
      )}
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
      <OrderList key={user.id} userId={user.id} emptyMessage="You haven't placed any orders yet." />
    </main>
  )
}

export default AccountPage
