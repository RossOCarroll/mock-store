import { useState } from 'react'
import { deleteProduct } from '../data/products.ts'
import { useProducts } from '../hooks/useProducts.ts'
import type { Product } from '../types.ts'
import { getErrorMessage } from '../utils/getErrorMessage.ts'
import ProductForm from './ProductForm.tsx'
import ProductImage from './ProductImage.tsx'
import ProductPrice from './ProductPrice.tsx'
import './AdminProducts.css'

function AdminProducts() {
  const { products, status, refresh, retry } = useProducts()
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Load the latest stock first, since orders may have come in since the page opened.
  const startEditing = async (product: Product) => {
    setError('')
    try {
      const latest = (await refresh()).find((p) => p.id === product.id)
      if (latest) setEditing(latest)
      else setError(`"${product.name}" no longer exists.`)
    } catch (cause) {
      setError(getErrorMessage(cause))
    }
  }

  const onDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This can't be undone.`)) return
    setError('')
    setDeletingId(product.id)
    try {
      await deleteProduct(product)
      await refresh()
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setDeletingId(null)
    }
  }

  if (editing) {
    return (
      <ProductForm
        product={editing === 'new' ? null : editing}
        categories={[...new Set(products.map((p) => p.category))]}
        onSaved={async () => {
          await refresh()
          setEditing(null)
        }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <section>
      <div className="page__bar">
        <h2 className="page__heading">Products</h2>
        <button type="button" className="button" onClick={() => setEditing('new')} data-testid="admin-add-product">
          Add product
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert" data-testid="admin-products-error">
          {error}
        </p>
      )}
      {status === 'loading' && <p role="status">Loading products…</p>}
      {status === 'error' && (
        <div role="alert">
          <p>We couldn't load the products.</p>
          <button type="button" className="button" onClick={retry}>
            Try again
          </button>
        </div>
      )}
      <ul className="admin-products">
        {products.map((product) => (
          <li key={product.id} className="admin-product" data-testid={`admin-product-${product.id}`}>
            <span className="admin-product__thumb">
              <ProductImage product={product} />
            </span>
            <div className="admin-product__info">
              <p className="admin-product__name">{product.name}</p>
              <p className="form-hint">
                {product.category}
                {' · '}
                {!product.isForSale
                  ? 'Not for sale'
                  : product.inStock
                    ? `${product.variants.reduce((sum, variant) => sum + variant.stock, 0)} in stock`
                    : 'Sold out'}
              </p>
            </div>
            <ProductPrice product={product} />
            <div className="page__actions">
              <button
                type="button"
                className="text-button"
                onClick={() => startEditing(product)}
                aria-label={`Edit ${product.name}`}
                data-testid={`admin-edit-${product.id}`}
              >
                Edit
              </button>
              <button
                type="button"
                className="text-button"
                disabled={deletingId === product.id}
                onClick={() => onDelete(product)}
                aria-label={`Delete ${product.name}`}
                data-testid={`admin-delete-${product.id}`}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default AdminProducts
