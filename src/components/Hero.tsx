import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { HeroSlide } from '../types.ts'
import { publicUrl } from '../utils/publicUrl.ts'
import { ArrowLeftIcon, ArrowRightIcon } from './Icons.tsx'
import './Hero.css'

const ROTATE_MS = 7000

function Hero({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0)
  const count = slides.length
  const slide = slides[index]

  const step = (delta: number) => setIndex((i) => (i + delta + count) % count)

  // `index` is a dependency so the timer restarts after a manual click.
  useEffect(() => {
    if (count < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), ROTATE_MS)
    return () => clearTimeout(timer)
  }, [index, count])

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Featured collections" data-testid="hero">
      {slides.map((s, i) => (
        <img
          key={s.id}
          src={publicUrl(s.image)}
          alt={i === index ? s.alt : ''}
          aria-hidden={i !== index}
          className={`hero__image${i === index ? ' hero__image--active' : ''}`}
          style={{ objectPosition: s.objectPosition }}
          fetchPriority={i === 0 ? 'high' : undefined}
          loading={i === 0 ? 'eager' : 'lazy'}
        />
      ))}

      <div className="hero__overlay">
        <div className={`hero__content hero__content--${slide.align}`} key={slide.id}>
          <h1 className="hero__title">{slide.title}</h1>
          <p className="hero__text">{slide.text}</p>
          <div className="hero__actions">
            <Link to={slide.primary.href} className="button button--light" data-testid="hero-cta-primary">
              {slide.primary.label}
            </Link>
            <Link to={slide.secondary.href} className="button button--ghost-light" data-testid="hero-cta-secondary">
              {slide.secondary.label}
            </Link>
          </div>
        </div>

        {count > 1 && (
          <div className="hero__controls">
            <button type="button" className="hero__arrow" onClick={() => step(-1)} aria-label="Previous slide">
              <ArrowLeftIcon />
            </button>
            <span className="hero__counter" aria-live="polite">
              {index + 1} / {count}
            </span>
            <button type="button" className="hero__arrow" onClick={() => step(1)} aria-label="Next slide">
              <ArrowRightIcon />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

export default Hero
