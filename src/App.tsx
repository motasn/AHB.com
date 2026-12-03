import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { StoreProvider } from './context/StoreContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Hero } from './components/Hero.tsx';
import { CatalogSection } from './components/CatalogSection.tsx';
import { CraftSection } from './components/CraftSection.tsx';
import { Footer } from './components/Footer.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { SizeGuideModal } from './components/SizeGuideModal.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { BagCheckoutDrawer } from './components/BagCheckoutDrawer.tsx';
import { OrderTrackerModal } from './components/OrderTrackerModal.tsx';

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <div className="min-h-screen flex flex-col bg-[#F9F8F6] text-[#141517]">
          <Navbar />
          <main className="flex-1">
            <Hero />
            <CatalogSection />
            <CraftSection />
          </main>
          <Footer />

          <ProductDetailModal />
          <SizeGuideModal />
          <WishlistDrawer />
          <BagCheckoutDrawer />
          <OrderTrackerModal />
        </div>
      </StoreProvider>
    </ErrorBoundary>
  );
}
