export type AudienceCategory = 'Men' | 'Women' | 'Children';

export type WinterMaterial =
  | 'Gore-Tex Pro'
  | '800-Fill Down'
  | 'Merino Wool'
  | 'Cashmere'
  | 'Shearling'
  | 'Recycled Fleece';

export interface ColorOption {
  name: string;
  hex: string;
}

export interface WinterProduct {
  id: string;
  sku: string;
  name: string;
  audience: AudienceCategory;
  garmentType: string;
  primaryMaterial: WinterMaterial;
  materials: WinterMaterial[];
  thermalRating: string;
  thermalMinC: number;
  weightGrams: number;
  priceCents: number;
  colors: ColorOption[];
  sizes: string[];
  composition: string;
  weatherProtection: string;
  description: string;
  careInstructions: string;
  fitNotes: string;
  imageUrl: string;
  stockStatus: 'In Stock' | 'Limited Run';
}

export const ALL_AUDIENCES: AudienceCategory[] = ['Men', 'Women', 'Children'];

export const ALL_MATERIALS: WinterMaterial[] = [
  'Gore-Tex Pro',
  '800-Fill Down',
  'Merino Wool',
  'Cashmere',
  'Shearling',
  'Recycled Fleece',
];

export const MATERIAL_DETAILS: Record<
  WinterMaterial,
  { origin: string; thermalSummary: string; breathability: string }
> = {
  'Gore-Tex Pro': {
    origin: '3-Layer Alpine Membrane',
    thermalSummary: 'Windproof storm barrier down to -30°C when layered',
    breathability: '28,000mm waterproof / RET < 6',
  },
  '800-Fill Down': {
    origin: 'RDS-Certified European Goose Down',
    thermalSummary: 'Maximum warmth-to-weight loft retention',
    breathability: 'High thermal efficiency, compressible baffles',
  },
  'Merino Wool': {
    origin: '19.5-Micron Combed Merino Wool',
    thermalSummary: 'Regulates microclimate wet or dry (-15°C to +12°C)',
    breathability: 'Natural odor resistance & moisture vapor transfer',
  },
  Cashmere: {
    origin: 'Grade-A Inner Mongolian Combed Cashmere',
    thermalSummary: '8x warmer than sheep wool by weight',
    breathability: 'Ultra-soft double-faced brushed drape',
  },
  Shearling: {
    origin: 'Vegetable-Tanned Icelandic Shearling',
    thermalSummary: 'Sub-zero wind shear insulation (-25°C)',
    breathability: 'Natural hollow wool fibers regulate core heat',
  },
  'Recycled Fleece': {
    origin: 'Polartec Post-Consumer Recycled Thermal Pile',
    thermalSummary: 'Quick-drying midlayer & collar warmth (-20°C)',
    breathability: 'High loft airflow with abrasion-resistant face',
  },
};

