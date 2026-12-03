import { useEffect, useState } from 'react';
import { Check, Heart, Minus, Plus, Ruler, ShieldCheck, X } from 'lucide-react';
import { formatBdt } from '../data/catalog.ts';
import { useStore } from '../context/StoreContext.tsx';

export function ProductDetailModal() {
  const {
    selectedProduct,
    setSelectedProduct,
    wishlistIds,
    toggleWishlist,
    addToCart,
    setBagOpen,
    openSizeGuide,
  } = useStore();

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [addedNotice, setAddedNotice] = useState(false);

  useEffect(() => {
    if (selectedProduct) {
      const preferred =
        selectedProduct.sizes.includes('M')
          ? 'M'
          : selectedProduct.sizes[1] || selectedProduct.sizes[0];
      setSelectedSize(preferred);
      setSelectedColor(selectedProduct.colors[0].name);
      setQuantity(1);
      setAddedNotice(false);
    }
  }, [selectedProduct]);

  if (!selectedProduct) return null;

  const isSaved = wishlistIds.includes(selectedProduct.id);

  const handleAdd = () => {
    addToCart(selectedProduct, selectedSize, selectedColor, quantity);
    setAddedNotice(true);
    setTimeout(() => {
      setSelectedProduct(null);
      setBagOpen(true);
    }, 300);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="bg-[#F9F8F6] border border-black/15 w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 z-10 bg-[#F9F8F6] border-b border-black/10 px-6 py-4 flex items-center justify-between">
          <span className="font-mono text-xs text-[#5A5D64]">
            {selectedProduct.sku} · {selectedProduct.audience} · {selectedProduct.garmentType} ·{' '}
            {selectedProduct.weightGrams}g
          </span>
          <button
            type="button"
            onClick={() => setSelectedProduct(null)}
            aria-label="Close product details"
            className="w-10 h-10 flex items-center justify-center text-[#5A5D64] hover:text-[#141517] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 p-6 lg:p-8">
          {/* Left Gallery & Material Spec */}
          <div className="md:col-span-6 space-y-5">
            <div className="aspect-[4/3] bg-[#F2F0EC] border border-black/8 overflow-hidden">
              <img
                src={selectedProduct.imageUrl}
                alt={selectedProduct.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-white border border-black/8 p-4 space-y-2.5 text-xs">
              <div>
                <p className="font-semibold text-[#141517]">Material Composition</p>
                <p className="text-[#5A5D64] mt-0.5">{selectedProduct.composition}</p>
              </div>
              <div className="pt-2 border-t border-black/8">
                <p className="font-semibold text-[#141517]">Weather &amp; Thermal Rating</p>
                <p className="text-[#5A5D64] mt-0.5">
                  Rated to{' '}
                  <span className="font-mono text-[#141517]">{selectedProduct.thermalRating}</span>{' '}
                  · {selectedProduct.weatherProtection}
                </p>
              </div>
              <div className="pt-2 border-t border-black/8">
                <p className="font-semibold text-[#141517]">Care &amp; Longevity</p>
                <p className="text-[#5A5D64] mt-0.5">{selectedProduct.careInstructions}</p>
              </div>
            </div>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div>
                <p className="text-xs text-[#5A5D64] mb-1">
                  AHB {selectedProduct.audience} · {selectedProduct.materials.join(' / ')}
                </p>
                <h2
                  id="pdp-title"
                  className="font-display text-2xl font-semibold tracking-tight text-[#141517]"
                >
                  {selectedProduct.name}
                </h2>
                <p className="font-mono text-xl font-semibold text-[#141517] tabular-nums mt-2">
                  {formatBdt(selectedProduct.priceCents)}
                </p>
              </div>

              <p className="text-sm text-[#5A5D64] leading-relaxed">
                {selectedProduct.description}
              </p>

              {/* Color Selector */}
              <div>
                <p className="text-xs font-medium text-[#141517] mb-2">
                  Colorway: <span className="text-[#5A5D64] font-normal">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedProduct.colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                        selectedColor === c.name
                          ? 'bg-[#141517] text-white border-[#141517]'
                          : 'bg-white text-[#141517] border-black/15 hover:border-black/40'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Selector + Direct Size Guide link */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#141517]">
                    Select Size ({selectedProduct.audience})
                  </span>
                  <button
                    type="button"
                    onClick={() => openSizeGuide(selectedProduct.audience)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C4E4F] hover:underline underline-offset-4 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Open Size Guide</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {selectedProduct.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`py-2.5 text-xs font-mono font-medium border transition-colors cursor-pointer ${
                        selectedSize === sz
                          ? 'bg-[#141517] text-white border-[#141517]'
                          : 'bg-white text-[#141517] border-black/15 hover:border-black/40'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#5A5D64] mt-2">{selectedProduct.fitNotes}</p>
              </div>
            </div>

            {/* Quantity + Primary CTAs */}
            <div className="pt-4 border-t border-black/10 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-black/15 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 flex items-center justify-center text-[#141517] hover:bg-[#F2F0EC] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono text-xs tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    className="w-10 h-11 flex items-center justify-center text-[#141517] hover:bg-[#F2F0EC] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 h-11 px-6 bg-[#141517] text-white text-sm font-medium hover:bg-[#1C4E4F] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {addedNotice ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <span>
                      Add to Bag · {formatBdt(selectedProduct.priceCents * quantity)}
                    </span>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => void toggleWishlist(selectedProduct)}
                className="w-full h-11 px-4 bg-white border border-black/15 text-xs font-medium text-[#141517] hover:border-black/40 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${isSaved ? 'text-[#B91C1C]' : 'text-[#141517]'}`}
                  fill={isSaved ? 'currentColor' : 'none'}
                />
                <span>{isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
              </button>

              <div className="flex items-center gap-2 text-[11px] text-[#5A5D64] pt-1">
                <ShieldCheck className="w-4 h-4 text-[#1C4E4F] shrink-0" />
                <span>
                  Free nationwide delivery over ৳ 2,000 · 14-day complimentary size exchange
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
