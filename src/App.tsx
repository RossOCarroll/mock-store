import AnnouncementBar from './components/AnnouncementBar.tsx'
import CartDrawer from './components/CartDrawer.tsx'
import CollectionTabs from './components/CollectionTabs.tsx'
import FeatureBanner from './components/FeatureBanner.tsx'
import Header from './components/Header.tsx'
import Hero from './components/Hero.tsx'
import CartProvider from './context/CartProvider.tsx'
import ProductsProvider from './context/ProductsProvider.tsx'
import { collections } from './data/collections.ts'
import { heroSlides } from './data/heroSlides.ts'

function App() {
  return (
    <ProductsProvider>
      <CartProvider>
        <AnnouncementBar />
        <Header />
        <main>
          <Hero slides={heroSlides} />
          <CollectionTabs collections={collections} />
          <FeatureBanner />
        </main>
        <CartDrawer />
      </CartProvider>
    </ProductsProvider>
  )
}

export default App