export const CATALOG_PRODUCTS: WinterProduct[] = [
  {
    id: 'ahb-mens-parka-01',
    sku: 'AHB-M-801',
    name: 'Svalbard Expedition Parka',
    audience: 'Men',
    garmentType: 'Outerwear',
    primaryMaterial: 'Gore-Tex Pro',
    materials: ['Gore-Tex Pro', '800-Fill Down'],
    thermalRating: '-30°C',
    thermalMinC: -30,
    weightGrams: 1180,
    priceCents: 235000,
    colors: [
      { name: 'Obsidian Charcoal', hex: '#1F2226' },
      { name: 'Deep Slate', hex: '#374151' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    composition: '100% 3-Layer Gore-Tex Pro Shell · 800-Fill RDS Goose Down',
    weatherProtection: '28,000mm Waterproof · Fully Seam-Taped · Windproof',
    description:
      'Engineered by AHB for extreme northern winters and high-altitude travel, pairing an abrasion-resistant matte Gore-Tex Pro shell with box-wall baffled 800-fill down.',
    careInstructions:
      'Machine wash cold gentle with down detergent; tumble dry low with wool dryer balls.',
    fitNotes: 'Relaxed expedition cut tailored to layer cleanly over heavyweight knitwear.',
    imageUrl: './src/assets/images/mens_alpine_parka_1796318343147.jpg',
    stockStatus: 'In Stock',
  },
  {
    id: 'ahb-mens-merino-02',
    sku: 'AHB-M-404',
    name: 'Bergen Fisherman Merino Turtleneck',
    audience: 'Men',
    garmentType: 'Knitwear',
    primaryMaterial: 'Merino Wool',
    materials: ['Merino Wool'],
    thermalRating: '-10°C',
    thermalMinC: -10,
    weightGrams: 640,
    priceCents: 125000,
    colors: [
      { name: 'Fjord Navy', hex: '#1B2A4A' },
      { name: 'Heather Stone', hex: '#C6C1B7' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    composition: '100% Extra-Fine 19.5-Micron Combed Merino Wool',
    weatherProtection: 'High Thermal Loft · Moisture-Regulating · Naturally Odor-Resistant',
    description:
      'Knitted in a dense 5-gauge fisherman rib that traps insulating air close to the torso while remaining soft and breathable indoors or outdoors.',
    careInstructions: 'Hand wash cold with mild wool wash or dry clean; dry flat away from direct heat.',
    fitNotes: 'Tailored regular fit with articulated raglan shoulders.',
    imageUrl: './src/assets/images/mens_merino_knit_1796318343148.jpg',
    stockStatus: 'In Stock',
  },
  {
    id: 'ahb-womens-cashmere-03',
    sku: 'AHB-W-902',
    name: 'Aarhus Double-Faced Cashmere Coat',
    audience: 'Women',
    garmentType: 'Outerwear',
    primaryMaterial: 'Cashmere',
    materials: ['Cashmere', 'Merino Wool'],
    thermalRating: '-15°C',
    thermalMinC: -15,
    weightGrams: 980,
    priceCents: 245000,
    colors: [
      { name: 'Warm Camel', hex: '#B68B60' },
      { name: 'Deep Espresso', hex: '#3D2B22' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    composition: '70% Grade-A Mongolian Cashmere · 30% Virgin Merino Wool',
    weatherProtection: 'Dense Wind-Blocking Double Weave · Hand-Finished Seams',
    description:
      'Two layers of brushed cashmere-merino cloth hand-stitched together for weightless structure, finished with horn buttons and a removable storm waist belt.',
    careInstructions: 'Specialist dry clean only; steam lightly and store folded with cedar.',
    fitNotes: 'Fluid tailored drape; take your true size for knitwear layering.',
    imageUrl: './src/assets/images/womens_cashmere_coat_1796318344846.jpg',
    stockStatus: 'Limited Run',
  },
  {
    id: 'ahb-womens-shearling-04',
    sku: 'AHB-W-715',
    name: 'Reykjavik Icelandic Shearling Aviator',
    audience: 'Women',
    garmentType: 'Outerwear',
    primaryMaterial: 'Shearling',
    materials: ['Shearling'],
    thermalRating: '-25°C',
    thermalMinC: -25,
    weightGrams: 1340,
    priceCents: 250000,
    colors: [{ name: 'Oiled Espresso & Cream', hex: '#4A3327' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    composition: '100% Vegetable-Tanned Oiled Suede & Natural Icelandic Shearling',
    weatherProtection: 'Waxed Weather-Resistant Exterior · Sub-Zero Natural Wool Pile',
    description:
      'Constructed from full-pelt Icelandic shearling with brass collar throat latches and storm cuffs that seal out freezing winter gusts.',
    careInstructions: 'Brush suede lightly with a dry nubuck brush; specialist leather clean only.',
    fitNotes: 'Structured waist-length silhouette with comfortable armhole clearance.',
    imageUrl: './src/assets/images/womens_shearling_jacket_1796318344017.jpg',
    stockStatus: 'Limited Run',
  },
  {
    id: 'ahb-kids-storm-05',
    sku: 'AHB-K-310',
    name: 'Tromsø Junior Storm-Shell Parka',
    audience: 'Children',
    garmentType: 'Outerwear',
    primaryMaterial: 'Recycled Fleece',
    materials: ['Recycled Fleece', 'Gore-Tex Pro'],
    thermalRating: '-20°C',
    thermalMinC: -20,
    weightGrams: 580,
    priceCents: 115000,
    colors: [
      { name: 'Nordic Pine', hex: '#1D4339' },
      { name: 'Arctic Slate', hex: '#4B6378' },
    ],
    sizes: ['2Y-3Y', '4Y-5Y', '6Y-7Y', '8Y-9Y', '10Y-12Y'],
    composition: '2-Layer Gore-Tex Waterproof Shell · 300g Recycled Polartec Fleece',
    weatherProtection: '20,000mm Waterproof · Reflective Piping · Snow-Gaiter Cuffs',
    description:
      'Built for active outdoor winters with a plush recycled fleece hood lining, reinforced cuffs, and 3cm grow-with-me sleeve extension pleats.',
    careInstructions: 'Machine wash warm 30°C with mild detergent; line dry or tumble low.',
    fitNotes: 'Roomy active fit engineered for multi-season wear.',
    imageUrl: './src/assets/images/kids_storm_parka_1796318345081.jpg',
    stockStatus: 'In Stock',
  },
  {
    id: 'ahb-kids-puffer-06',
    sku: 'AHB-K-208',
    name: 'Lofoten Kids Down Puffer & Beanie Set',
    audience: 'Children',
    garmentType: 'Outerwear',
    primaryMaterial: '800-Fill Down',
    materials: ['800-Fill Down', 'Merino Wool'],
    thermalRating: '-20°C',
    thermalMinC: -20,
    weightGrams: 460,
    priceCents: 95000,
    colors: [{ name: 'Glacier Slate & Oat', hex: '#627888' }],
    sizes: ['2Y-3Y', '4Y-5Y', '6Y-7Y', '8Y-9Y', '10Y-12Y'],
    composition: '800-Fill Traceable Down · Included 100% Merino Ribbed Beanie',
    weatherProtection: 'PFC-Free Water-Repellent Ripstop · Fleece-Lined Chin Guard',
    description:
      'Featherlight compressible down jacket paired with a matching itch-free merino wool beanie for school mornings and winter family travel.',
    careInstructions: 'Jacket: machine wash cold gentle; Beanie: hand wash cold and dry flat.',
    fitNotes: 'True to age/height chart with draft-blocking elastic hem.',
    imageUrl: './src/assets/images/kids_merino_puffer_1796318345749.jpg',
    stockStatus: 'In Stock',
  },
];

export const PRODUCT_MAP = new Map<string, WinterProduct>(
  CATALOG_PRODUCTS.map((p) => [p.id, p])
);

export const FREE_STANDARD_SHIPPING_THRESHOLD_PAISA = 200000; // ৳ 2,000
export const STANDARD_SHIPPING_FEE_PAISA = 8000; // ৳ 80
export const EXPRESS_SHIPPING_FEE_PAISA = 15000; // ৳ 150

export function formatBdt(paisa: number): string {
  const taka = Math.round(paisa / 100);
  return `৳ ${new Intl.NumberFormat('en-BD', {
    maximumFractionDigits: 0,
  }).format(taka)}`;
}
