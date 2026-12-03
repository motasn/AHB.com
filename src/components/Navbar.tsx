import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function Navbar() {
  const {
    user,
    signIn,
    signOut,
    wishlistIds,
    cartCount,
    setWishlistOpen,
    setBagOpen,
    openSizeGuide,
    openTracker,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F9F8F6]/95 backdrop-blur-sm border-b border-black/10">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-semibold tracking-tight text-[#141517] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C4E4F]"
        >
          AHB
        </a>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A5D64]"
        >
          <a
            href="#collection"
            className="hover:text-[#141517] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Collection
          </a>
          <button
            type="button"
            onClick={() => openSizeGuide()}
            className="hover:text-[#141517] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Size Guide
          </button>
          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            className="hover:text-[#141517] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            Wishlist ({wishlistIds.length})
          </button>
          <button
            type="button"
            onClick={() => openTracker()}
            className="hover:text-[#141517] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Track Order
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="hover:text-[#141517] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer truncate max-w-[140px]"
              title={`Signed in as ${user.email ?? 'Customer'} — click to sign out`}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              className="hover:text-[#141517] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="px-4 py-2 bg-[#141517] text-white text-xs font-semibold tracking-wide hover:bg-[#1C4E4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums min-h-[40px]"
          >
            Bag · {cartCount}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 text-[#141517] min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-[#F9F8F6] border-t border-black/10 px-6 py-4 flex flex-col gap-3 text-sm font-medium text-[#141517]">
          <a
            href="#collection"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 border-b border-black/5"
          >
            Collection
          </a>
          <button
            type="button"
            onClick={() => handleNavClick(() => openSizeGuide())}
            className="py-2 text-left border-b border-black/5"
          >
            Size Guide
          </button>
          <button
            type="button"
            onClick={() => handleNavClick(() => setWishlistOpen(true))}
            className="py-2 text-left border-b border-black/5 tabular-nums"
          >
            Wishlist ({wishlistIds.length})
          </button>
          <button
            type="button"
            onClick={() => handleNavClick(() => openTracker())}
            className="py-2 text-left border-b border-black/5"
          >
            Track Order
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => handleNavClick(() => void signOut())}
              className="py-2 text-left text-[#5A5D64]"
            >
              Sign Out ({user.displayName || user.email})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNavClick(() => void signIn())}
              className="py-2 text-left text-[#1C4E4F]"
            >
              Sign In with Google
            </button>
          )}
        </div>
      )}
    </header>
  );
}
