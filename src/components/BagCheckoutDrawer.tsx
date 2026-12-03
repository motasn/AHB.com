import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  PackageSearch,
  Plus,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  EXPRESS_SHIPPING_FEE_PAISA,
  formatBdt,
  FREE_STANDARD_SHIPPING_THRESHOLD_PAISA,
  PRODUCT_MAP,
  STANDARD_SHIPPING_FEE_PAISA,
} from '../data/catalog.ts';
import {
  safeApiFetchJson,
  StaticBackendUnavailableError,
} from '../lib/api.ts';
import { confirmStaticOrder, createStaticIntent } from '../lib/staticFallback.ts';
import { useStore, type TrackedOrder } from '../context/StoreContext.tsx';

type DrawerStep = 'bag' | 'checkout' | 'confirmed';
type PaymentMethodType = 'card' | 'mobile_wallet' | 'cod';

interface PaymentIntentSummary {
  intentToken: string;
  promoApplied: boolean;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
}

function formatCardInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

function detectBrandHint(cardNumber: string): string {
  const d = cardNumber.replace(/\s/g, '');
  if (/^4/.test(d)) return 'Visa';
  if (/^5[1-5]/.test(d)) return 'Mastercard';
  if (/^3[47]/.test(d)) return 'Amex';
  return 'Card';
}

