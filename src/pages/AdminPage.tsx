import { useState } from 'react'
import { Link } from 'react-router'
import AdminProducts from '../components/AdminProducts.tsx'
import OrderList from '../components/OrderList.tsx'
import OrderStatusSelect from '../components/OrderStatusSelect.tsx'
import { useAuth } from '../hooks/useAuth.ts'

const VIEWS = [
  { id: 'products', label: 'Products' },
  { id: 'orders', label: 'Orders' },
] as const

function AdminPage() {
  const { isAdmin, isAdminLoading } = useAuth()
  const [view, setView] = useState<(typeof VIEWS)[number]['id']>('products')

  if (isAdminLoading) {
    return (
      <main className="container page">
        <p role="status">Loading…</p>
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="container page" data-testid="admin-denied">
        <h1 className="page__title">Admins only</h1>
        <p className="page__intro">Log in with an admin account to manage the store.</p>
        <Link to="/account" className="button">
          Go to your account
        </Link>
      </main>
    )
  }

  return (
    <main className="container page">
      <h1 className="page__title">Manage store</h1>
      <div className="page__actions">
        {VIEWS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`button${view === id ? '' : ' button--outline'}`}
            aria-pressed={view === id}
            onClick={() => setView(id)}
            data-testid={`admin-view-${id}`}
          >
            {label}
          </button>
        ))}
      </div>
      {view === 'products' ? (
        <AdminProducts />
      ) : (
        <section>
          <h2 className="page__heading">Orders</h2>
          <OrderList emptyMessage="No orders yet." renderStatus={(order) => <OrderStatusSelect order={order} />} />
        </section>
      )}
    </main>
  )
}

export default AdminPage
