import {
  CATALOG_PRODUCTS,
  EXPRESS_SHIPPING_FEE_PAISA,
  FREE_STANDARD_SHIPPING_THRESHOLD_PAISA,
  PRODUCT_MAP,
  STANDARD_SHIPPING_FEE_PAISA,
} from '../data/catalog.ts';
import type { TrackedOrder } from '../context/StoreContext.tsx';

const STATIC_ORDERS_KEY = 'ahb_static_orders_v1';

const STAGES = [
  'Order Confirmed',
  'Quality Inspection',
  'Dispatched from Hub',
  'In Transit',
  'Out for Delivery',
  'Delivered',
] as const;

const STAGE_DETAILS: Record<(typeof STAGES)[number], { location: string; detail: string }> = {
  'Order Confirmed': {
    location: 'AHB Banani Flagship Atelier, Dhaka',
    detail: 'Order verified and garment stock reserved.',
  },
  'Quality Inspection': {
    location: 'AHB Thermal & Seam Lab, Dhaka',
    detail: 'Seam-seal integrity, insulation loft, and hardware check passed.',
  },
  'Dispatched from Hub': {
    location: 'Dhaka Central Fulfillment Hub',
    detail: 'Handed over to AHB Priority Courier in weather-sealed packaging.',
  },
  'In Transit': {
    location: 'Regional Transit Hub',
    detail: 'Cleared sorting facility and en route to destination hub.',
  },
  'Out for Delivery': {
    location: 'Local Delivery Courier',
    detail: 'Assigned to courier rider for doorstep delivery today.',
  },
  Delivered: {
    location: 'Destination Address',
    detail: 'Delivered and signed by recipient.',
  },
};

function luhnCheck(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number.parseInt(digits.charAt(i), 10);
    if (Number.isNaN(digit)) return false;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^5[1-5]/.test(digits) || /^2(2[2-9]|[3-6]|7[01]|720)/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return 'Card';
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = '';
  for (let i = 0; i < 64; i++) {
    hash += ((input.charCodeAt(i % input.length) + i * 17) % 16).toString(16);
  }
  return hash;
}

function getSeedOrders(): Record<string, TrackedOrder & { customerEmail?: string }> {
  const now = Date.now();
  return {
    'AHB-2026-4108': {
      orderNumber: 'AHB-2026-4108',
      isDemo: true,
      customerName: 'Nusrat Jahan',
      customerEmail: 'demo@ahb-atelier.com',
      shippingCity: 'Dhaka',
      shippingCountry: 'Bangladesh',
      shippingLine1Masked: 'Road 11, Banani ••',
      status: 'In Transit',
      carrier: 'AHB Priority Courier',
      estimatedDelivery: 'Tomorrow by 18:00',
      subtotalCents: 360000,
      discountCents: 0,
      shippingCents: 0,
      taxCents: 18000,
      totalCents: 378000,
      paymentMethodSummary: 'bKash •••• 7842',
      paymentReceiptHash: 'a3e8f1c9024b7d6510e48a3b290c4f1d2e8976a12c34b567890123456789abcd',
      items: [
        {
          productId: CATALOG_PRODUCTS[2].id,
          productName: CATALOG_PRODUCTS[2].name,
          audience: CATALOG_PRODUCTS[2].audience,
          material: CATALOG_PRODUCTS[2].primaryMaterial,
          size: 'M',
          quantity: 1,
          unitPriceCents: CATALOG_PRODUCTS[2].priceCents,
          imageUrl: CATALOG_PRODUCTS[2].imageUrl,
        },
        {
          productId: CATALOG_PRODUCTS[4].id,
          productName: CATALOG_PRODUCTS[4].name,
          audience: CATALOG_PRODUCTS[4].audience,
          material: CATALOG_PRODUCTS[4].primaryMaterial,
          size: '6Y-7Y',
          quantity: 1,
          unitPriceCents: CATALOG_PRODUCTS[4].priceCents,
          imageUrl: CATALOG_PRODUCTS[4].imageUrl,
        },
      ],
      events: [
        {
          status: 'Order Confirmed',
          ...STAGE_DETAILS['Order Confirmed'],
          timestamp: new Date(now - 24 * 3600 * 1000).toISOString(),
        },
        {
          status: 'Quality Inspection',
          ...STAGE_DETAILS['Quality Inspection'],
          timestamp: new Date(now - 18 * 3600 * 1000).toISOString(),
        },
        {
          status: 'Dispatched from Hub',
          ...STAGE_DETAILS['Dispatched from Hub'],
          timestamp: new Date(now - 10 * 3600 * 1000).toISOString(),
        },
        {
          status: 'In Transit',
          location: 'Gulshan Distribution Zone, Dhaka',
          detail: STAGE_DETAILS['In Transit'].detail,
          timestamp: new Date(now - 3 * 3600 * 1000).toISOString(),
        },
      ],
      updatedAt: new Date(now - 3 * 3600 * 1000).toISOString(),
    },
    'AHB-2026-3902': {
      orderNumber: 'AHB-2026-3902',
      isDemo: true,
      customerName: 'Tanvir Ahmed',
      customerEmail: 'demo@ahb-atelier.com',
      shippingCity: 'Chattogram',
      shippingCountry: 'Bangladesh',
      shippingLine1Masked: 'Nasirabad Housing ••',
      status: 'Delivered',
      carrier: 'AHB Priority Courier',
      estimatedDelivery: 'Delivered',
      subtotalCents: 235000,
      discountCents: 23500,
      shippingCents: 0,
      taxCents: 10575,
      totalCents: 222075,
      paymentMethodSummary: 'Visa •••• 4242',
      paymentReceiptHash: 'b7d2c4e81920a4f13b92c871e45f61209a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d',
      items: [
        {
          productId: CATALOG_PRODUCTS[0].id,
          productName: CATALOG_PRODUCTS[0].name,
          audience: CATALOG_PRODUCTS[0].audience,
          material: CATALOG_PRODUCTS[0].primaryMaterial,
          size: 'L',
          quantity: 1,
          unitPriceCents: CATALOG_PRODUCTS[0].priceCents,
          imageUrl: CATALOG_PRODUCTS[0].imageUrl,
        },
      ],
      events: STAGES.map((st, idx) => ({
        status: st,
        ...STAGE_DETAILS[st],
        timestamp: new Date(now - (72 - idx * 12) * 3600 * 1000).toISOString(),
      })),
      updatedAt: new Date(now - 12 * 3600 * 1000).toISOString(),
    },
  };
}

