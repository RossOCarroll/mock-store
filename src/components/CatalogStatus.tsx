import { useProducts } from '../hooks/useProducts.ts'
import './CatalogStatus.css'

// Shown in place of products while the catalog is loading or couldn't be loaded.
function CatalogStatus() {
  const { status, retry } = useProducts()

  if (status === 'loading') {
    return (
      <p className="catalog-status" role="status" data-testid="products-loading">
        Loading products…
      </p>
    )
  }
  if (status === 'error') {
    return (
      <div className="catalog-status" role="alert" data-testid="products-error">
        <p>We couldn't load our products. Please try again.</p>
        <button type="button" className="button" onClick={retry} data-testid="products-retry">
          Try again
        </button>
      </div>
    )
  }
  return null
}

export default CatalogStatus
