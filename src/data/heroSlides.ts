// Hero slideshow content. Images are landscape, about 2000px wide, in public/images/.
// `objectPosition` keeps the subject in frame when the screen crops the photo (e.g. on phones).
// `align` places the text block: 'center' (bottom middle), 'left' or 'right' (bottom corner),
// so it can sit on empty space instead of over the subject.
import type { HeroSlide } from '../types.ts'

export const heroSlides: HeroSlide[] = [
  {
    id: 'summer-edit',
    image: '/images/hero-wheat-field.jpg',
    alt: 'Woman with long hair blowing in the wind, standing in a wheat field under a pale sky',
    objectPosition: '52% center',
    align: 'center',
    title: 'The Summer Edit',
    text: 'Easy linens and soft silhouettes for long golden days',
    primary: { label: 'Shop new in', href: '/shop/new-in' },
    secondary: { label: 'Shop all', href: '/shop' },
  },
  {
    id: 'dress-edit',
    image: '/images/hero-floral-dress.jpg',
    alt: 'Woman in a long floral pleated dress walking through tall grass at sunset',
    objectPosition: '38% center',
    align: 'right',
    title: 'Made to Move',
    text: 'Dresses cut for wind, sun and everything in between',
    primary: { label: 'Shop dresses', href: '/shop/dresses' },
    secondary: { label: 'Latest offers', href: '/shop/sale' },
  },
]
