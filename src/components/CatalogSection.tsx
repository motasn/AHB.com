import { useState } from 'react';
import { Heart, Ruler, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  ALL_AUDIENCES,
  ALL_MATERIALS,
  formatBdt,
  MATERIAL_DETAILS,
  type AudienceCategory,
  type WinterProduct,
} from '../data/catalog.ts';
import { useStore } from '../context/StoreContext.tsx';

function ProductCard({ product }: { product: WinterProduct }) {
  const { wishlistIds, toggleWishlist, setSelectedProduct, addToCart, setBagOpen } = useStore();
  const [imgFailed, setImgFailed] = useState(false);
  const isSaved = wishlistIds.includes(product.id);
  const defaultSize = product.sizes.includes('M') ? 'M' : product.sizes[1] || product.sizes[0];

  return (
    <article className="group flex flex-col bg-white border border-black/8 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full bg-[#F2F0EC] overflow-hidden">
        {!imgFailed ? (
          <img
            src={product.imageUrl}
            alt={`${product.name} — ${product.audience} ${product.primaryMaterial}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            onClick={() => setSelectedProduct(product)}
            className="w-full h-full object-cover cursor-pointer transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            onClick={() => setSelectedProduct(product)}
            className="w-full h-full flex flex-col items-center justify-center p-6 text-center cursor-pointer bg-gradient-to-br from-[#EFECE6] to-[#E3DFD7]"
          >
            <span className="font-mono text-xs text-[#5A5D64] mb-1">{product.sku}</span>
            <span className="font-display text-base font-medium text-[#141517]">
              {product.name}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => void toggleWishlist(product)}
          aria-label={
            isSaved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          className={`absolute top-3 right-3 w-10 h-10 flex items-center justify-center bg-white/95 border border-black/10 transition-colors cursor-pointer ${
            isSaved ? 'text-[#B91C1C]' : 'text-[#141517] hover:text-[#1C4E4F]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#5A5D64] mb-1.5">
            <span className="truncate">
              {product.audience} · {product.primaryMaterial} ·{' '}
              <span className="font-mono tabular-nums">{product.thermalRating}</span>
            </span>
            {product.stockStatus === 'Limited Run' && (
              <span className="text-[#1C4E4F] font-medium shrink-0">Limited Run</span>
            )}
          </div>

          <h3 className="text-base font-semibold text-[#141517] leading-snug">
            <button
              type="button"
              onClick={() => setSelectedProduct(product)}
              className="text-left hover:text-[#1C4E4F] transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          <div className="flex items-center justify-between gap-2 mt-1.5">
            <p className="text-xs text-[#5A5D64] line-clamp-1">{product.composition}</p>
            <div className="flex items-center gap-1 shrink-0" aria-label="Available colors">
              {product.colors.map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-2.5 h-2.5 rounded-full border border-black/20"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-black/8 flex items-center justify-between gap-3">
          <span className="text-[15px] font-semibold font-mono tabular-nums text-[#141517]">
            {formatBdt(product.priceCents)}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedProduct(product)}
              className="px-3 py-2 text-xs font-medium text-[#141517] border border-black/15 hover:border-black/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => {
                addToCart(product, defaultSize);
                setBagOpen(true);
              }}
              className="px-3.5 py-2 text-xs font-medium bg-[#141517] text-white hover:bg-[#1C4E4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
            >
              Quick Add ({defaultSize})
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function CatalogSection() {
  const {
    audienceFilter,
    setAudienceFilter,
    materialFilter,
    toggleMaterialFilter,
    clearMaterialFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    filteredProducts,
    openSizeGuide,
  } = useStore();

  const audienceOptions: Array<'All' | AudienceCategory> = ['All', ...ALL_AUDIENCES];
  const activeMaterialGuide =
    materialFilter.length === 1 ? MATERIAL_DETAILS[materialFilter[0]] : null;

  return (
    <section id="collection" className="max-w-[1280px] mx-auto px-6 py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#5A5D64] mb-2">
            AHB Winter 2026
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#141517]">
            Outerwear &amp; Thermal Layers
          </h2>
        </div>

        <button
          type="button"
          onClick={() =>
            openSizeGuide(audienceFilter === 'All' ? 'Women' : audienceFilter)
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-black/15 text-xs font-medium text-[#141517] hover:border-black/40 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer min-h-[40px]"
        >
          <Ruler className="w-4 h-4 text-[#1C4E4F]" />
          <span>Compare Men, Women &amp; Children Sizing</span>
        </button>
      </div>

      {/* Primary Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-black/10">
        {/* Audience Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Filter by customer category"
          className="inline-flex items-center p-1 bg-[#EFECE6] self-start"
        >
          {audienceOptions.map((aud) => {
            const active = audienceFilter === aud;
            return (
              <button
                key={aud}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setAudienceFilter(aud)}
                className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                  active
                    ? 'bg-white text-[#141517] shadow-xs'
                    : 'text-[#5A5D64] hover:text-[#141517]'
                }`}
              >
                {aud === 'All' ? 'All Apparel' : aud}
              </button>
            );
          })}
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search className="w-4 h-4 text-[#5A5D64] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search parka, cashmere, merino..."
              aria-label="Search winter clothing"
              className="w-full pl-9 pr-3 py-2 bg-white border border-black/15 text-xs text-[#141517] placeholder:text-[#5A5D64] focus:outline-none focus:border-[#1C4E4F] min-h-[40px]"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-[#5A5D64] whitespace-nowrap">
              Sort
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'warmth')
              }
              className="px-3 py-2 bg-white border border-black/15 text-xs text-[#141517] focus:outline-none focus:border-[#1C4E4F] min-h-[40px] cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="warmth">Coldest Rating First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Material Filter Row */}
      <div className="py-5 border-b border-black/10 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5D64] mr-2">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter by Material:</span>
            </span>

            {ALL_MATERIALS.map((mat) => {
              const isSelected = materialFilter.includes(mat);
              return (
                <button
                  key={mat}
                  type="button"
                  onClick={() => toggleMaterialFilter(mat)}
                  aria-pressed={isSelected}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                    isSelected
                      ? 'bg-[#1C4E4F] text-white border-[#1C4E4F]'
                      : 'bg-white text-[#141517] border-black/15 hover:border-black/40'
                  }`}
                >
                  {mat}
                </button>
              );
            })}

            {materialFilter.length > 0 && (
              <button
                type="button"
                onClick={clearMaterialFilter}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#5A5D64] hover:text-[#141517] cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear materials</span>
              </button>
            )}
          </div>

          <span className="text-xs text-[#5A5D64] font-mono tabular-nums">
            Showing {filteredProducts.length} of 6 garments
          </span>
        </div>

        {activeMaterialGuide && (
          <div className="bg-[#EFECE6] px-4 py-3 text-xs text-[#141517] flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold">{materialFilter[0]}</span>
            <span aria-hidden="true" className="text-[#5A5D64]">·</span>
            <span>{activeMaterialGuide.origin}</span>
            <span aria-hidden="true" className="text-[#5A5D64]">·</span>
            <span className="text-[#5A5D64]">{activeMaterialGuide.thermalSummary}</span>
            <span aria-hidden="true" className="text-[#5A5D64]">·</span>
            <span className="font-mono text-[#1C4E4F]">{activeMaterialGuide.breathability}</span>
          </div>
        )}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-16 text-center bg-white border border-black/8 mt-8 px-6">
          <p className="text-base font-semibold text-[#141517] mb-2">
            No garments match the current filter combination
          </p>
          <p className="text-sm text-[#5A5D64] mb-6">
            Clear your material selection or switch back to All Apparel to view our full winter catalog.
          </p>
          <button
            type="button"
            onClick={() => {
              setAudienceFilter('All');
              clearMaterialFilter();
              setSearchQuery('');
            }}
            className="px-5 py-2.5 bg-[#141517] text-white text-xs font-medium hover:bg-[#1C4E4F] transition-colors cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 mt-8">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
