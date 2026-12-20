import { isOnSale, products } from './products.js'

// Menu drawer categories. `thumb` is the product whose photo represents the category.
const catalogCategories = [...new Set(products.map((p) => p.category))]

export const menuCategories = [
  { label: 'New In', thumb: products.find((p) => p.isNew), count: products.filter((p) => p.isNew).length },
  ...catalogCategories.map((category) => ({
    label: category,
    thumb: products.find((p) => p.category === category),
    count: products.filter((p) => p.category === category).length,
  })),
  { label: 'Sale', thumb: products.find(isOnSale), count: products.filter(isOnSale).length, highlight: true },
]

export const infoLinks = [
  ['About', 'Journal', 'FAQ', 'Contact'],
  ['Shipping & Returns', 'Size Guide', 'Sustainability', 'Gift Cards'],
]

export const BRAND_BLURB =
  'Mock Store makes easy, considered womenswear for long summer days and everything after: breathable fabrics, relaxed cuts and pieces designed to be worn on repeat.'
