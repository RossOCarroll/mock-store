import type { Product } from '../types.ts'
import ProductCard from './ProductCard.tsx'
import './ProductGrid.css'

function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p className="product-grid__empty">No products found.</p>
  }

  return (
    <div className="product-grid" data-testid="product-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}

export default ProductGrid
