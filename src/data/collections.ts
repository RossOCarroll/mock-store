import type { Collection } from '../types.ts'
import { isOnSale } from './products.ts'

// Tabs in the homepage product section. Each one picks its products from the catalog.
export const collections: Collection[] = [
  {
    id: 'bestsellers',
    label: 'Bestsellers',
    select: (products) => [...products].sort((a, b) => b.rating - a.rating),
  },
  {
    id: 'new',
    label: 'New In',
    select: (products) => products.filter((p) => p.isNew),
  },
  {
    id: 'outlet',
    label: 'Outlet',
    select: (products) => products.filter(isOnSale),
  },
]
