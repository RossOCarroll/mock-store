import CollectionTabs from '../components/CollectionTabs.tsx'
import FeatureBanner from '../components/FeatureBanner.tsx'
import Hero from '../components/Hero.tsx'
import { collections } from '../data/collections.ts'
import { heroSlides } from '../data/heroSlides.ts'

function HomePage() {
  return (
    <main>
      <Hero slides={heroSlides} />
      <CollectionTabs collections={collections} />
      <FeatureBanner />
    </main>
  )
}

export default HomePage
