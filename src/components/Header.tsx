import { useCallback, useEffect, useState } from 'react'
import { useCart } from '../hooks/useCart.js'
import { AccountIcon, BagIcon, MenuIcon, SearchIcon } from './Icons.jsx'
import MenuDrawer from './MenuDrawer.jsx'
import './Header.css'

const PRIMARY_LINKS = ['Shop', 'About', 'Journal']
const CATEGORY_LINKS = ['New In', 'Dresses', 'Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories', 'Sale']

// Matches --announcement-height in index.css: once the announcement bar has scrolled
// away, the header switches from transparent (over the hero) to solid and fixed.
const SOLID_AFTER_PX = 40

function Header() {
  const [isSolid, setIsSolid] = useState(() => window.scrollY > SOLID_AFTER_PX)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { count, openCart } = useCart()

  const openMenu = () => setIsMenuOpen(true)
  const closeMenu = useCallback(() => setIsMenuOpen(false), [])

  useEffect(() => {
    const onScroll = () => setIsSolid(window.scrollY > SOLID_AFTER_PX)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`header${isSolid ? ' header--solid' : ''}`} data-testid="site-header">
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
            {PRIMARY_LINKS.map((label) => (
              <a key={label} href="#shop" className="header__link">
                {label}
              </a>
            ))}
          </nav>
        </div>

        <a href="/" className="header__logo">
          Mock Store
        </a>

        <div className="header__right">
          <button type="button" className="header__icon" onClick={openMenu} aria-label="Search" data-testid="header-search">
            <SearchIcon />
          </button>
          <button type="button" className="header__icon header__icon--hide-mobile" aria-label="Account" data-testid="header-account">
            <AccountIcon />
          </button>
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
        {CATEGORY_LINKS.map((label) => (
          <a key={label} href="#shop" className="header__link">
            {label}
          </a>
        ))}
      </nav>

      <MenuDrawer isOpen={isMenuOpen} onClose={closeMenu} />
    </header>
  )
}

export default Header
