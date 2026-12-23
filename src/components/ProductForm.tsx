import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { IMAGE_TYPES } from '../data/productImages.ts'
import { saveProduct } from '../data/products.ts'
import type { Color, Product, Variant } from '../types.ts'
import { getErrorMessage } from '../utils/getErrorMessage.ts'
import { parsePrice } from '../utils/parsePrice.ts'
import { getSizes, hasSizes, ONE_SIZE } from '../utils/variants.ts'
import Field from './Field.tsx'
import ProductImage from './ProductImage.tsx'
import './ProductForm.css'

interface ProductFormProps {
  /** The product to edit, or null to add one. */
  product: Product | null
  /** Suggestions; a new category can be typed too. */
  categories: string[]
  onSaved: () => Promise<void>
  onCancel: () => void
}

/** A color being edited. The id stays the same when it's renamed. */
interface ColorRow extends Color {
  id: string
}

function stockKey(colorId: string, size: string): string {
  return `${colorId}:${size}`
}

function parseSizes(input: string): string[] {
  const sizes = [...new Set(input.split(',').map((size) => size.trim()).filter(Boolean))]
  return sizes.length > 0 ? sizes : [ONE_SIZE]
}

function toDollars(cents: number | undefined): string {
  return cents == null ? '' : (cents / 100).toFixed(2)
}

