import type { MenuCategory, Product } from '../types.ts'
import { isOnSale } from './products.ts'

// Menu drawer categories. `thumb` is the product whose photo represents the category.
export function getMenuCategories(products: Product[]): MenuCategory[] {
  const catalogCategories = [...new Set(products.map((p) => p.category))]

  return [
    { label: 'New In', thumb: products.find((p) => p.isNew), count: products.filter((p) => p.isNew).length },
    ...catalogCategories.map((category) => ({
      label: category,
      thumb: products.find((p) => p.category === category),
      count: products.filter((p) => p.category === category).length,
    })),
    { label: 'Sale', thumb: products.find(isOnSale), count: products.filter(isOnSale).length, highlight: true },
  ]
}

export const infoLinks: string[][] = [
  ['About', 'Journal', 'FAQ', 'Contact'],
  ['Shipping & Returns', 'Size Guide', 'Sustainability', 'Gift Cards'],
]

export const BRAND_BLURB =
  'Mock Store makes easy, considered womenswear for long summer days and everything after: breathable fabrics, relaxed cuts and pieces designed to be worn on repeat.'
