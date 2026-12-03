import { useState } from 'react';
import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatBdt, PRODUCT_MAP, type WinterProduct } from '../data/catalog.ts';
import { useStore } from '../context/StoreContext.tsx';

function WishlistRow({ product }: { product: WinterProduct }) {
  const { toggleWishlist, addToCart, setWishlistOpen, setBagOpen, setSelectedProduct } = useStore();
  const defaultSize = product.sizes.includes('M') ? 'M' : product.sizes[1] || product.sizes[0];
  const [size, setSize] = useState(defaultSize);

  return (
    <div className="flex gap-4 py-4 border-b border-black/8">
      <button
        type="button"
        onClick={() => {
          setWishlistOpen(false);
          setSelectedProduct(product);
        }}
        className="w-24 h-20 bg-[#F2F0EC] shrink-0 overflow-hidden cursor-pointer"
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </button>

      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#141517] truncate">{product.name}</h3>
            <button
              type="button"
              onClick={() => void toggleWishlist(product)}
              aria-label={`Remove ${product.name} from wishlist`}
              className="text-[#5A5D64] hover:text-[#B91C1C] p-1 cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#5A5D64] mt-0.5">
            {product.audience} · {product.primaryMaterial} ·{' '}
            <span className="font-mono tabular-nums">{formatBdt(product.priceCents)}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 mt-3">
          <select
            aria-label={`Select size for ${product.name}`}
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-mono bg-white border border-black/15 focus:outline-none focus:border-[#1C4E4F] cursor-pointer"
          >
            {product.sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              addToCart(product, size);
              setWishlistOpen(false);
              setBagOpen(true);
            }}
            className="flex-1 py-1.5 px-3 bg-[#141517] text-white text-xs font-medium hover:bg-[#1C4E4F] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Move to Bag</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function WishlistDrawer() {
  const { wishlistOpen, setWishlistOpen, wishlistIds, user, signIn } = useStore();

  if (!wishlistOpen) return null;

  const savedProducts = wishlistIds
    .map((id) => PRODUCT_MAP.get(id))
    .filter((p): p is WinterProduct => Boolean(p));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wishlist-drawer-title"
    >
      <div className="w-full max-w-md bg-[#F9F8F6] h-full flex flex-col border-l border-black/15 shadow-2xl">
        <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#1C4E4F]" />
            <h2
              id="wishlist-drawer-title"
              className="font-display text-lg font-semibold text-[#141517]"
            >
              Saved Wishlist ({savedProducts.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setWishlistOpen(false)}
            aria-label="Close wishlist"
            className="w-10 h-10 flex items-center justify-center text-[#5A5D64] hover:text-[#141517] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!user && (
          <div className="px-6 py-3 bg-[#EFECE6] border-b border-black/10 flex items-center justify-between gap-3">
            <p className="text-xs text-[#5A5D64]">
              Sign in to sync your saved items across devices.
            </p>
            <button
              type="button"
              onClick={() => void signIn()}
              className="px-3 py-1.5 bg-[#141517] text-white text-xs font-medium hover:bg-[#1C4E4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6">
          {savedProducts.length === 0 ? (
            <div className="py-16 text-center">
              <Heart className="w-8 h-8 text-[#5A5D64] mx-auto mb-3 opacity-50" />
              <p className="text-sm font-semibold text-[#141517] mb-1">Your wishlist is empty</p>
              <p className="text-xs text-[#5A5D64] max-w-xs mx-auto">
                Save parkas, merino knitwear, or children&apos;s winter gear while browsing to compare materials and thermal ratings.
              </p>
            </div>
          ) : (
            <div>
              {savedProducts.map((product) => (
                <WishlistRow key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
