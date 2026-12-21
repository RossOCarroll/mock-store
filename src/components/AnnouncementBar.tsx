import { useEffect, useState } from 'react'
import { FREE_SHIPPING_THRESHOLD } from '../data/store.ts'
import { formatPrice } from '../utils/formatPrice.ts'
import { ChevronLeftIcon, ChevronRightIcon } from './Icons.tsx'
import './AnnouncementBar.css'

const MESSAGES = [
  `Free shipping on orders over ${formatPrice(FREE_SHIPPING_THRESHOLD).replace('.00', '')}`,
  'New season linens have landed',
  'Free returns within 30 days',
]

const ROTATE_MS = 5000

function AnnouncementBar() {
  const [index, setIndex] = useState(0)

  const step = (delta: number) => setIndex((i) => (i + delta + MESSAGES.length) % MESSAGES.length)

  // `index` is a dependency so the timer restarts after a manual click.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setIndex((i) => (i + 1) % MESSAGES.length), ROTATE_MS)
    return () => clearTimeout(timer)
  }, [index])

  return (
    <div className="announcement" data-testid="announcement-bar">
      <button type="button" className="announcement__arrow" onClick={() => step(-1)} aria-label="Previous message">
        <ChevronLeftIcon />
      </button>
      <p className="announcement__text" aria-live="polite" key={index}>
        {MESSAGES[index]}
      </p>
      <button type="button" className="announcement__arrow" onClick={() => step(1)} aria-label="Next message">
        <ChevronRightIcon />
      </button>
    </div>
  )
}

export default AnnouncementBar
