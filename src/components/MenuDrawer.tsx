import { useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { BRAND_BLURB, getMenuCategories, infoLinks } from '../data/navigation.ts'
import { useDialog } from '../hooks/useDialog.ts'
import { useProducts } from '../hooks/useProducts.ts'
import type { Product } from '../types.ts'
import { searchProducts } from '../utils/searchProducts.ts'
import { ChevronRightIcon, CloseIcon, InstagramIcon, PinterestIcon, SearchIcon, TikTokIcon } from './Icons.tsx'
import ProductImage from './ProductImage.tsx'
import ProductPrice from './ProductPrice.tsx'
import QuickView from './QuickView.tsx'
import './MenuDrawer.css'

const MAX_RESULTS = 6

const SOCIAL_LINKS = [
  { label: 'Instagram', Icon: InstagramIcon },
  { label: 'Pinterest', Icon: PinterestIcon },
  { label: 'TikTok', Icon: TikTokIcon },
]

// Left-hand navigation drawer with live product search. Opened by the header's menu and search buttons.
// `onClose` must be stable (see useDialog).
interface MenuDrawerProps {
  isOpen: boolean
  onClose: () => void
}

function MenuDrawer({ isOpen, onClose }: MenuDrawerProps) {
  const { products, status } = useProducts()
  const [query, setQuery] = useState('')
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const closeQuickView = useCallback(() => setQuickViewProduct(null), [])

  useDialog({ isOpen, onClose, panelRef, initialFocusRef: searchRef })

  const results = searchProducts(products, query)
  const isSearching = query.trim().length > 0
  const menuCategories = status === 'ready' ? getMenuCategories(products) : []

  let resultsMessage = `${results.length} ${results.length === 1 ? 'product' : 'products'}`
  if (status === 'loading') resultsMessage = 'Loading products…'
  else if (status === 'error') resultsMessage = "Search isn't available right now."
  else if (results.length === 0) resultsMessage = `No products match "${query.trim()}".`

  // Close the menu first so only one dialog is active at a time.
  const openResult = (product: Product) => {
    onClose()
    setQuickViewProduct(product)
  }

  return createPortal(
    <>
      <div className={`menu-drawer${isOpen ? ' menu-drawer--open' : ''}`} inert={!isOpen} data-testid="menu-drawer">
        <div className="menu-drawer__backdrop" onClick={onClose} />

        <nav ref={panelRef} className="menu-drawer__panel" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="menu-drawer__top">
            <button
              type="button"
              className="round-button round-button--dark menu-drawer__close"
              onClick={onClose}
              aria-label="Close menu"
              data-testid="menu-close"
            >
              <CloseIcon />
            </button>

            <form className="menu-search" role="search" onSubmit={(event) => event.preventDefault()}>
              <label htmlFor="menu-search-input" className="visually-hidden">
                Search products
              </label>
              <input
                ref={searchRef}
                id="menu-search-input"
                className="menu-search__input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                autoComplete="off"
                data-testid="menu-search-input"
              />
              <SearchIcon />
            </form>
          </div>

          <div className="menu-drawer__body">
            {isSearching ? (
              <section className="search-results" aria-live="polite" data-testid="search-results">
                <p className="search-results__count">{resultsMessage}</p>
                <ul className="search-results__list">
                  {results.slice(0, MAX_RESULTS).map((product) => (
                    <li key={product.id}>
                      <button
                        type="button"
                        className="search-result"
                        onClick={() => openResult(product)}
                        data-testid={`search-result-${product.id}`}
                      >
                        <span className="search-result__thumb" aria-hidden="true">
                          <ProductImage product={product} />
                        </span>
                        <span className="search-result__text">
                          <span className="search-result__name">{product.name}</span>
                          <span className="search-result__category">{product.category}</span>
                        </span>
                        <ProductPrice product={product} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <>
                <ul className="menu-categories">
                  {menuCategories.map((category) => (
                    <li key={category.slug}>
                      <Link
                        to={`/shop/${category.slug}`}
                        className={`menu-category${category.highlight ? ' menu-category--highlight' : ''}`}
                        onClick={onClose}
                      >
                        <span className="menu-category__thumb" aria-hidden="true">
                          {category.products[0] && <ProductImage product={category.products[0]} />}
                        </span>
                        <span className="menu-category__label">{category.label}</span>
                        <span className="menu-category__count">{category.products.length}</span>
                        <ChevronRightIcon size={22} />
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="menu-links">
                  {infoLinks.map((column, i) => (
                    <ul key={i} className="menu-links__column">
                      {column.map((label) => (
                        <li key={label}>
                          <Link to="/#shop" className="menu-links__link" onClick={onClose}>
                            {label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>

                <p className="menu-drawer__blurb">{BRAND_BLURB}</p>

                <ul className="menu-social">
                  {SOCIAL_LINKS.map(({ label, Icon }) => (
                    <li key={label}>
                      <Link to="/#shop" className="menu-social__link" aria-label={label} onClick={onClose}>
                        <Icon />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </nav>
      </div>

      {quickViewProduct && <QuickView product={quickViewProduct} onClose={closeQuickView} />}
    </>,
    document.body,
  )
}

export default MenuDrawer
