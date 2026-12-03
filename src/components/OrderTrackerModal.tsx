import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { formatBdt } from '../data/catalog.ts';
import {
  isStaticHostingEnvironment,
  safeApiFetchJson,
  StaticBackendUnavailableError,
} from '../lib/api.ts';
import { advanceStaticOrder, lookupStaticOrder } from '../lib/staticFallback.ts';
import { useStore, type TrackedOrder } from '../context/StoreContext.tsx';

const ORDER_STAGES = [
  'Order Confirmed',
  'Quality Inspection',
  'Dispatched from Hub',
  'In Transit',
  'Out for Delivery',
  'Delivered',
] as const;

export function OrderTrackerModal() {
  const {
    trackerOpen,
    closeTracker,
    activeTrackOrderNumber,
    activeTrackToken,
    recentLocalOrders,
    firestoreOrders,
    user,
    isAdmin,
    advanceFirestoreOrderStatus,
  } = useStore();

  const [orderInput, setOrderInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [authTokenForStream, setAuthTokenForStream] = useState<string>('');
  const [authEmailForStream, setAuthEmailForStream] = useState<string>('');
  const [isDemoStream, setIsDemoStream] = useState(false);
  const [loading, setLoading] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchOrder = async (opts: {
    orderNumber: string;
    token?: string;
    email?: string;
    demo?: boolean;
  }) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({ orderNumber: opts.orderNumber });
      if (opts.token) qs.set('token', opts.token);
      if (opts.email) qs.set('email', opts.email);
      if (opts.demo) qs.set('demo', '1');

      let data: { order: TrackedOrder; trackingAccessToken?: string };
      try {
        data = await safeApiFetchJson<{
          order: TrackedOrder;
          trackingAccessToken?: string;
        }>(`/api/orders/lookup?${qs.toString()}`);
      } catch (err) {
        if (err instanceof StaticBackendUnavailableError) {
          data = await lookupStaticOrder(opts);
        } else {
          throw err;
        }
      }
      setTrackedOrder(data.order);
      setAuthTokenForStream(String(data.trackingAccessToken || opts.token || ''));
      setAuthEmailForStream(opts.email || '');
      setIsDemoStream(Boolean(opts.demo));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to look up order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!trackerOpen) {
      setStreamConnected(false);
      return;
    }

    if (activeTrackOrderNumber) {
      setOrderInput(activeTrackOrderNumber);
      const isSampleDemo =
        activeTrackOrderNumber === 'AHB-2026-4108' || activeTrackOrderNumber === 'AHB-2026-3902';
      const localMatch = recentLocalOrders.find(
        (o) => o.orderNumber === activeTrackOrderNumber
      );
      void fetchOrder({
        orderNumber: activeTrackOrderNumber,
        token: activeTrackToken || localMatch?.trackingAccessToken,
        email: user?.email || undefined,
        demo: isSampleDemo && !activeTrackToken,
      });
    } else if (recentLocalOrders.length > 0 && !trackedOrder) {
      const latest = recentLocalOrders[0];
      setOrderInput(latest.orderNumber);
      void fetchOrder({
        orderNumber: latest.orderNumber,
        token: latest.trackingAccessToken,
      });
    }
  }, [trackerOpen, activeTrackOrderNumber, activeTrackToken]);

  // Connect Server-Sent Events stream for real-time order updates (when backend is available)
  useEffect(() => {
    if (!trackerOpen || !trackedOrder || isStaticHostingEnvironment()) return;

    const qs = new URLSearchParams();
    if (authTokenForStream) qs.set('token', authTokenForStream);
    else if (authEmailForStream) qs.set('email', authEmailForStream);
    else if (isDemoStream) qs.set('demo', '1');

    const streamUrl = `/api/orders/${encodeURIComponent(trackedOrder.orderNumber)}/stream?${qs.toString()}`;
    const eventSource = new EventSource(streamUrl);

    eventSource.onopen = () => {
      setStreamConnected(true);
    };

    eventSource.addEventListener('order_update', (ev) => {
      try {
        const updated = JSON.parse((ev as MessageEvent).data) as TrackedOrder;
        setTrackedOrder(updated);
      } catch {
        // Ignore malformed SSE chunk
      }
    });

    eventSource.onerror = () => {
      setStreamConnected(false);
    };

    return () => {
      eventSource.close();
      setStreamConnected(false);
    };
  }, [trackerOpen, trackedOrder?.orderNumber, authTokenForStream, authEmailForStream, isDemoStream]);

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOrder = orderInput.trim().toUpperCase();
    const isDemo = cleanedOrder === 'AHB-2026-4108' || cleanedOrder === 'AHB-2026-3902';
    void fetchOrder({
      orderNumber: cleanedOrder,
      email: emailInput.trim() || user?.email || undefined,
      demo: isDemo && !emailInput.trim(),
    });
  };

  const handleRequestCarrierScan = async () => {
    if (!trackedOrder) return;
    setAdvancing(true);
    setErrorMsg(null);
    try {
      let data: { order: TrackedOrder };
      try {
        data = await safeApiFetchJson<{ order: TrackedOrder }>(
          `/api/orders/${encodeURIComponent(trackedOrder.orderNumber)}/advance`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              token: authTokenForStream || undefined,
              email: authEmailForStream || user?.email || undefined,
              demo: isDemoStream,
            }),
          }
        );
      } catch (err) {
        if (err instanceof StaticBackendUnavailableError) {
          data = { order: advanceStaticOrder(trackedOrder.orderNumber) };
        } else {
          throw err;
        }
      }
      setTrackedOrder(data.order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Carrier scan sync failed.');
    } finally {
      setAdvancing(false);
    }
  };

  if (!trackerOpen) return null;

  const currentStageIdx = trackedOrder
    ? ORDER_STAGES.indexOf(trackedOrder.status as (typeof ORDER_STAGES)[number])
    : -1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tracker-modal-title"
    >
      <div className="bg-[#F9F8F6] border border-black/15 w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#F9F8F6] border-b border-black/10 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Truck className="w-4 h-4 text-[#1C4E4F]" />
            <h2
              id="tracker-modal-title"
              className="font-display text-lg font-semibold text-[#141517]"
            >
              AHB Live Order Tracking
            </h2>
          </div>

          <button
            type="button"
            onClick={closeTracker}
            aria-label="Close order tracker"
            className="w-10 h-10 flex items-center justify-center text-[#5A5D64] hover:text-[#141517] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Lookup Form */}
          <form
            onSubmit={handleManualSearch}
            className="bg-white border border-black/10 p-5 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label htmlFor="track-order-input" className="block text-xs font-medium mb-1">
                  Order Number
                </label>
                <input
                  id="track-order-input"
                  type="text"
                  required
                  value={orderInput}
                  onChange={(e) => setOrderInput(e.target.value)}
                  placeholder="AHB-2026-4108"
                  className="w-full px-3 py-2 border border-black/15 text-xs font-mono uppercase bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F] min-h-[40px]"
                />
              </div>

              <div className="sm:col-span-4">
                <label htmlFor="track-email-input" className="block text-xs font-medium mb-1">
                  Checkout Email (for private orders)
                </label>
                <input
                  id="track-email-input"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="customer@example.com"
                  className="w-full px-3 py-2 border border-black/15 text-xs bg-[#F9F8F6] focus:outline-none focus:border-[#1C4E4F] min-h-[40px]"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[40px] px-4 bg-[#141517] text-white text-xs font-medium hover:bg-[#1C4E4F] transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{loading ? 'Locating…' : 'Track Shipment'}</span>
                </button>
              </div>
            </div>

            {/* Quick Selectors for Recent Customer Orders & Active Shipments */}
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-black/8 text-xs">
              <span className="text-[#5A5D64]">Quick lookup:</span>
              {recentLocalOrders.map((ro) => (
                <button
                  key={ro.orderNumber}
                  type="button"
                  onClick={() => {
                    setOrderInput(ro.orderNumber);
                    void fetchOrder({
                      orderNumber: ro.orderNumber,
                      token: ro.trackingAccessToken,
                    });
                  }}
                  className="px-2.5 py-1 bg-[#1C4E4F]/10 text-[#1C4E4F] font-mono hover:bg-[#1C4E4F]/20 transition-colors cursor-pointer"
                >
                  {ro.orderNumber} (Your Order)
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setOrderInput('AHB-2026-4108');
                  void fetchOrder({ orderNumber: 'AHB-2026-4108', demo: true });
                }}
                className="px-2.5 py-1 bg-[#F2F0EC] text-[#141517] font-mono hover:bg-[#E6E2D9] transition-colors cursor-pointer"
              >
                AHB-2026-4108 (In Transit)
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrderInput('AHB-2026-3902');
                  void fetchOrder({ orderNumber: 'AHB-2026-3902', demo: true });
                }}
                className="px-2.5 py-1 bg-[#F2F0EC] text-[#141517] font-mono hover:bg-[#E6E2D9] transition-colors cursor-pointer"
              >
                AHB-2026-3902 (Delivered)
              </button>
            </div>
          </form>

          {errorMsg && (
            <div
              role="alert"
              className="p-4 bg-[#B91C1C]/8 border border-[#B91C1C]/30 text-xs text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

          {/* Live Tracked Order Detail */}
          {trackedOrder && (
            <div className="bg-white border border-black/10 p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-black/10">
                <div>
                  <div className="flex items-center gap-3 text-xs text-[#5A5D64] mb-1">
                    <span className="font-mono font-medium text-[#141517]">
                      {trackedOrder.orderNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{trackedOrder.carrier}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {streamConnected ? 'Live telemetry active' : 'Status synchronized'}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#141517]">
                    {trackedOrder.status}
                  </h3>
                  <p className="text-xs text-[#5A5D64] mt-1">
                    Recipient: {trackedOrder.customerName} · {trackedOrder.shippingLine1Masked},{' '}
                    {trackedOrder.shippingCity}, {trackedOrder.shippingCountry} · ETA:{' '}
                    <span className="text-[#141517] font-medium">
                      {trackedOrder.estimatedDelivery}
                    </span>
                  </p>
                </div>

                {trackedOrder.status !== 'Delivered' && (
                  <button
                    type="button"
                    disabled={advancing}
                    onClick={() => void handleRequestCarrierScan()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 border border-black/15 text-xs font-medium text-[#141517] hover:border-black/40 bg-[#F9F8F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${advancing ? 'animate-spin' : ''}`} />
                    <span>{advancing ? 'Syncing…' : 'Sync Latest Carrier Scan'}</span>
                  </button>
                )}
              </div>

              {/* 6-Stage Milestone Stepper */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                {ORDER_STAGES.map((stage, idx) => {
                  const completed = idx <= currentStageIdx;
                  const isCurrent = idx === currentStageIdx;
                  return (
                    <div
                      key={stage}
                      className={`p-3 border text-left transition-colors ${
                        isCurrent
                          ? 'border-[#1C4E4F] bg-[#1C4E4F]/8'
                          : completed
                          ? 'border-black/15 bg-[#F9F8F6]'
                          : 'border-black/8 bg-white opacity-55'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-mono text-[11px] text-[#5A5D64]">
                          0{idx + 1}
                        </span>
                        {completed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1C4E4F]" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-[#5A5D64]" />
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#141517] leading-tight">
                        {stage}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Chronological Logistics Log & Items */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-2">
                <div className="md:col-span-7 space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5A5D64]">
                    Carrier Scan History
                  </h4>
                  <div className="divide-y divide-black/8 border border-black/10">
                    {[...trackedOrder.events].reverse().map((ev, i) => (
                      <div key={`${ev.status}-${i}`} className="p-3.5 flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-[#1C4E4F] shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#141517]">
                              {ev.status}
                            </span>
                            <span className="font-mono text-[11px] text-[#5A5D64] tabular-nums">
                              {new Date(ev.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-xs text-[#5A5D64] mt-0.5">
                            {ev.location} — {ev.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-5 space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5A5D64]">
                    Shipment Contents &amp; Receipt
                  </h4>
                  <div className="border border-black/10 p-4 space-y-3 bg-[#F9F8F6]">
                    {trackedOrder.items.map((item, idx) => (
                      <div
                        key={`${item.productId}-${idx}`}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#141517] truncate">
                            {item.productName}
                          </p>
                          <p className="text-[#5A5D64]">
                            {item.audience} · Size {item.size} · Qty {item.quantity}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-[#141517] shrink-0">
                          {formatBdt(item.unitPriceCents * item.quantity)}
                        </span>
                      </div>
                    ))}

                    <div className="pt-3 border-t border-black/10 space-y-1 text-xs">
                      <div className="flex justify-between text-[#5A5D64]">
                        <span>Payment</span>
                        <span className="font-mono">{trackedOrder.paymentMethodSummary}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-[#141517]">
                        <span>Total (BDT)</span>
                        <span className="font-mono tabular-nums">
                          {formatBdt(trackedOrder.totalCents)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Signed-in Firestore Account Orders & Admin Dispatch */}
          {user && firestoreOrders.length > 0 && (
            <div className="bg-white border border-black/10 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A5D64] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#1C4E4F]" />
                  <span>
                    {isAdmin
                      ? 'Admin Fulfillment Registry (All Orders)'
                      : 'Your Account Order History'}
                  </span>
                </h3>
                <span className="font-mono text-xs text-[#5A5D64] tabular-nums">
                  {firestoreOrders.length} saved
                </span>
              </div>

              <div className="divide-y divide-black/8 border border-black/10">
                {firestoreOrders.map((fo) => {
                  const stageIdx = ORDER_STAGES.indexOf(
                    fo.status as (typeof ORDER_STAGES)[number]
                  );
                  const nextStage =
                    stageIdx !== -1 && stageIdx < ORDER_STAGES.length - 1
                      ? ORDER_STAGES[stageIdx + 1]
                      : null;

                  return (
                    <div
                      key={fo.id}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-[#141517]">
                          {fo.orderNumber} ·{' '}
                          <span className="font-sans font-medium text-[#1C4E4F]">
                            {fo.status}
                          </span>
                        </p>
                        <p className="text-[#5A5D64] mt-0.5">
                          {fo.customerName} ({fo.shippingCity}, {fo.shippingCountry}) ·{' '}
                          {fo.itemSummaries.join(', ')}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono tabular-nums font-semibold">
                          {formatBdt(fo.totalCents)}
                        </span>
                        {isAdmin && nextStage && (
                          <button
                            type="button"
                            onClick={() => void advanceFirestoreOrderStatus(fo.id, nextStage)}
                            className="px-2.5 py-1.5 bg-[#141517] text-white text-[11px] font-medium hover:bg-[#1C4E4F] cursor-pointer"
                          >
                            Advance to {nextStage}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