function loadStaticOrders(): Record<string, TrackedOrder & { customerEmail?: string }> {
  const seeds = getSeedOrders();
  try {
    const raw = localStorage.getItem(STATIC_ORDERS_KEY);
    if (!raw) return seeds;
    const saved = JSON.parse(raw) as Record<string, TrackedOrder & { customerEmail?: string }>;
    return { ...seeds, ...saved };
  } catch {
    return seeds;
  }
}

function saveStaticOrders(orders: Record<string, TrackedOrder & { customerEmail?: string }>) {
  try {
    localStorage.setItem(STATIC_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota issues
  }
}

export function createStaticIntent(body: {
  items: Array<{ productId: string; size: string; quantity: number }>;
  shippingMethod: 'standard' | 'express';
  promoCode?: string;
}) {
  let subtotalCents = 0;
  const verifiedItems = body.items.map((raw) => {
    const prod = PRODUCT_MAP.get(raw.productId);
    if (!prod) throw new Error(`Unknown product: ${raw.productId}`);
    subtotalCents += prod.priceCents * raw.quantity;
    return {
      productId: prod.id,
      productName: prod.name,
      audience: prod.audience,
      material: prod.primaryMaterial,
      size: raw.size,
      quantity: raw.quantity,
      unitPriceCents: prod.priceCents,
      imageUrl: prod.imageUrl,
    };
  });

  const promo = (body.promoCode || '').trim().toUpperCase();
  const promoApplied = promo === 'AHB10' || promo === 'WINTER10';
  const discountCents = promoApplied ? Math.round(subtotalCents * 0.1) : 0;
  const netSubtotal = subtotalCents - discountCents;
  const shippingCents =
    body.shippingMethod === 'express'
      ? EXPRESS_SHIPPING_FEE_PAISA
      : netSubtotal >= FREE_STANDARD_SHIPPING_THRESHOLD_PAISA
      ? 0
      : STANDARD_SHIPPING_FEE_PAISA;
  const taxCents = Math.round(netSubtotal * 0.05);
  const totalCents = netSubtotal + shippingCents + taxCents;

  const intentData = {
    shippingMethod: body.shippingMethod,
    promoApplied,
    subtotalCents,
    discountCents,
    shippingCents,
    taxCents,
    totalCents,
    items: verifiedItems,
  };

  return {
    intentToken: `static.${btoa(unescape(encodeURIComponent(JSON.stringify(intentData))))}`,
    promoApplied,
    subtotalCents,
    discountCents,
    shippingCents,
    taxCents,
    totalCents,
  };
}

export async function confirmStaticOrder(body: {
  intentToken: string;
  paymentMethod: 'card' | 'mobile_wallet' | 'cod';
  card?: { holderName: string; number: string; expiry: string; cvc: string };
  wallet?: { provider: string; mobileNumber: string; verificationPin: string };
  shipping: {
    fullName: string;
    email: string;
    phone: string;
    line1: string;
    city: string;
    postalCode: string;
    country: string;
  };
}): Promise<{ order: TrackedOrder; trackingAccessToken: string }> {
  const encoded = body.intentToken.replace(/^static\./, '');
  const intent = JSON.parse(decodeURIComponent(escape(atob(encoded)))) as {
    shippingMethod: string;
    subtotalCents: number;
    discountCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    items: TrackedOrder['items'];
  };

  let paymentMethodSummary = 'Cash on Delivery (COD)';
  if (body.paymentMethod === 'card' && body.card) {
    const digits = body.card.number.replace(/[\s-]/g, '');
    if (!/^\d{13,19}$/.test(digits) || !luhnCheck(digits)) {
      throw new Error('Card number failed validation. Check digits and try again.');
    }
    if (!/^(0[1-9]|1[0-2])\/(\d{2})$/.test(body.card.expiry.trim())) {
      throw new Error('Card expiry must be in MM/YY format.');
    }
    if (!/^\d{3,4}$/.test(body.card.cvc.trim())) {
      throw new Error('Security code (CVC) must be 3 or 4 digits.');
    }
    paymentMethodSummary = `${detectCardBrand(digits)} •••• ${digits.slice(-4)}`;
  } else if (body.paymentMethod === 'mobile_wallet' && body.wallet) {
    const mobile = body.wallet.mobileNumber.replace(/[\s-]/g, '');
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(mobile)) {
      throw new Error('Enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).');
    }
    if (!/^\d{4,6}$/.test(body.wallet.verificationPin.trim())) {
      throw new Error('Enter a 4–6 digit mobile wallet verification code.');
    }
    paymentMethodSummary = `${body.wallet.provider} •••• ${mobile.slice(-4)}`;
  }

  const orderNumber = `AHB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const nowIso = new Date().toISOString();
  const paymentReceiptHash = await sha256Hex(`${orderNumber}:${intent.totalCents}:${nowIso}`);
  const trackingAccessToken = await sha256Hex(`track:${orderNumber}`);
  const line1Trim = body.shipping.line1.trim();

  const order: TrackedOrder & { customerEmail?: string } = {
    orderNumber,
    isDemo: false,
    customerName: body.shipping.fullName.trim(),
    customerEmail: body.shipping.email.trim(),
    shippingCity: body.shipping.city.trim(),
    shippingCountry: body.shipping.country.trim(),
    shippingLine1Masked:
      line1Trim.length > 6 ? `${line1Trim.slice(0, 6)}•••` : `${line1Trim.slice(0, 2)}•••`,
    status: 'Order Confirmed',
    carrier:
      intent.shippingMethod === 'express' ? 'AHB Priority Air Express' : 'AHB Priority Courier',
    estimatedDelivery:
      intent.shippingMethod === 'express' ? 'Next business day' : '2–4 business days',
    subtotalCents: intent.subtotalCents,
    discountCents: intent.discountCents,
    shippingCents: intent.shippingCents,
    taxCents: intent.taxCents,
    totalCents: intent.totalCents,
    paymentMethodSummary,
    paymentReceiptHash,
    items: intent.items,
    events: [
      {
        status: 'Order Confirmed',
        ...STAGE_DETAILS['Order Confirmed'],
        timestamp: nowIso,
      },
    ],
    updatedAt: nowIso,
  };

  const orders = loadStaticOrders();
  orders[orderNumber] = order;
  saveStaticOrders(orders);

  return { order, trackingAccessToken };
}

export async function lookupStaticOrder(opts: {
  orderNumber: string;
  email?: string;
  token?: string;
  demo?: boolean;
}): Promise<{ order: TrackedOrder; trackingAccessToken: string }> {
  const orders = loadStaticOrders();
  const order = orders[opts.orderNumber.toUpperCase()];
  if (!order) {
    throw new Error('No order found with that order number.');
  }
  const expectedToken = await sha256Hex(`track:${order.orderNumber}`);
  const allowed =
    (order.isDemo && opts.demo) ||
    (opts.token && opts.token === expectedToken) ||
    (opts.email &&
      order.customerEmail &&
      opts.email.trim().toLowerCase() === order.customerEmail.toLowerCase());

  if (!allowed) {
    throw new Error('Please enter the email address used at checkout to view this order.');
  }
  return { order, trackingAccessToken: expectedToken };
}

export function advanceStaticOrder(orderNumber: string): TrackedOrder {
  const orders = loadStaticOrders();
  const order = orders[orderNumber.toUpperCase()];
  if (!order) throw new Error('Order not found.');
  const idx = STAGES.indexOf(order.status as (typeof STAGES)[number]);
  if (idx !== -1 && idx < STAGES.length - 1) {
    const nextStatus = STAGES[idx + 1];
    const nowIso = new Date().toISOString();
    order.status = nextStatus;
    order.updatedAt = nowIso;
    order.events.push({
      status: nextStatus,
      ...STAGE_DETAILS[nextStatus],
      timestamp: nowIso,
    });
    orders[order.orderNumber] = order;
    saveStaticOrders(orders);
  }
  return order;
}
