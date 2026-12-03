import { PackageSearch, Ruler, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function CraftSection() {
  const { openSizeGuide, openTracker } = useStore();

  return (
    <section className="border-t border-black/10 bg-[#F2F0EC]">
      <div className="max-w-[1280px] mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#5A5D64] mb-2">
              AHB Thermal Architecture
            </p>
            <h2
              className="font-display text-3xl font-semibold tracking-tight text-[#141517] mb-4"
              style={{ textWrap: 'balance' }}
            >
              Three-layer cold-weather protection, fitted to the entire family.
            </h2>
            <p className="text-sm text-[#5A5D64] leading-relaxed mb-6">
              Every AHB garment is calibrated to work inside a modular winter dressing system—pairing breathable combed merino base knits with lofty 800-fill down or storm-sealed Gore-Tex shells.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openSizeGuide('Children')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#141517] text-white text-xs font-medium hover:bg-[#1C4E4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                <Ruler className="w-4 h-4" />
                <span>Launch Fit Calculator</span>
              </button>
              <button
                type="button"
                onClick={() => openTracker('AHB-2026-4108')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-black/15 text-xs font-medium text-[#141517] hover:border-black/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                <PackageSearch className="w-4 h-4 text-[#1C4E4F]" />
                <span>Track Live Shipment</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-black/8 p-6">
              <p className="font-mono text-xs text-[#1C4E4F] mb-2">01. Base &amp; Knitwear</p>
              <h3 className="text-base font-semibold text-[#141517] mb-2">
                19.5-Micron Merino
              </h3>
              <p className="text-xs text-[#5A5D64] leading-relaxed">
                Regulates core temperature effortlessly in chilly mornings while preventing dampness indoors.
              </p>
            </div>

            <div className="bg-white border border-black/8 p-6">
              <p className="font-mono text-xs text-[#1C4E4F] mb-2">02. Thermal Loft</p>
              <h3 className="text-base font-semibold text-[#141517] mb-2">
                Down &amp; Shearling
              </h3>
              <p className="text-xs text-[#5A5D64] leading-relaxed">
                RDS-certified 800-fill down and Icelandic shearling trap insulating air down to -30°C without excess weight.
              </p>
            </div>

            <div className="bg-white border border-black/8 p-6">
              <p className="font-mono text-xs text-[#1C4E4F] mb-2">03. Storm Shell</p>
              <h3 className="text-base font-semibold text-[#141517] mb-2">
                Gore-Tex Pro Barrier
              </h3>
              <p className="text-xs text-[#5A5D64] leading-relaxed">
                Fully seam-taped 28,000mm waterproof membranes block freezing wind, fog, and winter rain.
              </p>
            </div>

            <div className="sm:col-span-3 bg-white border border-black/8 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#1C4E4F] shrink-0" />
                <p className="text-xs text-[#141517]">
                  <span className="font-semibold">Verified Checkout &amp; Cold-Chain Courier:</span>{' '}
                  Card, bKash, Nagad, or COD with free nationwide delivery over ৳ 2,000.
                </p>
              </div>
              <span className="font-mono text-xs text-[#5A5D64]">
                Promo: AHB10 (10% off)
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
