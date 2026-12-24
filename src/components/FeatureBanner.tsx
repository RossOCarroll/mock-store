import { Link } from 'react-router'
import { publicUrl } from '../utils/publicUrl.ts'
import './FeatureBanner.css'

function FeatureBanner() {
  return (
    <section className="feature-banner" data-testid="feature-banner">
      <img
        src={publicUrl('/images/banner-dresses.jpg')}
        alt="Woman in a flowing cream dress in a windswept field at sunset"
        className="feature-banner__image"
        loading="lazy"
      />
      <div className="feature-banner__overlay">
        <p className="feature-banner__eyebrow">Featured piece</p>
        <h2 className="feature-banner__title">The linen dress made for long golden evenings</h2>
        <Link to="/shop/dresses" className="button button--ghost-light" data-testid="feature-banner-cta">
          Discover the dress
        </Link>
      </div>
    </section>
  )
}

export default FeatureBanner
