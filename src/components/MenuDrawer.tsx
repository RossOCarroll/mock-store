import { useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BRAND_BLURB, infoLinks, menuCategories } from '../data/navigation.js'
import { products } from '../data/products.js'
import { useDialog } from '../hooks/useDialog.js'
import { searchProducts } from '../utils/searchProducts.js'
import { ChevronRightIcon, CloseIcon, InstagramIcon, PinterestIcon, SearchIcon, TikTokIcon } from './Icons.jsx'
import ProductImage from './ProductImage.jsx'
import ProductPrice from './ProductPrice.jsx'
import QuickView from './QuickView.jsx'
import './MenuDrawer.css'

const MAX_RESULTS = 6

const SOCIAL_LINKS = [
  { label: 'Instagram', Icon: InstagramIcon },
  { label: 'Pinterest', Icon: PinterestIcon },
  { label: 'TikTok', Icon: TikTokIcon },
]

// Left-hand navigation drawer with live product search. Opened by the header's menu and search buttons.
// `onClose` must be stable (see useDialog).
function MenuDrawer({ isOpen, onClose }) {
  const [query, setQuery] = useState('')
  const [quickViewProduct, setQuickViewProduct] = useState(null)
  const panelRef = useRef(null)
  const searchRef = useRef(null)
  const closeQuickView = useCallback(() => setQuickViewProduct(null), [])

  useDialog({ isOpen, onClose, panelRef, initialFocusRef: searchRef })

  const results = searchProducts(products, query)
  const isSearching = query.trim().length > 0

  // Close the menu first so only one dialog is active at a time.
  const openResult = (product) => {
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
                <p className="search-results__count">
                  {results.length === 0
                    ? `No products match "${query.trim()}".`
                    : `${results.length} ${results.length === 1 ? 'product' : 'products'}`}
                </p>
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
                    <li key={category.label}>
                      <a
                        href="#shop"
                        className={`menu-category${category.highlight ? ' menu-category--highlight' : ''}`}
                        onClick={onClose}
                      >
                        <span className="menu-category__thumb" aria-hidden="true">
                          <ProductImage product={category.thumb} />
                        </span>
                        <span className="menu-category__label">{category.label}</span>
                        <span className="menu-category__count">{category.count}</span>
                        <ChevronRightIcon size={22} />
                      </a>
                    </li>
                  ))}
                </ul>

                <div className="menu-links">
                  {infoLinks.map((column, i) => (
                    <ul key={i} className="menu-links__column">
                      {column.map((label) => (
                        <li key={label}>
                          <a href="#shop" className="menu-links__link" onClick={onClose}>
                            {label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>

                <p className="menu-drawer__blurb">{BRAND_BLURB}</p>

                <ul className="menu-social">
                  {SOCIAL_LINKS.map(({ label, Icon }) => (
                    <li key={label}>
                      <a href="#shop" className="menu-social__link" aria-label={label} onClick={onClose}>
                        <Icon />
                      </a>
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
