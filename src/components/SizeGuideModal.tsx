import { useState } from 'react';
import { Ruler, X } from 'lucide-react';
import { ALL_AUDIENCES, type AudienceCategory } from '../data/catalog.ts';
import { formatRange, recommendSize, SIZE_CHARTS } from '../data/sizeGuide.ts';
import { useStore } from '../context/StoreContext.tsx';

export function SizeGuideModal() {
  const { sizeGuideOpen, sizeGuideAudience, openSizeGuide, closeSizeGuide } = useStore();
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const [chestInput, setChestInput] = useState<number>(98);
  const [childHeightInput, setChildHeightInput] = useState<number>(120);
  const [fitPref, setFitPref] = useState<'Slim' | 'Regular' | 'Heavy Layering'>('Regular');

  if (!sizeGuideOpen) return null;

  const activeAudience: AudienceCategory = sizeGuideAudience;
  const chart = SIZE_CHARTS[activeAudience];
  const recommendation = recommendSize({
    audience: activeAudience,
    chestCm: chestInput,
    heightCm: childHeightInput,
    fitPreference: fitPref,
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-guide-title"
    >
      <div className="bg-[#F9F8F6] border border-black/15 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-[#F9F8F6] border-b border-black/10 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-4 h-4 text-[#1C4E4F]" />
            <h2 id="size-guide-title" className="font-display text-lg font-semibold text-[#141517]">
              Winter Apparel Size Guide &amp; Fit Calculator
            </h2>
          </div>
          <button
            type="button"
            onClick={closeSizeGuide}
            aria-label="Close size guide"
            className="w-10 h-10 flex items-center justify-center text-[#5A5D64] hover:text-[#141517] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* Audience + Unit controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex p-1 bg-[#EFECE6]" role="tablist">
              {ALL_AUDIENCES.map((aud) => (
                <button
                  key={aud}
                  type="button"
                  role="tab"
                  aria-selected={activeAudience === aud}
                  onClick={() => openSizeGuide(aud)}
                  className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeAudience === aud
                      ? 'bg-white text-[#141517] shadow-xs'
                      : 'text-[#5A5D64] hover:text-[#141517]'
                  }`}
                >
                  {aud}
                </button>
              ))}
            </div>

            <div className="inline-flex p-1 bg-[#EFECE6]">
              {(['cm', 'in'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-3 py-1.5 text-xs font-mono font-medium uppercase cursor-pointer transition-colors ${
                    unit === u
                      ? 'bg-white text-[#141517] shadow-xs'
                      : 'text-[#5A5D64] hover:text-[#141517]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* Measurement Table */}
          <div className="bg-white border border-black/10 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/10 bg-[#F2F0EC] text-[#5A5D64]">
                  <th className="py-3 px-4 font-semibold">Size</th>
                  <th className="py-3 px-4 font-semibold">Chest</th>
                  <th className="py-3 px-4 font-semibold">Waist</th>
                  <th className="py-3 px-4 font-semibold">{chart.thirdColumnLabel}</th>
                  <th className="py-3 px-4 font-semibold">Sleeve Length</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8 font-mono tabular-nums">
                {chart.rows.map((row) => {
                  const isRecommended = row.size === recommendation.size;
                  return (
                    <tr
                      key={row.size}
                      className={isRecommended ? 'bg-[#1C4E4F]/8 font-medium' : 'hover:bg-[#F9F8F6]'}
                    >
                      <td className="py-3 px-4 font-sans font-semibold text-[#141517]">
                        {row.size}
                        {isRecommended && (
                          <span className="ml-2 text-[11px] font-medium text-[#1C4E4F]">
                            (Suggested)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#141517]">
                        {formatRange(row.chestCm, unit)}
                      </td>
                      <td className="py-3 px-4 text-[#141517]">
                        {formatRange(row.waistCm, unit)}
                      </td>
                      <td className="py-3 px-4 text-[#141517]">
                        {formatRange(row.hipOrHeightCm, unit)}
                      </td>
                      <td className="py-3 px-4 text-[#5A5D64]">
                        {unit === 'cm'
                          ? `${row.sleeveCm} cm`
                          : `${(row.sleeveCm / 2.54).toFixed(1)} in`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Interactive Fit Calculator */}
          <div className="bg-white border border-black/10 p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="text-sm font-semibold text-[#141517]">
                  Personal Fit Calculator ({activeAudience})
                </h3>
                <p className="text-xs text-[#5A5D64] mt-0.5">
                  Adjust measurements and winter layering preference to highlight your ideal size above.
                </p>
              </div>
              <div className="bg-[#1C4E4F] text-white px-4 py-2 text-right shrink-0">
                <p className="text-[11px] text-white/80">Recommended Size</p>
                <p className="font-mono text-base font-semibold">{recommendation.size}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {activeAudience === 'Children' ? (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="child-height-range" className="font-medium text-[#141517]">
                      Child Height
                    </label>
                    <span className="font-mono tabular-nums text-[#5A5D64]">
                      {childHeightInput} cm ({(childHeightInput / 2.54).toFixed(1)} in)
                    </span>
                  </div>
                  <input
                    id="child-height-range"
                    type="range"
                    min={90}
                    max={154}
                    value={childHeightInput}
                    onChange={(e) => setChildHeightInput(Number(e.target.value))}
                    className="w-full accent-[#1C4E4F] cursor-pointer"
                  />
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="chest-range" className="font-medium text-[#141517]">
                      Chest Circumference
                    </label>
                    <span className="font-mono tabular-nums text-[#5A5D64]">
                      {chestInput} cm ({(chestInput / 2.54).toFixed(1)} in)
                    </span>
                  </div>
                  <input
                    id="chest-range"
                    type="range"
                    min={78}
                    max={125}
                    value={chestInput}
                    onChange={(e) => setChestInput(Number(e.target.value))}
                    className="w-full accent-[#1C4E4F] cursor-pointer"
                  />
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-[#141517] mb-2">Layering Preference</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['Slim', 'Regular', 'Heavy Layering'] as const).map((pref) => (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => setFitPref(pref)}
                      className={`px-2.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        fitPref === pref
                          ? 'bg-[#141517] text-white border-[#141517]'
                          : 'bg-[#F9F8F6] text-[#141517] border-black/15 hover:border-black/40'
                      }`}
                    >
                      {pref}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className="text-xs text-[#5A5D64] mt-4 pt-4 border-t border-black/8">
              {recommendation.rationale}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
