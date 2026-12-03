import { useStore } from '../context/StoreContext.tsx';

export function Footer() {
  const { setAudienceFilter, openSizeGuide, setWishlistOpen, openTracker } = useStore();

  return (
    <footer className="border-t border-black/10 bg-[#F9F8F6] text-xs text-[#5A5D64]">
      <div className="max-w-[1280px] mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-2">
          <p className="font-display text-base font-semibold tracking-tight text-[#141517]">
            AHB
          </p>
          <p className="max-w-sm leading-relaxed">
            Winter outerwear and natural thermal apparel crafted for men, women, and children with verified materials and cold-chain courier tracking.
          </p>
        </div>

        <div className="md:col-span-2 space-y-2">
          <p className="font-semibold text-[#141517]">Collections</p>
          <ul className="space-y-1.5">
            <li>
              <a
                href="#collection"
                onClick={() => setAudienceFilter('Men')}
                className="hover:text-[#141517]"
              >
                Men&apos;s Winterwear
              </a>
            </li>
            <li>
              <a
                href="#collection"
                onClick={() => setAudienceFilter('Women')}
                className="hover:text-[#141517]"
              >
                Women&apos;s Winterwear
              </a>
            </li>
            <li>
              <a
                href="#collection"
                onClick={() => setAudienceFilter('Children')}
                className="hover:text-[#141517]"
              >
                Children&apos;s Winterwear
              </a>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-2">
          <p className="font-semibold text-[#141517]">Customer Care</p>
          <ul className="space-y-1.5">
            <li>
              <button
                type="button"
                onClick={() => openSizeGuide()}
                className="hover:text-[#141517] cursor-pointer"
              >
                Size Guide &amp; Fit
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setWishlistOpen(true)}
                className="hover:text-[#141517] cursor-pointer"
              >
                Saved Wishlist
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => openTracker('AHB-2026-4108')}
                className="hover:text-[#141517] cursor-pointer"
              >
                Track an Order
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-2">
          <p className="font-semibold text-[#141517]">Atelier &amp; Delivery</p>
          <p className="leading-relaxed">
            Banani Flagship, Dhaka · Free nationwide delivery over ৳ 2,000 · Card, bKash, Nagad &amp; COD.
          </p>
        </div>
      </div>

      <div className="border-t border-black/8">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <span>© 2026 AHB Winter Apparel. All rights reserved.</span>
          <span>Prices in BDT (৳) · Men, Women &amp; Children</span>
        </div>
      </div>
    </footer>
  );
}
