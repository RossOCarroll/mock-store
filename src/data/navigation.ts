import type { MenuCategory, Product } from '../types.ts'
import { slugify } from '../utils/slugify.ts'
import { isOnSale } from './products.ts'

// The categories in the menu and header, each with its own page at /shop/{slug}.
// They come from the products, so a new category appears as soon as a product uses it.
export function getMenuCategories(products: Product[]): MenuCategory[] {
  const names = [...new Set(products.map((p) => p.category))]

  return [
    { slug: 'new-in', label: 'New In', products: products.filter((p) => p.isNew) },
    ...names.map((name) => ({ slug: slugify(name), label: name, products: products.filter((p) => p.category === name) })),
    { slug: 'sale', label: 'Sale', products: products.filter(isOnSale), highlight: true },
  ]
}

export const infoLinks: string[][] = [
  ['About', 'Journal', 'FAQ', 'Contact'],
  ['Shipping & Returns', 'Size Guide', 'Sustainability', 'Gift Cards'],
]

export const BRAND_BLURB =
  'Mock Store makes easy, considered womenswear for long summer days and everything after: breathable fabrics, relaxed cuts and pieces designed to be worn on repeat.'
