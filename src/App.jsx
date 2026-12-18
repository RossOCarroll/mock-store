import AnnouncementBar from './components/AnnouncementBar.jsx'
import CollectionTabs from './components/CollectionTabs.jsx'
import FeatureBanner from './components/FeatureBanner.jsx'
import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import { collections } from './data/collections.js'
import { heroSlides } from './data/heroSlides.js'
import { products } from './data/products.js'

function App() {
  return (
    <>
      <AnnouncementBar />
      <Header />
      <main>
        <Hero slides={heroSlides} />
        <CollectionTabs collections={collections} products={products} />
        <FeatureBanner />
      </main>
    </>
  )
}

export default App
