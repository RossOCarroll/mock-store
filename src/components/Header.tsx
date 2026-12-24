import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { getMenuCategories } from '../data/navigation.ts'
import { useCart } from '../hooks/useCart.ts'
import { useProducts } from '../hooks/useProducts.ts'
import { AccountIcon, BagIcon, MenuIcon, SearchIcon } from './Icons.tsx'
import MenuDrawer from './MenuDrawer.tsx'
import './Header.css'

const PRIMARY_LINKS = [
  { label: 'Shop', to: '/shop' },
  // Placeholders.
  { label: 'About', to: '/#shop' },
  { label: 'Journal', to: '/#shop' },
]

// Matches --announcement-height in index.css: once the announcement bar has scrolled
// away, the header switches from transparent (over the hero) to solid and fixed.
const SOLID_AFTER_PX = 40

function Header() {
  const [isSolid, setIsSolid] = useState(() => window.scrollY > SOLID_AFTER_PX)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { count, openCart } = useCart()
  const { products } = useProducts()
  // Only the homepage has a hero for the header to lie over.
  const isOverHero = useLocation().pathname === '/'

  const openMenu = () => setIsMenuOpen(true)
  const closeMenu = useCallback(() => setIsMenuOpen(false), [])

  useEffect(() => {
    const onScroll = () => setIsSolid(window.scrollY > SOLID_AFTER_PX)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`header${isOverHero ? '' : ' header--opaque'}${isSolid ? ' header--solid' : ''}`} data-testid="site-header">
      <div className="header__bar">
        <div className="header__left">
          <button
            type="button"
            className="header__icon"
            onClick={openMenu}
            aria-label="Open menu"
            aria-expanded={isMenuOpen}
            data-testid="header-menu"
          >
            <MenuIcon />
          </button>
          <nav className="header__primary" aria-label="Primary">
            {PRIMARY_LINKS.map(({ label, to }) => (
              <Link key={label} to={to} className="header__link">
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <Link to="/" className="header__logo">
          Mock Store
        </Link>

        <div className="header__right">
          <button type="button" className="header__icon" onClick={openMenu} aria-label="Search" data-testid="header-search">
            <SearchIcon />
          </button>
          <Link to="/account" className="header__icon" aria-label="Account" data-testid="header-account">
            <AccountIcon />
          </Link>
          <button
            type="button"
            className="header__icon header__bag"
            onClick={openCart}
            aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}
            data-testid="header-cart"
          >
            <BagIcon />
            {count > 0 && (
              <span className="header__bag-count" data-testid="header-cart-count">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      <nav className="header__categories" aria-label="Categories">
        {getMenuCategories(products).map(({ slug, label }) => (
          <Link key={slug} to={`/shop/${slug}`} className="header__link">
            {label}
          </Link>
        ))}
      </nav>

      <MenuDrawer isOpen={isMenuOpen} onClose={closeMenu} />
    </header>
  )
}

export default Header
