import { Link, useParams, useSearchParams } from 'react-router'
import CatalogStatus from '../components/CatalogStatus.tsx'
import ProductGrid from '../components/ProductGrid.tsx'
import { getMenuCategories } from '../data/navigation.ts'
import { useProducts } from '../hooks/useProducts.ts'
import { useTitle } from '../hooks/useTitle.ts'
import { filterProducts, getSizeOptions, SORT_OPTIONS } from '../utils/filterProducts.ts'
import NotFoundPage from './NotFoundPage.tsx'
import './ShopPage.css'

// Every product, or one category's. The filters live in the URL, so a filtered page can be shared.
function ShopPage() {
  const { category: slug } = useParams()
  const { products: allProducts, status } = useProducts()
  const [params, setParams] = useSearchParams()

  const category = getMenuCategories(allProducts).find((option) => option.slug === slug)
  const title = slug ? category?.label : 'Shop all'
  useTitle(title)

  if (status !== 'ready') {
    return (
      <main className="container page">
        <CatalogStatus />
      </main>
    )
  }
  if (!title) return <NotFoundPage />

  const categoryProducts = category?.products ?? allProducts
  const sizeOptions = getSizeOptions(categoryProducts)
  const sizes = params.getAll('size').filter((size) => sizeOptions.includes(size))
  const inStockOnly = params.has('available')
  const sort = SORT_OPTIONS.find((option) => option.id === params.get('sort'))?.id ?? 'featured'
  const products = filterProducts(categoryProducts, { sizes, inStockOnly, sort })

  // `replace` so the back button leaves the page instead of undoing filters one by one.
  const updateParams = (change: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(params)
    change(next)
    setParams(next, { replace: true })
  }

  const toggleSize = (size: string) =>
    updateParams((next) => {
      next.delete('size')
      const selected = sizes.includes(size) ? sizes.filter((s) => s !== size) : [...sizes, size]
      selected.forEach((s) => next.append('size', s))
    })

  return (
    <main className="container page" data-testid="shop-page">
      <h1 className="page__title">{title}</h1>

      <div className="shop-filters">
        {sizeOptions.length > 0 && (
          <div className="shop-filters__sizes" role="group" aria-label="Filter by size">
            <span className="field__label">Size</span>
            {sizeOptions.map((size) => (
              <button
                key={size}
                type="button"
                className={`shop-filters__chip${sizes.includes(size) ? ' shop-filters__chip--active' : ''}`}
                aria-pressed={sizes.includes(size)}
                onClick={() => toggleSize(size)}
                data-testid={`filter-size-${size}`}
              >
                {size}
              </button>
            ))}
          </div>
        )}
        <label className="shop-filters__check">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => {
              const isChecked = event.target.checked
              updateParams((next) => (isChecked ? next.set('available', '1') : next.delete('available')))
            }}
            data-testid="filter-available"
          />
          In stock only
        </label>
        <label className="shop-filters__sort">
          <span className="field__label">Sort by</span>
          <select
            className="field__input"
            value={sort}
            onChange={(event) => {
              const next = event.target.value
              updateParams((p) => (next === 'featured' ? p.delete('sort') : p.set('sort', next)))
            }}
            data-testid="shop-sort"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="shop-filters__count" aria-live="polite" data-testid="shop-count">
        {products.length} {products.length === 1 ? 'product' : 'products'}
        {(sizes.length > 0 || inStockOnly) && (
          <button
            type="button"
            className="text-button"
            onClick={() =>
              updateParams((next) => {
                next.delete('size')
                next.delete('available')
              })
            }
            data-testid="filter-clear"
          >
            Clear filters
          </button>
        )}
      </p>

      <ProductGrid products={products} />
      {slug && (
        <p className="shop-filters__all">
          <Link to="/shop" className="text-button">
            Shop all products
          </Link>
        </p>
      )}
    </main>
  )
}

export default ShopPage
