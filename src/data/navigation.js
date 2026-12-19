import { isOnSale, products } from './products.js'

// Menu drawer categories. `thumb` stands in for a category photo until real images exist.
const catalogCategories = [...new Set(products.map((p) => p.category))]

export const menuCategories = [
  { label: 'New In', thumb: '✨', count: products.filter((p) => p.isNew).length },
  ...catalogCategories.map((category) => ({
    label: category,
    thumb: products.find((p) => p.category === category).emoji,
    count: products.filter((p) => p.category === category).length,
  })),
  { label: 'Sale', thumb: '🏷️', count: products.filter(isOnSale).length, highlight: true },
]

export const infoLinks = [
  ['About', 'Journal', 'FAQ', 'Contact'],
  ['Shipping & Returns', 'Size Guide', 'Sustainability', 'Gift Cards'],
]

export const BRAND_BLURB =
  'Mock Store makes easy, considered womenswear for long summer days and everything after: breathable fabrics, relaxed cuts and pieces designed to be worn on repeat.'
