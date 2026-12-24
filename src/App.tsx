import { BrowserRouter, Route, Routes } from 'react-router'
import AnnouncementBar from './components/AnnouncementBar.tsx'
import CartDrawer from './components/CartDrawer.tsx'
import Header from './components/Header.tsx'
import ScrollManager from './components/ScrollManager.tsx'
import AuthProvider from './context/AuthProvider.tsx'
import CartProvider from './context/CartProvider.tsx'
import ProductsProvider from './context/ProductsProvider.tsx'
import AccountPage from './pages/AccountPage.tsx'
import AdminPage from './pages/AdminPage.tsx'
import CheckoutPage from './pages/CheckoutPage.tsx'
import HomePage from './pages/HomePage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import ProductPage from './pages/ProductPage.tsx'
import ShopPage from './pages/ShopPage.tsx'

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <ProductsProvider>
          <CartProvider>
            <AnnouncementBar />
            <Header />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop/:category?" element={<ShopPage />} />
              <Route path="/products/:id" element={<ProductPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <CartDrawer />
            <ScrollManager />
          </CartProvider>
        </ProductsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