export function BagCheckoutDrawer() {
  const {
    bagOpen,
    setBagOpen,
    cart,
    cartSubtotalCents,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    user,
    saveCompletedOrder,
    openTracker,
  } = useStore();

  const [step, setStep] = useState<DrawerStep>('bag');
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [promoCode, setPromoCode] = useState('');
  const [intent, setIntent] = useState<PaymentIntentSummary | null>(null);
  const [intentLoading, setIntentLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [postalCode, setPostalCode] = useState('1213');
  const [country, setCountry] = useState('Bangladesh');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('card');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  const [walletProvider, setWalletProvider] = useState<'bKash' | 'Nagad'>('bKash');
  const [walletMobile, setWalletMobile] = useState('');
  const [walletPin, setWalletPin] = useState('');

  const [confirmedOrder, setConfirmedOrder] = useState<TrackedOrder | null>(null);
  const [confirmedToken, setConfirmedToken] = useState<string>('');

  useEffect(() => {
    if (user) {
      if (!fullName && user.displayName) setFullName(user.displayName);
      if (!email && user.email) setEmail(user.email);
      if (!cardHolder && user.displayName) setCardHolder(user.displayName);
    }
  }, [user]);

  useEffect(() => {
    if (!bagOpen) {
      if (step === 'confirmed') {
        setStep('bag');
      }
      setErrorMsg(null);
    }
  }, [bagOpen]);

  const requestPaymentIntent = async () => {
    if (cart.length === 0) return;
    setIntentLoading(true);
    setErrorMsg(null);
    try {
      let data: PaymentIntentSummary;
      try {
        data = await safeApiFetchJson<PaymentIntentSummary>('/api/payments/create-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart.map((i) => ({
              productId: i.productId,
              size: i.size,
              quantity: i.quantity,
            })),
            shippingMethod,
            promoCode,
          }),
        });
      } catch (err) {
        if (err instanceof StaticBackendUnavailableError) {
          data = createStaticIntent({
            items: cart.map((i) => ({
              productId: i.productId,
              size: i.size,
              quantity: i.quantity,
            })),
            shippingMethod,
            promoCode,
          });
        } else {
          throw err;
        }
      }
      setIntent(data);
      setStep('checkout');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout initialization failed.');
    } finally {
      setIntentLoading(false);
    }
  };

  useEffect(() => {
    if (step === 'checkout' && cart.length > 0) {
      void requestPaymentIntent();
    }
  }, [shippingMethod]);

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      let data: { order: TrackedOrder; trackingAccessToken?: string };
      try {
        data = await safeApiFetchJson<{
          order: TrackedOrder;
          trackingAccessToken?: string;
        }>('/api/payments/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            intentToken: intent.intentToken,
            paymentMethod,
            card:
              paymentMethod === 'card'
                ? {
                    holderName: cardHolder,
                    number: cardNumber,
                    expiry: cardExpiry,
                    cvc: cardCvc,
                  }
                : undefined,
            wallet:
              paymentMethod === 'mobile_wallet'
                ? {
                    provider: walletProvider,
                    mobileNumber: walletMobile,
                    verificationPin: walletPin,
                  }
                : undefined,
            shipping: {
              fullName,
              email,
              phone,
              line1,
              city,
              postalCode,
              country,
            },
          }),
        });
      } catch (err) {
        if (err instanceof StaticBackendUnavailableError || intent.intentToken.startsWith('static.')) {
          data = await confirmStaticOrder({
            intentToken: intent.intentToken,
            paymentMethod,
            card:
              paymentMethod === 'card'
                ? {
                    holderName: cardHolder,
                    number: cardNumber,
                    expiry: cardExpiry,
                    cvc: cardCvc,
                  }
                : undefined,
            wallet:
              paymentMethod === 'mobile_wallet'
                ? {
                    provider: walletProvider,
                    mobileNumber: walletMobile,
                    verificationPin: walletPin,
                  }
                : undefined,
            shipping: {
              fullName,
              email,
              phone,
              line1,
              city,
              postalCode,
              country,
            },
          });
        } else {
          throw err;
        }
      }

      const placedOrder = data.order;
      const token = String(data.trackingAccessToken || '');

      await saveCompletedOrder(placedOrder, token, {
        fullName: fullName.trim(),
        email: email.trim(),
        line1: line1.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
        country: country.trim(),
      });

      clearCart();
      setConfirmedOrder(placedOrder);
      setConfirmedToken(token);
      setCardNumber('');
      setCardCvc('');
      setWalletPin('');
      setStep('confirmed');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment confirmation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCard = () => {
    setCardHolder(fullName || 'Nusrat Jahan');
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('12/28');
    setCardCvc('842');
  };

  if (!bagOpen) return null;

  const estimatedShipping =
    shippingMethod === 'express'
      ? EXPRESS_SHIPPING_FEE_PAISA
      : cartSubtotalCents >= FREE_STANDARD_SHIPPING_THRESHOLD_PAISA
      ? 0
      : STANDARD_SHIPPING_FEE_PAISA;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
    >
      <div className="w-full max-w-lg bg-[#F9F8F6] h-full flex flex-col border-l border-black/15 shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setStep('bag');
                  setErrorMsg(null);
                }}
                aria-label="Back to shopping bag"
                className="p-1.5 text-[#5A5D64] hover:text-[#141517] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 id="bag-drawer-title" className="font-display text-lg font-semibold text-[#141517]">
              {step === 'bag'
                ? 'AHB Shopping Bag'
                : step === 'checkout'
                ? 'Secure Checkout & Payment'
                : 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setBagOpen(false)}
            aria-label="Close bag and checkout"
            className="w-10 h-10 flex items-center justify-center text-[#5A5D64] hover:text-[#141517] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3.5 bg-[#B91C1C]/8 border border-[#B91C1C]/30 text-xs text-[#991B1B]"
            >
              <span className="font-semibold">Notice: </span>
              {errorMsg}
            </div>
          )}

          {step === 'bag' && (
            <>
              {cart.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-sm font-semibold text-[#141517] mb-1">
                    Your AHB bag is empty
                  </p>
                  <p className="text-xs text-[#5A5D64] max-w-xs mx-auto">
                    Add parkas, cashmere coats, or children&apos;s cold-weather layers to begin checkout.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="divide-y divide-black/8">
                    {cart.map((item) => {
                      const product = PRODUCT_MAP.get(item.productId);
                      if (!product) return null;
                      return (
                        <div key={`${item.productId}-${item.size}`} className="py-4 flex gap-4">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="w-20 h-16 object-cover bg-[#F2F0EC] shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-semibold text-[#141517] truncate">
                                {product.name}
                              </h3>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.productId, item.size)}
                                aria-label={`Remove ${product.name}`}
                                className="text-[#5A5D64] hover:text-[#B91C1C] p-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="text-xs text-[#5A5D64] mt-0.5">
                              {product.audience} · Size{' '}
                              <span className="font-mono">{item.size}</span> · {item.color}
                            </p>

                            <div className="flex items-center justify-between mt-3">
                              <div className="inline-flex items-center border border-black/15 bg-white">
                                <button
                                  type="button"
                                  aria-label="Decrease item quantity"
                                  onClick={() => updateCartQuantity(item.productId, item.size, -1)}
                                  className="w-8 h-8 flex items-center justify-center hover:bg-[#F2F0EC] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-8 text-center font-mono text-xs tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase item quantity"
                                  onClick={() => updateCartQuantity(item.productId, item.size, 1)}
                                  className="w-8 h-8 flex items-center justify-center hover:bg-[#F2F0EC] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                              <span className="font-mono text-xs font-semibold tabular-nums text-[#141517]">
                                {formatBdt(product.priceCents * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Promo & Delivery Options */}
                  <div className="bg-white border border-black/10 p-4 space-y-4">
                    <div>
                      <label
                        htmlFor="promo-input"
                        className="block text-xs font-medium text-[#141517] mb-1.5"
                      >
                        Promo Code (optional — try <span className="font-mono">AHB10</span>)
                      </label>
                      <input
                        id="promo-input"
                        type="text"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="AHB10"
                        className="w-full px-3 py-2 bg-[#F9F8F6] border border-black/15 text-xs font-mono uppercase focus:outline-none focus:border-[#1C4E4F]"
                      />
                    </div>

                    <div className="pt-3 border-t border-black/8 space-y-2">
                      <p className="text-xs font-medium text-[#141517]">
                        Delivery Method (Free standard delivery over ৳ 2,000)
                      </p>
                      <label className="flex items-center justify-between text-xs p-2.5 border border-black/10 cursor-pointer bg-[#F9F8F6]">
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="shipMethod"
                            checked={shippingMethod === 'standard'}
                            onChange={() => setShippingMethod('standard')}
                            className="accent-[#1C4E4F]"
                          />
                          <span>Standard Courier (2–4 business days)</span>
                        </span>
                        <span className="font-mono tabular-nums">
                          {cartSubtotalCents >= FREE_STANDARD_SHIPPING_THRESHOLD_PAISA
                            ? 'Free'
                            : formatBdt(STANDARD_SHIPPING_FEE_PAISA)}
                        </span>
                      </label>

                      <label className="flex items-center justify-between text-xs p-2.5 border border-black/10 cursor-pointer bg-[#F9F8F6]">
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="shipMethod"
                            checked={shippingMethod === 'express'}
                            onChange={() => setShippingMethod('express')}
                            className="accent-[#1C4E4F]"
                          />
                          <span>AHB Priority Air Express (Next day)</span>
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatBdt(EXPRESS_SHIPPING_FEE_PAISA)}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && intent && (
            <form id="checkout-form" onSubmit={handleConfirmPayment} className="space-y-6">
              {/* Server-Verified Totals Summary */}
              <div className="bg-white border border-black/10 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-black/8">
                  <span className="font-semibold text-[#141517]">Order Summary (BDT)</span>
                  <span className="text-[#1C4E4F] font-medium">Server-Verified Pricing</span>
                </div>
                <div className="flex justify-between text-[#5A5D64]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatBdt(intent.subtotalCents)}</span>
                </div>
                {intent.discountCents > 0 && (
                  <div className="flex justify-between text-[#1C4E4F]">
                    <span>Promo Discount (10%)</span>
                    <span className="font-mono tabular-nums">
                      -{formatBdt(intent.discountCents)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#5A5D64]">
                  <span>Delivery ({shippingMethod === 'express' ? 'Express' : 'Standard'})</span>
                  <span className="font-mono tabular-nums">
                    {intent.shippingCents === 0 ? 'Free' : formatBdt(intent.shippingCents)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5A5D64]">
                  <span>VAT (5%)</span>
                  <span className="font-mono tabular-nums">{formatBdt(intent.taxCents)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-black/8 text-sm font-semibold text-[#141517]">
                  <span>Total Payable (BDT)</span>
                  <span className="font-mono tabular-nums">{formatBdt(intent.totalCents)}</span>
                </div>
              </div>

              {/* Shipping Destination */}
              <div className="bg-white border border-black/10 p-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A5D64]">
                  1. Delivery Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="ship-name" className="block text-xs font-medium mb-1">
                      Full Name
                    </label>
                    <input
                      id="ship-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nusrat Jahan"
                      className="w-full px-3 py-2 border border-black/15 text-xs bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ship-email" className="block text-xs font-medium mb-1">
                      Email
                    </label>
                    <input
                      id="ship-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nusrat@example.com"
                      className="w-full px-3 py-2 border border-black/15 text-xs bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ship-phone" className="block text-xs font-medium mb-1">
                      Phone Number
                    </label>
                    <input
                      id="ship-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01711-000000"
                      className="w-full px-3 py-2 border border-black/15 text-xs font-mono bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ship-line1" className="block text-xs font-medium mb-1">
                      Street / House &amp; Road Address
                    </label>
                    <input
                      id="ship-line1"
                      type="text"
                      required
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                      placeholder="House 24, Road 11, Banani"
                      className="w-full px-3 py-2 border border-black/15 text-xs bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ship-city" className="block text-xs font-medium mb-1">
                      City / District
                    </label>
                    <input
                      id="ship-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Dhaka"
                      className="w-full px-3 py-2 border border-black/15 text-xs bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ship-postal" className="block text-xs font-medium mb-1">
                      Postal Code
                    </label>
                    <input
                      id="ship-postal"
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="1213"
                      className="w-full px-3 py-2 border border-black/15 text-xs font-mono bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ship-country" className="block text-xs font-medium mb-1">
                      Country
                    </label>
                    <input
                      id="ship-country"
                      type="text"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-3 py-2 border border-black/15 text-xs bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Gateway */}
              <div className="bg-white border border-black/10 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A5D64] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#1C4E4F]" />
                    <span>2. Payment Method</span>
                  </h3>
                  {paymentMethod === 'card' && (
                    <button
                      type="button"
                      onClick={fillDemoCard}
                      className="text-[11px] font-medium text-[#1C4E4F] hover:underline underline-offset-2 cursor-pointer"
                    >
                      Use sample Visa
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2.5 px-2 text-xs font-medium border flex items-center justify-center gap-1.5 cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'bg-[#141517] text-white border-[#141517]'
                        : 'bg-[#F9F8F6] text-[#141517] border-black/15'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 shrink-0" />
                    <span>Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('mobile_wallet')}
                    className={`py-2.5 px-2 text-xs font-medium border flex items-center justify-center gap-1.5 cursor-pointer ${
                      paymentMethod === 'mobile_wallet'
                        ? 'bg-[#141517] text-white border-[#141517]'
                        : 'bg-[#F9F8F6] text-[#141517] border-black/15'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span>bKash / Nagad</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`py-2.5 px-2 text-xs font-medium border flex items-center justify-center gap-1.5 cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'bg-[#141517] text-white border-[#141517]'
                        : 'bg-[#F9F8F6] text-[#141517] border-black/15'
                    }`}
                  >
                    <Banknote className="w-3.5 h-3.5 shrink-0" />
                    <span>COD</span>
                  </button>
                </div>

                {paymentMethod === 'card' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label htmlFor="card-holder" className="block text-xs font-medium mb-1">
                        Name on Card
                      </label>
                      <input
                        id="card-holder"
                        type="text"
                        required
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Nusrat Jahan"
                        className="w-full px-3 py-2 border border-black/15 text-xs bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                      />
                    </div>
                    <div className="col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="card-number" className="text-xs font-medium">
                          Card Number
                        </label>
                        <span className="font-mono text-[11px] text-[#5A5D64]">
                          {detectBrandHint(cardNumber)}
                        </span>
                      </div>
                      <input
                        id="card-number"
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                        placeholder="4242 4242 4242 4242"
                        className="w-full px-3 py-2 border border-black/15 text-xs font-mono bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                      />
                    </div>
                    <div>
                      <label htmlFor="card-expiry" className="block text-xs font-medium mb-1">
                        Expiry (MM/YY)
                      </label>
                      <input
                        id="card-expiry"
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                        placeholder="12/28"
                        className="w-full px-3 py-2 border border-black/15 text-xs font-mono bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                      />
                    </div>
                    <div>
                      <label htmlFor="card-cvc" className="block text-xs font-medium mb-1">
                        Security Code (CVC)
                      </label>
                      <input
                        id="card-cvc"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="842"
                        className="w-full px-3 py-2 border border-black/15 text-xs font-mono bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'mobile_wallet' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      {(['bKash', 'Nagad'] as const).map((prov) => (
                        <button
                          key={prov}
                          type="button"
                          onClick={() => setWalletProvider(prov)}
                          className={`py-2 text-xs font-semibold border cursor-pointer ${
                            walletProvider === prov
                              ? 'border-[#1C4E4F] bg-[#1C4E4F]/10 text-[#1C4E4F]'
                              : 'border-black/15 bg-[#F9F8F6] text-[#141517]'
                          }`}
                        >
                          {prov} Merchant Pay
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="wallet-mobile" className="block text-xs font-medium mb-1">
                          {walletProvider} Account Number
                        </label>
                        <input
                          id="wallet-mobile"
                          type="tel"
                          required
                          value={walletMobile}
                          onChange={(e) => setWalletMobile(e.target.value)}
                          placeholder="01711000000"
                          className="w-full px-3 py-2 border border-black/15 text-xs font-mono bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                        />
                      </div>
                      <div>
                        <label htmlFor="wallet-pin" className="block text-xs font-medium mb-1">
                          Verification OTP / PIN
                        </label>
                        <input
                          id="wallet-pin"
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={walletPin}
                          onChange={(e) =>
                            setWalletPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                          placeholder="4821"
                          className="w-full px-3 py-2 border border-black/15 text-xs font-mono bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'cod' && (
                  <div className="bg-[#F9F8F6] p-3.5 border border-black/10 space-y-1.5 text-xs">
                    <p className="font-semibold text-[#141517]">
                      Cash on Delivery — {formatBdt(intent.totalCents)} payable upon arrival
                    </p>
                    <p className="text-[#5A5D64]">
                      Our courier will confirm by SMS/call to your contact number prior to dispatch. Free standard delivery applies on orders over ৳ 2,000.
                    </p>
                  </div>
                )}
              </div>
            </form>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-6 py-2">
              <div className="bg-white border border-black/10 p-6">
                <div className="flex items-start gap-3 mb-4">
                  <CheckCircle2 className="w-6 h-6 text-[#1C4E4F] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-mono text-xs text-[#1C4E4F] font-medium">
                      Order {confirmedOrder.orderNumber} Confirmed
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#141517] mt-1">
                      Thank you, {confirmedOrder.customerName}
                    </h3>
                    <p className="text-xs text-[#5A5D64] mt-1">
                      Preparing shipment via {confirmedOrder.carrier} ({confirmedOrder.estimatedDelivery}).
                    </p>
                  </div>
                </div>

                <div className="border-t border-black/8 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5A5D64]">Payment Method</span>
                    <span className="font-mono text-[#141517]">
                      {confirmedOrder.paymentMethodSummary} · {formatBdt(confirmedOrder.totalCents)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A5D64]">Destination</span>
                    <span className="text-[#141517]">
                      {confirmedOrder.shippingCity}, {confirmedOrder.shippingCountry}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A5D64]">Verification Signature</span>
                    <span className="font-mono text-[11px] text-[#5A5D64]">
                      {confirmedOrder.paymentReceiptHash.slice(0, 18)}…
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setBagOpen(false);
                  openTracker(confirmedOrder.orderNumber, confirmedToken);
                }}
                className="w-full py-3.5 px-5 bg-[#1C4E4F] text-white text-sm font-medium hover:bg-[#141517] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <PackageSearch className="w-4 h-4" />
                <span>Track Order {confirmedOrder.orderNumber} in Real Time</span>
              </button>
            </div>
          )}
        </div>

        {/* Sticky Footer Action */}
        {step === 'bag' && cart.length > 0 && (
          <div className="p-6 bg-white border-t border-black/10 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#5A5D64]">
                <span>Subtotal (BDT)</span>
                <span className="font-mono tabular-nums">{formatBdt(cartSubtotalCents)}</span>
              </div>
              <div className="flex justify-between text-[#5A5D64]">
                <span>Estimated Delivery</span>
                <span className="font-mono tabular-nums">
                  {estimatedShipping === 0 ? 'Free' : formatBdt(estimatedShipping)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={intentLoading}
              onClick={() => void requestPaymentIntent()}
              className="w-full py-3.5 px-5 bg-[#141517] text-white text-sm font-medium hover:bg-[#1C4E4F] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {intentLoading ? 'Securing Checkout Session…' : 'Proceed to Secure Checkout'}
            </button>
          </div>
        )}

        {step === 'checkout' && intent && (
          <div className="p-6 bg-white border-t border-black/10">
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting || intentLoading}
              className="w-full py-3.5 px-5 bg-[#141517] text-white text-sm font-medium hover:bg-[#1C4E4F] transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Confirming Order…'
                  : paymentMethod === 'cod'
                  ? `Confirm COD Order · ${formatBdt(intent.totalCents)}`
                  : `Pay ${formatBdt(intent.totalCents)} Securely`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
