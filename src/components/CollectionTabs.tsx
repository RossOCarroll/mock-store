import { useState } from 'react'
import { useProducts } from '../hooks/useProducts.ts'
import type { Collection, Product } from '../types.ts'
import ProductGrid from './ProductGrid.tsx'
import './CollectionTabs.css'

const PAGE_SIZE = 4

// A tab row (Bestsellers / New In / Outlet) above a product grid with a "Load more" button.
interface CollectionTabsProps {
  /** At least one collection; the first is selected initially. */
  collections: Collection[]
}

function CollectionTabs({ collections }: CollectionTabsProps) {
  const { products, status, retry } = useProducts()
  const [activeId, setActiveId] = useState(collections[0].id)
  const active = collections.find((c) => c.id === activeId) ?? collections[0]

  return (
    <section id="shop" className="container section" data-testid="collection-tabs">
      <div className="tabs" role="tablist" aria-label="Product collections">
        {collections.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            id={`tab-${c.id}`}
            aria-selected={c.id === activeId}
            aria-controls="collection-panel"
            className={`tabs__tab${c.id === activeId ? ' tabs__tab--active' : ''}`}
            onClick={() => setActiveId(c.id)}
            data-testid={`tab-${c.id}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div id="collection-panel" role="tabpanel" aria-labelledby={`tab-${activeId}`}>
        {status === 'loading' && (
          <p className="tabs__status" role="status" data-testid="products-loading">
            Loading products…
          </p>
        )}
        {status === 'error' && (
          <div className="tabs__status" role="alert" data-testid="products-error">
            <p>We couldn't load our products. Please try again.</p>
            <button type="button" className="button" onClick={retry} data-testid="products-retry">
              Try again
            </button>
          </div>
        )}
        {/* Keyed by tab so "Load more" resets when switching tabs. */}
        {status === 'ready' && <PagedProducts key={activeId} products={active.select(products)} />}
      </div>
    </section>
  )
}

function PagedProducts({ products }: { products: Product[] }) {
  const [visible, setVisible] = useState(PAGE_SIZE)

  return (
    <>
      <ProductGrid products={products.slice(0, visible)} />
      {visible < products.length && (
        <div className="tabs__more">
          <button type="button" className="button" onClick={() => setVisible((v) => v + PAGE_SIZE)} data-testid="load-more">
            Load more
          </button>
        </div>
      )}
    </>
  )
}

export default CollectionTabs
