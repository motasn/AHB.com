import { ArrowRight, Ruler } from 'lucide-react';
import { CATALOG_PRODUCTS, formatBdt } from '../data/catalog.ts';
import { useStore } from '../context/StoreContext.tsx';

export function Hero() {
  const { setSelectedProduct, openSizeGuide, setAudienceFilter } = useStore();
  const leadGarment = CATALOG_PRODUCTS[2]; // Women's Double-Faced Cashmere Coat
  const expeditionGarment = CATALOG_PRODUCTS[0]; // Men's Svalbard Expedition Parka

  return (
    <section id="top" className="border-b border-black/10 bg-[#F9F8F6]">
      <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Narrative Column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#5A5D64] mb-4">
                AHB Winter Archive · Men, Women &amp; Children
              </p>
              <h1
                className="font-display font-semibold tracking-tight text-[#141517] leading-[1.06] mb-6"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.75rem)',
                  textWrap: 'balance',
                }}
              >
                Tailored warmth built for crisp winters and alpine travel.
              </h1>
              <p className="text-base text-[#5A5D64] leading-relaxed max-w-[54ch] mb-8">
                Technical 3-layer storm shells, 800-fill traceable down, and combed merino knitwear engineered by AHB for adult and children&apos;s cold-weather layering.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#collection"
                  onClick={() => setAudienceFilter('All')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#141517] text-white text-sm font-medium hover:bg-[#1C4E4F] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <span>Shop Winter Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => openSizeGuide('Women')}
                  className="inline-flex items-center gap-2 px-5 py-3 border border-black/15 text-sm font-medium text-[#141517] hover:border-black/40 bg-white transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                >
                  <Ruler className="w-4 h-4 text-[#1C4E4F]" />
                  <span>Size Guide &amp; Fit Finder</span>
                </button>
              </div>
            </div>

            {/* Clean unboxed proof strip */}
            <div className="mt-10 pt-6 border-t border-black/10 grid grid-cols-3 gap-6">
              <div>
                <p className="font-mono text-sm font-medium text-[#141517] tabular-nums">-30°C</p>
                <p className="text-xs text-[#5A5D64] mt-1">Certified Thermal Range</p>
              </div>
              <div>
                <p className="font-mono text-sm font-medium text-[#141517] tabular-nums">৳ 2,000+</p>
                <p className="text-xs text-[#5A5D64] mt-1">Free Nationwide Delivery</p>
              </div>
              <div>
                <p className="font-mono text-sm font-medium text-[#141517] tabular-nums">14 Days</p>
                <p className="text-xs text-[#5A5D64] mt-1">Complimentary Size Exchange</p>
              </div>
            </div>
          </div>

          {/* Right Balanced Showcase Column */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
            <button
              type="button"
              onClick={() => setSelectedProduct(leadGarment)}
              className="sm:col-span-7 relative group overflow-hidden bg-[#EFECE6] text-left cursor-pointer min-h-[340px]"
            >
              <img
                src={leadGarment.imageUrl}
                alt={leadGarment.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                <p className="text-xs text-white/80 mb-1">
                  {leadGarment.audience} · {leadGarment.primaryMaterial}
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{leadGarment.name}</span>
                  <span className="font-mono text-xs tabular-nums">
                    {formatBdt(leadGarment.priceCents)}
                  </span>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedProduct(expeditionGarment)}
              className="sm:col-span-5 relative group overflow-hidden bg-[#EFECE6] text-left cursor-pointer min-h-[340px]"
            >
              <img
                src={expeditionGarment.imageUrl}
                alt={expeditionGarment.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                <p className="text-xs text-white/80 mb-1">
                  {expeditionGarment.audience} · {expeditionGarment.thermalRating}
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{expeditionGarment.name}</span>
                  <span className="font-mono text-xs tabular-nums">
                    {formatBdt(expeditionGarment.priceCents)}
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
