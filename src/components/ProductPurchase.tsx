import { useRef, useState, type ReactNode } from 'react'
import { MAX_QUANTITY } from '../context/cartReducer.ts'
import { useCart } from '../hooks/useCart.ts'
import type { Product } from '../types.ts'
import { getSizes, getStock, hasSizes, ONE_SIZE } from '../utils/variants.ts'
import ProductPrice from './ProductPrice.tsx'
import QuantityStepper from './QuantityStepper.tsx'
import SizePicker from './SizePicker.tsx'
import Swatches from './Swatches.tsx'
import './ProductPurchase.css'

const LOW_STOCK = 3

// Name, price, color, size, quantity and "Add to bag". Shared by the quick view and the product page.
interface ProductPurchaseProps {
  product: Product
  initialColorIndex?: number
  /** The product's name, as the right heading for where it's shown. */
  heading: ReactNode
  /** Called just before the item is added, which opens the bag. */
  onAdd?: () => void
  /** Extra content below the options. */
  children?: ReactNode
}

function ProductPurchase({ product, initialColorIndex = 0, heading, onAdd, children }: ProductPurchaseProps) {
  const { id, name, category, description, colors } = product
  const [colorIndex, setColorIndex] = useState(initialColorIndex)
  const [chosenSize, setChosenSize] = useState<string | null>(null)
  const [chosenQuantity, setQuantity] = useState(1)
  const [isSizeMissing, setIsSizeMissing] = useState(false)
  const { addItem } = useCart()
  const sizeFieldRef = useRef<HTMLDivElement>(null)

  const color = colors[colorIndex].name
  const needsSize = hasSizes(product)
  const isColorInStock = getStock(product, color) > 0
  // A chosen size stays chosen when switching color, unless it's sold out in the new one.
  const size = !needsSize ? ONE_SIZE : chosenSize && getStock(product, color, chosenSize) > 0 ? chosenSize : null
  const stock = size ? getStock(product, color, size) : MAX_QUANTITY
  const maxQuantity = Math.min(MAX_QUANTITY, stock)
  const quantity = Math.min(chosenQuantity, maxQuantity)

  const addToBag = () => {
    if (!size) {
      setIsSizeMissing(true)
      sizeFieldRef.current?.scrollIntoView({ block: 'center' })
      return
    }
    onAdd?.()
    addItem(id, color, size, quantity)
  }

  return (
    <div className="purchase">
      <p className="purchase__category">{category}</p>
      {heading}
      <ProductPrice product={product} size="large" />
      <p className="purchase__description">{description}</p>

      <div className="purchase__field">
        <p className="purchase__label">
          Color: <span>{color}</span>
        </p>
        <Swatches colors={colors} selectedIndex={colorIndex} onSelect={setColorIndex} size="large" />
      </div>

      {needsSize && (
        <div className="purchase__field" ref={sizeFieldRef}>
          <p className="purchase__label">Size{size && <span>: {size}</span>}</p>
          <SizePicker
            sizes={getSizes(product).map((option) => ({ size: option, isAvailable: getStock(product, color, option) > 0 }))}
            selected={size}
            onSelect={setChosenSize}
          />
        </div>
      )}
      <p className="purchase__stock" aria-live="polite" data-testid="purchase-stock">
        {isSizeMissing && !size && isColorInStock
          ? 'Choose a size first.'
          : size && stock > 0 && stock <= LOW_STOCK && `Only ${stock} left`}
      </p>
      {children}

      <div className="purchase__actions">
        {isColorInStock && (
          <div className="purchase__field purchase__quantity">
            <p className="purchase__label">Quantity</p>
            <QuantityStepper value={quantity} onChange={setQuantity} max={maxQuantity} label={`Quantity of ${name}`} />
          </div>
        )}
        <button
          type="button"
          className="button purchase__add"
          onClick={addToBag}
          disabled={!isColorInStock}
          data-testid="purchase-add"
        >
          {isColorInStock ? 'Add to bag' : 'Sold out'}
        </button>
      </div>
    </div>
  )
}

export default ProductPurchase
