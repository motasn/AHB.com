import type { AudienceCategory } from './catalog.ts';

export interface SizeChartRow {
  size: string;
  chestCm: [number, number];
  waistCm: [number, number];
  hipOrHeightCm: [number, number];
  sleeveCm: number;
}

export const SIZE_CHARTS: Record<
  AudienceCategory,
  {
    thirdColumnLabel: string;
    rows: SizeChartRow[];
  }
> = {
  Men: {
    thirdColumnLabel: 'Hip',
    rows: [
      { size: 'XS', chestCm: [86, 91], waistCm: [71, 76], hipOrHeightCm: [86, 91], sleeveCm: 82 },
      { size: 'S', chestCm: [92, 97], waistCm: [77, 82], hipOrHeightCm: [92, 97], sleeveCm: 84 },
      { size: 'M', chestCm: [98, 103], waistCm: [83, 88], hipOrHeightCm: [98, 103], sleeveCm: 86 },
      { size: 'L', chestCm: [104, 110], waistCm: [89, 95], hipOrHeightCm: [104, 110], sleeveCm: 89 },
      { size: 'XL', chestCm: [111, 117], waistCm: [96, 103], hipOrHeightCm: [111, 117], sleeveCm: 91 },
      { size: 'XXL', chestCm: [118, 125], waistCm: [104, 112], hipOrHeightCm: [118, 124], sleeveCm: 93 },
    ],
  },
  Women: {
    thirdColumnLabel: 'Hip',
    rows: [
      { size: 'XS', chestCm: [79, 83], waistCm: [62, 66], hipOrHeightCm: [87, 91], sleeveCm: 76 },
      { size: 'S', chestCm: [84, 88], waistCm: [67, 71], hipOrHeightCm: [92, 96], sleeveCm: 78 },
      { size: 'M', chestCm: [89, 94], waistCm: [72, 77], hipOrHeightCm: [97, 102], sleeveCm: 80 },
      { size: 'L', chestCm: [95, 101], waistCm: [78, 84], hipOrHeightCm: [103, 109], sleeveCm: 82 },
      { size: 'XL', chestCm: [102, 109], waistCm: [85, 92], hipOrHeightCm: [110, 117], sleeveCm: 84 },
    ],
  },
  Children: {
    thirdColumnLabel: 'Child Height',
    rows: [
      { size: '2Y-3Y', chestCm: [53, 56], waistCm: [50, 52], hipOrHeightCm: [92, 98], sleeveCm: 44 },
      { size: '4Y-5Y', chestCm: [57, 60], waistCm: [53, 55], hipOrHeightCm: [104, 110], sleeveCm: 49 },
      { size: '6Y-7Y', chestCm: [61, 65], waistCm: [56, 58], hipOrHeightCm: [116, 122], sleeveCm: 54 },
      { size: '8Y-9Y', chestCm: [66, 70], waistCm: [59, 62], hipOrHeightCm: [128, 134], sleeveCm: 59 },
      { size: '10Y-12Y', chestCm: [71, 78], waistCm: [63, 67], hipOrHeightCm: [140, 152], sleeveCm: 65 },
    ],
  },
};

export function cmToIn(cm: number): string {
  return (cm / 2.54).toFixed(1);
}

export function formatRange(range: [number, number], unit: 'cm' | 'in'): string {
  if (unit === 'cm') {
    return `${range[0]}–${range[1]} cm`;
  }
  return `${cmToIn(range[0])}–${cmToIn(range[1])} in`;
}

export function recommendSize(params: {
  audience: AudienceCategory;
  chestCm?: number;
  heightCm?: number;
  fitPreference: 'Slim' | 'Regular' | 'Heavy Layering';
}): { size: string; rationale: string } {
  const chart = SIZE_CHARTS[params.audience].rows;
  if (params.audience === 'Children') {
    const h = params.heightCm ?? 118;
    const adjustedH = params.fitPreference === 'Heavy Layering' ? h + 4 : h;
    const match =
      chart.find((r) => adjustedH <= r.hipOrHeightCm[1]) ?? chart[chart.length - 1];
    return {
      size: match.size,
      rationale: `Matched to ${h} cm stature${params.fitPreference === 'Heavy Layering' ? ' with extra room for thermal fleece midlayers' : ''}.`,
    };
  }

  const baseChest = params.chestCm ?? (params.audience === 'Men' ? 99 : 89);
  const offset =
    params.fitPreference === 'Slim' ? -2 : params.fitPreference === 'Heavy Layering' ? 4 : 0;
  const targetChest = baseChest + offset;
  const match =
    chart.find((r) => targetChest <= r.chestCm[1]) ?? chart[chart.length - 1];
  return {
    size: match.size,
    rationale: `Based on ${baseChest} cm chest measurement with ${params.fitPreference.toLowerCase()} allowance.`,
  };
}
