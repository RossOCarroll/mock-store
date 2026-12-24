import { Link, useParams } from 'react-router'
import CatalogStatus from '../components/CatalogStatus.tsx'
import ProductBadges from '../components/ProductBadges.tsx'
import ProductGrid from '../components/ProductGrid.tsx'
import ProductImage from '../components/ProductImage.tsx'
import ProductPurchase from '../components/ProductPurchase.tsx'
import { FREE_SHIPPING_THRESHOLD } from '../data/store.ts'
import { useProducts } from '../hooks/useProducts.ts'
import { useTitle } from '../hooks/useTitle.ts'
import type { Product } from '../types.ts'
import { formatPrice } from '../utils/formatPrice.ts'
import { slugify } from '../utils/slugify.ts'
import NotFoundPage from './NotFoundPage.tsx'
import './ProductPage.css'

const MAX_RELATED = 4

// The same category first, then the best rated of the rest.
function getRelated(products: Product[], current: Product): Product[] {
  const isSameCategory = (product: Product) => Number(product.category === current.category)
  return products
    .filter((product) => product.id !== current.id && product.inStock)
    .sort((a, b) => isSameCategory(b) - isSameCategory(a) || b.rating - a.rating)
    .slice(0, MAX_RELATED)
}

function ProductPage() {
  const { id = '' } = useParams()
  const { products, productsById, status } = useProducts()
  const product = productsById.get(id)
  useTitle(product?.name)

  if (status !== 'ready') {
    return (
      <main className="container page">
        <CatalogStatus />
      </main>
    )
  }
  if (!product) return <NotFoundPage />

  const related = getRelated(products, product)

  return (
    <main className="container page" data-testid="product-page">
      <nav className="product-page__trail" aria-label="Breadcrumb">
        <Link to="/shop">Shop</Link> / <Link to={`/shop/${slugify(product.category)}`}>{product.category}</Link> /{' '}
        <span aria-current="page">{product.name}</span>
      </nav>

      <div className="product-page__main">
        <div className="product-page__media">
          <ProductImage product={product} alt={product.name} loading="eager" />
          <ProductBadges product={product} />
        </div>
        {/* Keyed so the chosen color and size reset when moving to another product. */}
        <ProductPurchase key={id} product={product} heading={<h1 className="purchase__name">{product.name}</h1>}>
          <p className="form-hint">
            Free standard shipping on orders over {formatPrice(FREE_SHIPPING_THRESHOLD)}. Free returns within 30 days.
          </p>
        </ProductPurchase>
      </div>

      {related.length > 0 && (
        <section className="product-page__related">
          <h2 className="page__heading">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </main>
  )
}

export default ProductPage
