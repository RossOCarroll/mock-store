import ProductCard from './ProductCard.jsx'
import './ProductGrid.css'

function ProductGrid({ products }) {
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