function ProductForm({ product, categories, onSaved, onCancel }: ProductFormProps) {
  const [name, setName] = useState(product?.name ?? '')
  const [category, setCategory] = useState(product?.category ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [price, setPrice] = useState(toDollars(product?.price))
  const [compareAtPrice, setCompareAtPrice] = useState(toDollars(product?.compareAtPrice))
  const [rating, setRating] = useState(String(product?.rating ?? 5))
  const [emoji, setEmoji] = useState(product?.emoji ?? '👗')
  const [colors, setColors] = useState<ColorRow[]>(() =>
    (product?.colors ?? [{ name: '', hex: '#c2522a' }]).map((color) => ({ ...color, id: crypto.randomUUID() })),
  )
  const [sizesInput, setSizesInput] = useState(() => {
    if (!product) return 'XS, S, M, L, XL'
    return hasSizes(product) ? getSizes(product).join(', ') : ''
  })
  // Stock as typed, by color row and size, so renaming a color keeps its numbers.
  const [stock, setStock] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      colors.flatMap((color) =>
        (product?.variants ?? [])
          .filter((variant) => variant.color === color.name)
          .map((variant) => [stockKey(color.id, variant.size), String(variant.stock)]),
      ),
    ),
  )
  const [isNew, setIsNew] = useState(product?.isNew ?? true)
  const [isForSale, setIsForSale] = useState(product?.isForSale ?? true)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file])
  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const sizes = parseSizes(sizesInput)

  const updateColor = (index: number, change: Partial<Color>) =>
    setColors(colors.map((color, i) => (i === index ? { ...color, ...change } : color)))

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const priceCents = parsePrice(price)
    const compareCents = compareAtPrice.trim() ? parsePrice(compareAtPrice) : undefined
    const colorNames = colors.map((color) => color.name.trim())
    if (priceCents === null || compareCents === null) return setError('Enter prices like 79 or 79.50.')
    if (compareCents !== undefined && compareCents <= priceCents) {
      return setError('The original price must be higher than the current price.')
    }
    // A cart line is a product in a color, so the names have to tell colors apart.
    if (new Set(colorNames).size !== colorNames.length) return setError('Each color needs a different name.')

    const variants: Variant[] = []
    for (const [i, color] of colors.entries()) {
      for (const size of sizes) {
        const typed = (stock[stockKey(color.id, size)] ?? '').trim() || '0'
        if (!/^\d{1,5}$/.test(typed)) return setError('Stock must be a whole number, 0 or more.')
        variants.push({ color: colorNames[i], size, stock: Number(typed) })
      }
    }

    setError('')
    setIsBusy(true)
    try {
      await saveProduct(
        product,
        {
          name: name.trim(),
          category: category.trim(),
          description: description.trim(),
          price: priceCents,
          compareAtPrice: compareCents,
          rating: Number(rating),
          emoji: emoji.trim(),
          colors: colors.map((color, i) => ({ name: colorNames[i], hex: color.hex })),
          isNew,
          variants,
          isForSale,
        },
        file,
      )
      await onSaved()
    } catch (cause) {
      setError(getErrorMessage(cause))
      setIsBusy(false)
    }
  }

  return (
    <form className="product-form" onSubmit={onSubmit} data-testid="product-form">
      <h2 className="page__heading">{product ? `Edit ${product.name}` : 'Add product'}</h2>
      <Field label="Name" required pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} data-testid="product-name" />
      <Field
        label="Category"
        required
        pattern=".*\S.*"
        list="product-categories"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        data-testid="product-category"
      />
      <datalist id="product-categories">
        {categories.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea
          className="field__input"
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          data-testid="product-description"
        />
      </label>
      <div className="product-form__row">
        <Field
          label="Price ($)"
          inputMode="decimal"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          data-testid="product-price"
        />
        <Field
          label="Original price ($)"
          inputMode="decimal"
          value={compareAtPrice}
          onChange={(e) => setCompareAtPrice(e.target.value)}
          data-testid="product-compare"
        />
      </div>
      <div className="product-form__row">
        <Field label="Rating" type="number" min={0} max={5} step={0.1} required value={rating} onChange={(e) => setRating(e.target.value)} />
        <Field label="Emoji (shown without a photo)" required value={emoji} onChange={(e) => setEmoji(e.target.value)} />
      </div>

      <fieldset className="product-form__group">
        <legend className="field__label">Colors</legend>
        {colors.map((color, i) => (
          <div key={color.id} className="product-form__color">
            <input
              type="color"
              value={color.hex}
              onChange={(e) => updateColor(i, { hex: e.target.value })}
              aria-label={`Color ${i + 1} swatch`}
            />
            <input
              className="field__input"
              placeholder="Name, e.g. Sage"
              required
              pattern=".*\S.*"
              value={color.name}
              onChange={(e) => updateColor(i, { name: e.target.value })}
              aria-label={`Color ${i + 1} name`}
              data-testid={`product-color-${i}`}
            />
            {colors.length > 1 && (
              <button
                type="button"
                className="text-button"
                onClick={() => setColors(colors.filter((_, index) => index !== i))}
                aria-label={`Remove color ${i + 1}`}
              >
                Remove
              </button>
            )}
          </div>
        ))}
        <button type="button" className="text-button" onClick={() => setColors([...colors, { id: crypto.randomUUID(), name: '', hex: '#1c1917' }])}>
          Add a color
        </button>
      </fieldset>

      <Field
        label="Sizes, separated by commas"
        placeholder="Leave empty for a product without sizes"
        value={sizesInput}
        onChange={(e) => setSizesInput(e.target.value)}
        data-testid="product-sizes"
      />

      <div className="product-form__stock">
        <table>
          <caption className="field__label">Stock</caption>
          <thead>
            <tr>
              <td />
              {sizes.map((size) => (
                <th key={size} scope="col">
                  {size}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {colors.map((color, i) => (
              <tr key={color.id}>
                <th scope="row">{color.name || `Color ${i + 1}`}</th>
                {sizes.map((size) => (
                  <td key={size}>
                    <input
                      className="field__input"
                      inputMode="numeric"
                      placeholder="0"
                      value={stock[stockKey(color.id, size)] ?? ''}
                      onChange={(e) => setStock({ ...stock, [stockKey(color.id, size)]: e.target.value })}
                      aria-label={`Stock of ${color.name || `color ${i + 1}`}, ${size}`}
                      data-testid={`stock-${i}-${size}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="product-form__photo">
        <span className="product-form__preview">
          <ProductImage product={{ image: previewUrl ?? product?.image, emoji }} />
        </span>
        <label className="field">
          <span className="field__label">
            Photo<span className="field__optional"> (square, up to 5 MB)</span>
          </span>
          <input
            type="file"
            accept={IMAGE_TYPES}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            data-testid="product-photo"
          />
        </label>
      </div>

      <label className="product-form__check">
        <input type="checkbox" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} /> Show in New In
      </label>
      <label className="product-form__check">
        <input type="checkbox" checked={isForSale} onChange={(e) => setIsForSale(e.target.checked)} data-testid="product-for-sale" /> For sale
      </label>

      {error && (
        <p className="form-error" role="alert" data-testid="product-form-error">
          {error}
        </p>
      )}
      <div className="page__actions">
        <button type="submit" className="button" disabled={isBusy} data-testid="product-save">
          {isBusy ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="button button--outline" onClick={onCancel} disabled={isBusy}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default ProductForm
