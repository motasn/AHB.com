import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  CATALOG_PRODUCTS,
  EXPRESS_SHIPPING_FEE_PAISA,
  FREE_STANDARD_SHIPPING_THRESHOLD_PAISA,
  PRODUCT_MAP,
  STANDARD_SHIPPING_FEE_PAISA,
} from './src/data/catalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SIGNING_SECRET =
  process.env.PAYMENT_SIGNING_SECRET && process.env.PAYMENT_SIGNING_SECRET.length >= 16
    ? process.env.PAYMENT_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

export type OrderStatus =
  | 'Order Confirmed'
  | 'Quality Inspection'
  | 'Dispatched from Hub'
  | 'In Transit'
  | 'Out for Delivery'
  | 'Delivered';

const ORDER_STAGES: OrderStatus[] = [
  'Order Confirmed',
  'Quality Inspection',
  'Dispatched from Hub',
  'In Transit',
  'Out for Delivery',
  'Delivered',
];

const STAGE_LOCATIONS: Record<OrderStatus, { location: string; detail: string }> = {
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

interface OrderLineItemRecord {
  productId: string;
  productName: string;
  audience: string;
  material: string;
  size: string;
  quantity: number;
  unitPriceCents: number;
  imageUrl: string;
}

interface TrackingEvent {
  status: OrderStatus;
  location: string;
  detail: string;
  timestamp: string;
}

interface TrackedOrderRecord {
  orderNumber: string;
  isDemo: boolean;
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingCountry: string;
  shippingLine1Masked: string;
  status: OrderStatus;
  carrier: string;
  estimatedDelivery: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  paymentMethodSummary: string;
  paymentReceiptHash: string;
  items: OrderLineItemRecord[];
  events: TrackingEvent[];
  updatedAt: string;
}

const liveOrders = new Map<string, TrackedOrderRecord>();
const sseSubscribers = new Map<string, Set<Response>>();

function signData(payloadBase64: string): string {
  return crypto.createHmac('sha256', SIGNING_SECRET).update(payloadBase64).digest('hex');
}

function verifySignature(payloadBase64: string, signatureHex: string): boolean {
  const expectedHex = signData(payloadBase64);
  const a = Buffer.from(expectedHex, 'hex');
  const b = Buffer.from(signatureHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createTrackingToken(orderNumber: string): string {
  return crypto.createHmac('sha256', SIGNING_SECRET).update(`track:${orderNumber}`).digest('hex');
}

function verifyTrackingToken(orderNumber: string, token: string): boolean {
  const expected = createTrackingToken(orderNumber);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(token, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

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

function sanitizeOrderForClient(order: TrackedOrderRecord) {
  return {
    orderNumber: order.orderNumber,
    isDemo: order.isDemo,
    customerName: order.customerName,
    shippingCity: order.shippingCity,
    shippingCountry: order.shippingCountry,
    shippingLine1Masked: order.shippingLine1Masked,
    status: order.status,
    carrier: order.carrier,
    estimatedDelivery: order.estimatedDelivery,
    subtotalCents: order.subtotalCents,
    discountCents: order.discountCents,
    shippingCents: order.shippingCents,
    taxCents: order.taxCents,
    totalCents: order.totalCents,
    paymentMethodSummary: order.paymentMethodSummary,
    paymentReceiptHash: order.paymentReceiptHash,
    items: order.items,
    events: order.events,
    updatedAt: order.updatedAt,
  };
}

function broadcastOrderUpdate(order: TrackedOrderRecord) {
  const subs = sseSubscribers.get(order.orderNumber);
  if (!subs || subs.size === 0) return;
  const payload = JSON.stringify(sanitizeOrderForClient(order));
  for (const res of subs) {
    res.write(`event: order_update\ndata: ${payload}\n\n`);
  }
}

function advanceOrderStage(order: TrackedOrderRecord): boolean {
  const currentIdx = ORDER_STAGES.indexOf(order.status);
  if (currentIdx === -1 || currentIdx >= ORDER_STAGES.length - 1) {
    return false;
  }
  const nextStatus = ORDER_STAGES[currentIdx + 1];
  const meta = STAGE_LOCATIONS[nextStatus];
  const nowIso = new Date().toISOString();
  order.status = nextStatus;
  order.updatedAt = nowIso;
  order.events.push({
    status: nextStatus,
    location: meta.location,
    detail: meta.detail,
    timestamp: nowIso,
  });
  broadcastOrderUpdate(order);
  return true;
}

function seedDemoOrders() {
  const now = Date.now();
  const demo1: TrackedOrderRecord = {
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
    paymentReceiptHash: signData('AHB-2026-4108:378000'),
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
        location: STAGE_LOCATIONS['Order Confirmed'].location,
        detail: STAGE_LOCATIONS['Order Confirmed'].detail,
        timestamp: new Date(now - 24 * 3600 * 1000).toISOString(),
      },
      {
        status: 'Quality Inspection',
        location: STAGE_LOCATIONS['Quality Inspection'].location,
        detail: STAGE_LOCATIONS['Quality Inspection'].detail,
        timestamp: new Date(now - 18 * 3600 * 1000).toISOString(),
      },
      {
        status: 'Dispatched from Hub',
        location: STAGE_LOCATIONS['Dispatched from Hub'].location,
        detail: STAGE_LOCATIONS['Dispatched from Hub'].detail,
        timestamp: new Date(now - 10 * 3600 * 1000).toISOString(),
      },
      {
        status: 'In Transit',
        location: 'Gulshan Distribution Zone, Dhaka',
        detail: STAGE_LOCATIONS['In Transit'].detail,
        timestamp: new Date(now - 3 * 3600 * 1000).toISOString(),
      },
    ],
    updatedAt: new Date(now - 3 * 3600 * 1000).toISOString(),
  };

  const demo2: TrackedOrderRecord = {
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
    paymentReceiptHash: signData('AHB-2026-3902:222075'),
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
    events: ORDER_STAGES.map((st, idx) => ({
      status: st,
      location: STAGE_LOCATIONS[st].location,
      detail: STAGE_LOCATIONS[st].detail,
      timestamp: new Date(now - (72 - idx * 12) * 3600 * 1000).toISOString(),
    })),
    updatedAt: new Date(now - 12 * 3600 * 1000).toISOString(),
  };

  liveOrders.set(demo1.orderNumber, demo1);
  liveOrders.set(demo2.orderNumber, demo2);
}

seedDemoOrders();

function isAuthorizedOrderAccess(order: TrackedOrderRecord, req: Request): boolean {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
  const demoFlag = req.query.demo === '1';

  if (order.isDemo && demoFlag) return true;
  if (token && /^[a-f0-9]{64}$/.test(token) && verifyTrackingToken(order.orderNumber, token)) {
    return true;
  }
  if (email && email === order.customerEmail.toLowerCase()) {
    return true;
  }
  return false;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/payments/create-intent', (req: Request, res: Response) => {
    const body = req.body as {
      items?: Array<{ productId?: unknown; size?: unknown; quantity?: unknown }>;
      shippingMethod?: unknown;
      promoCode?: unknown;
    };

    if (!body || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 20) {
      res.status(400).json({ error: 'Bag must contain between 1 and 20 items.' });
      return;
    }

    const verifiedItems: OrderLineItemRecord[] = [];
    let subtotalCents = 0;

    for (const rawItem of body.items) {
      if (
        typeof rawItem.productId !== 'string' ||
        typeof rawItem.size !== 'string' ||
        typeof rawItem.quantity !== 'number' ||
        !Number.isInteger(rawItem.quantity) ||
        rawItem.quantity < 1 ||
        rawItem.quantity > 20
      ) {
        res.status(400).json({ error: 'Invalid bag item payload.' });
        return;
      }
      const product = PRODUCT_MAP.get(rawItem.productId);
      if (!product) {
        res.status(400).json({ error: `Unknown product: ${rawItem.productId}` });
        return;
      }
      if (!product.sizes.includes(rawItem.size)) {
        res.status(400).json({ error: `Invalid size ${rawItem.size} for ${product.name}` });
        return;
      }
      subtotalCents += product.priceCents * rawItem.quantity;
      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        audience: product.audience,
        material: product.primaryMaterial,
        size: rawItem.size,
        quantity: rawItem.quantity,
        unitPriceCents: product.priceCents,
        imageUrl: product.imageUrl,
      });
    }

    const shippingMethod = body.shippingMethod === 'express' ? 'express' : 'standard';
    const promoInput =
      typeof body.promoCode === 'string' ? body.promoCode.trim().toUpperCase() : '';
    const promoApplied = promoInput === 'AHB10' || promoInput === 'WINTER10';
    const discountCents = promoApplied ? Math.round(subtotalCents * 0.1) : 0;
    const netSubtotal = subtotalCents - discountCents;
    const shippingCents =
      shippingMethod === 'express'
        ? EXPRESS_SHIPPING_FEE_PAISA
        : netSubtotal >= FREE_STANDARD_SHIPPING_THRESHOLD_PAISA
        ? 0
        : STANDARD_SHIPPING_FEE_PAISA;
    const taxCents = Math.round(netSubtotal * 0.05);
    const totalCents = netSubtotal + shippingCents + taxCents;

    const intentPayload = {
      nonce: crypto.randomBytes(8).toString('hex'),
      issuedAt: Date.now(),
      expiresAt: Date.now() + 15 * 60 * 1000,
      shippingMethod,
      promoApplied,
      subtotalCents,
      discountCents,
      shippingCents,
      taxCents,
      totalCents,
      items: verifiedItems,
    };

    const payloadBase64 = Buffer.from(JSON.stringify(intentPayload), 'utf8').toString('base64url');
    const signature = signData(payloadBase64);
    const intentToken = `${payloadBase64}.${signature}`;

    res.json({
      intentToken,
      promoApplied,
      subtotalCents,
      discountCents,
      shippingCents,
      taxCents,
      totalCents,
      expiresAt: intentPayload.expiresAt,
    });
  });

  app.post('/api/payments/confirm', (req: Request, res: Response) => {
    const body = req.body as {
      intentToken?: unknown;
      paymentMethod?: unknown;
      card?: {
        number?: unknown;
        expiry?: unknown;
        cvc?: unknown;
        holderName?: unknown;
      };
      wallet?: {
        provider?: unknown;
        mobileNumber?: unknown;
        verificationPin?: unknown;
      };
      shipping?: {
        fullName?: unknown;
        email?: unknown;
        phone?: unknown;
        line1?: unknown;
        city?: unknown;
        postalCode?: unknown;
        country?: unknown;
      };
    };

    if (!body || typeof body.intentToken !== 'string' || !body.intentToken.includes('.')) {
      res.status(400).json({ error: 'Missing or malformed payment intent token.' });
      return;
    }

    const parts = body.intentToken.split('.');
    if (parts.length !== 2) {
      res.status(400).json({ error: 'Invalid payment intent format.' });
      return;
    }

    const [payloadBase64, signatureHex] = parts;
    if (!/^[a-f0-9]+$/.test(signatureHex) || !verifySignature(payloadBase64, signatureHex)) {
      res.status(403).json({ error: 'Payment integrity verification failed.' });
      return;
    }

    let intent: {
      expiresAt: number;
      shippingMethod: string;
      subtotalCents: number;
      discountCents: number;
      shippingCents: number;
      taxCents: number;
      totalCents: number;
      items: OrderLineItemRecord[];
    };

    try {
      intent = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf8'));
    } catch {
      res.status(400).json({ error: 'Corrupted payment intent payload.' });
      return;
    }

    if (Date.now() > intent.expiresAt) {
      res.status(400).json({ error: 'Payment session expired. Please review your bag and try again.' });
      return;
    }

    const ship = body.shipping;
    if (
      !ship ||
      typeof ship.fullName !== 'string' ||
      ship.fullName.trim().length < 2 ||
      ship.fullName.trim().length > 100 ||
      typeof ship.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ship.email.trim()) ||
      ship.email.trim().length > 150 ||
      typeof ship.phone !== 'string' ||
      ship.phone.trim().length < 7 ||
      ship.phone.trim().length > 20 ||
      typeof ship.line1 !== 'string' ||
      ship.line1.trim().length < 3 ||
      ship.line1.trim().length > 150 ||
      typeof ship.city !== 'string' ||
      ship.city.trim().length < 1 ||
      ship.city.trim().length > 100 ||
      typeof ship.postalCode !== 'string' ||
      ship.postalCode.trim().length < 2 ||
      ship.postalCode.trim().length > 20 ||
      typeof ship.country !== 'string' ||
      ship.country.trim().length < 2 ||
      ship.country.trim().length > 80
    ) {
      res.status(400).json({ error: 'Please complete all required delivery and contact fields.' });
      return;
    }

    let paymentMethodSummary = '';
    if (body.paymentMethod === 'card') {
      const card = body.card;
      if (
        !card ||
        typeof card.number !== 'string' ||
        typeof card.expiry !== 'string' ||
        typeof card.cvc !== 'string' ||
        typeof card.holderName !== 'string' ||
        card.holderName.trim().length < 2
      ) {
        res.status(400).json({ error: 'Please complete all card payment fields.' });
        return;
      }

      const digits = card.number.replace(/[\s-]/g, '');
      if (!/^\d{13,19}$/.test(digits) || !luhnCheck(digits)) {
        res.status(400).json({ error: 'Card number failed validation. Check digits and try again.' });
        return;
      }

      const expMatch = card.expiry.trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
      if (!expMatch) {
        res.status(400).json({ error: 'Card expiry must be in MM/YY format.' });
        return;
      }

      const expMonth = Number.parseInt(expMatch[1], 10);
      const expYear = 2000 + Number.parseInt(expMatch[2], 10);
      const nowDate = new Date();
      const currentYear = nowDate.getUTCFullYear();
      const currentMonth = nowDate.getUTCMonth() + 1;
      if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
        res.status(400).json({ error: 'Card is expired. Please use a valid card.' });
        return;
      }

      const cvcDigits = card.cvc.trim();
      if (!/^\d{3,4}$/.test(cvcDigits)) {
        res.status(400).json({ error: 'Security code (CVC) must be 3 or 4 digits.' });
        return;
      }

      const brand = detectCardBrand(digits);
      const last4 = digits.slice(-4);
      paymentMethodSummary = `${brand} •••• ${last4}`;
    } else if (body.paymentMethod === 'mobile_wallet') {
      const wallet = body.wallet;
      const provider = wallet?.provider === 'Nagad' ? 'Nagad' : 'bKash';
      const mobile = typeof wallet?.mobileNumber === 'string' ? wallet.mobileNumber.replace(/[\s-]/g, '') : '';
      const pin = typeof wallet?.verificationPin === 'string' ? wallet.verificationPin.trim() : '';

      if (!/^(\+?88)?01[3-9]\d{8}$/.test(mobile)) {
        res.status(400).json({ error: 'Enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).' });
        return;
      }
      if (!/^\d{4,6}$/.test(pin)) {
        res.status(400).json({ error: 'Enter a 4–6 digit mobile wallet verification code.' });
        return;
      }
      paymentMethodSummary = `${provider} •••• ${mobile.slice(-4)}`;
    } else if (body.paymentMethod === 'cod') {
      paymentMethodSummary = 'Cash on Delivery (COD)';
    } else {
      res.status(400).json({ error: 'Unsupported payment method.' });
      return;
    }

    let orderNumber = '';
    for (let attempt = 0; attempt < 10; attempt++) {
      const suffix = crypto.randomInt(1000, 9999);
      const candidate = `AHB-2026-${suffix}`;
      if (!liveOrders.has(candidate)) {
        orderNumber = candidate;
        break;
      }
    }
    if (!orderNumber) {
      orderNumber = `AHB-2026-${Date.now().toString().slice(-4)}`;
    }

    const nowIso = new Date().toISOString();
    const paymentReceiptHash = signData(`${orderNumber}:${intent.totalCents}:${nowIso}`);
    const trackingAccessToken = createTrackingToken(orderNumber);

    const trimmedLine1 = ship.line1.trim();
    const shippingLine1Masked =
      trimmedLine1.length > 6 ? `${trimmedLine1.slice(0, 6)}•••` : `${trimmedLine1.slice(0, 2)}•••`;

    const orderRecord: TrackedOrderRecord = {
      orderNumber,
      isDemo: false,
      customerName: ship.fullName.trim(),
      customerEmail: ship.email.trim(),
      shippingCity: ship.city.trim(),
      shippingCountry: ship.country.trim(),
      shippingLine1Masked,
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
          location: STAGE_LOCATIONS['Order Confirmed'].location,
          detail: STAGE_LOCATIONS['Order Confirmed'].detail,
          timestamp: nowIso,
        },
      ],
      updatedAt: nowIso,
    };

    liveOrders.set(orderNumber, orderRecord);

    // Real-time fulfillment progression
    setTimeout(() => {
      const o = liveOrders.get(orderNumber);
      if (o && o.status === 'Order Confirmed') advanceOrderStage(o);
    }, 8000);

    setTimeout(() => {
      const o = liveOrders.get(orderNumber);
      if (o && o.status === 'Quality Inspection') advanceOrderStage(o);
    }, 18000);

    res.status(201).json({
      order: sanitizeOrderForClient(orderRecord),
      trackingAccessToken,
    });
  });

  app.get('/api/orders/lookup', (req: Request, res: Response) => {
    const orderNumber =
      typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim().toUpperCase() : '';
    if (!/^AHB-\d{4}-\d{4}$/.test(orderNumber)) {
      res.status(400).json({ error: 'Enter a valid order number (e.g. AHB-2026-4108).' });
      return;
    }

    const order = liveOrders.get(orderNumber);
    if (!order) {
      res.status(404).json({ error: 'No order found with that order number.' });
      return;
    }

    if (!isAuthorizedOrderAccess(order, req)) {
      res.status(403).json({
        error: 'Please enter the email address used at checkout to view this order.',
      });
      return;
    }

    res.json({
      order: sanitizeOrderForClient(order),
      trackingAccessToken: createTrackingToken(order.orderNumber),
    });
  });

  app.get('/api/orders/:orderNumber/stream', (req: Request, res: Response) => {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const order = liveOrders.get(orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (!isAuthorizedOrderAccess(order, req)) {
      res.status(403).json({ error: 'Unauthorized order stream request.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: order_update\ndata: ${JSON.stringify(sanitizeOrderForClient(order))}\n\n`);

    let subs = sseSubscribers.get(orderNumber);
    if (!subs) {
      subs = new Set<Response>();
      sseSubscribers.set(orderNumber, subs);
    }
    subs.add(res);

    const heartbeat = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      subs?.delete(res);
      if (subs && subs.size === 0) {
        sseSubscribers.delete(orderNumber);
      }
    });
  });

  app.post('/api/orders/:orderNumber/advance', (req: Request, res: Response) => {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const order = liveOrders.get(orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const demoFlag = req.body?.demo === true;

    const authorized =
      (order.isDemo && demoFlag) ||
      (token && /^[a-f0-9]{64}$/.test(token) && verifyTrackingToken(order.orderNumber, token)) ||
      (email && email === order.customerEmail.toLowerCase());

    if (!authorized) {
      res.status(403).json({ error: 'Verification required to sync carrier scan.' });
      return;
    }

    const advanced = advanceOrderStage(order);
    res.json({
      advanced,
      order: sanitizeOrderForClient(order),
    });
  });

  // Always return JSON for unmatched /api routes or /api errors (never HTML)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message =
        status === 400
          ? 'Invalid JSON request payload.'
          : 'Checkout server encountered an error. Please try again.';
      res.status(status).json({ error: message });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AHB storefront running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
