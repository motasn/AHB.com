import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CATALOG_PRODUCTS,
  PRODUCT_MAP,
  type AudienceCategory,
  type WinterMaterial,
  type WinterProduct,
} from '../data/catalog.ts';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutAccount,
  STORE_ADMIN_EMAIL,
} from '../lib/firebase.ts';

export interface CartItem {
  productId: string;
  size: string;
  color: string;
  quantity: number;
}

export interface TrackedOrderEvent {
  status: string;
  location: string;
  detail: string;
  timestamp: string;
}

export interface TrackedOrder {
  orderNumber: string;
  isDemo?: boolean;
  customerName: string;
  shippingCity: string;
  shippingCountry: string;
  shippingLine1Masked: string;
  status: string;
  carrier: string;
  estimatedDelivery: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  paymentMethodSummary: string;
  paymentReceiptHash: string;
  items: Array<{
    productId: string;
    productName: string;
    audience: string;
    material: string;
    size: string;
    quantity: number;
    unitPriceCents: number;
    imageUrl?: string;
  }>;
  events: TrackedOrderEvent[];
  updatedAt: string;
  trackingAccessToken?: string;
}

export interface FirestoreOrderSummary {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingCountry: string;
  status: string;
  carrier: string;
  totalCents: number;
  paymentMethodSummary: string;
  itemSummaries: string[];
  createdAtMs: number;
}

interface StoreContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;

  wishlistIds: string[];
  toggleWishlist: (product: WinterProduct) => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  cartSubtotalCents: number;
  addToCart: (product: WinterProduct, size: string, color?: string, quantity?: number) => void;
  updateCartQuantity: (productId: string, size: string, delta: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: () => void;

  recentLocalOrders: Array<{ orderNumber: string; trackingAccessToken: string; totalCents: number; status: string }>;
  firestoreOrders: FirestoreOrderSummary[];
  saveCompletedOrder: (
    order: TrackedOrder,
    trackingAccessToken: string,
    fullShipping: {
      fullName: string;
      email: string;
      line1: string;
      city: string;
      postalCode: string;
      country: string;
    }
  ) => Promise<void>;
  advanceFirestoreOrderStatus: (orderId: string, nextStatus: string) => Promise<void>;

  // Modal & Drawer controls
  selectedProduct: WinterProduct | null;
  setSelectedProduct: (product: WinterProduct | null) => void;
  sizeGuideOpen: boolean;
  sizeGuideAudience: AudienceCategory;
  openSizeGuide: (audience?: AudienceCategory) => void;
  closeSizeGuide: () => void;
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  trackerOpen: boolean;
  activeTrackOrderNumber: string | null;
  activeTrackToken: string | null;
  openTracker: (orderNumber?: string, token?: string) => void;
  closeTracker: () => void;

  // Catalog filter controls
  audienceFilter: 'All' | AudienceCategory;
  setAudienceFilter: (val: 'All' | AudienceCategory) => void;
  materialFilter: WinterMaterial[];
  toggleMaterialFilter: (material: WinterMaterial) => void;
  clearMaterialFilter: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'warmth';
  setSortBy: (s: 'featured' | 'price-asc' | 'price-desc' | 'warmth') => void;
  filteredProducts: WinterProduct[];
}

const StoreContext = createContext<StoreContextValue | null>(null);

const GUEST_WISHLIST_KEY = 'ahb_guest_wishlist_v1';
const CART_STORAGE_KEY = 'ahb_cart_v1';
const LOCAL_ORDERS_KEY = 'ahb_recent_orders_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [guestWishlistIds, setGuestWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed.filter((id) => PRODUCT_MAP.has(id)) : [];
    } catch {
      return [];
    }
  });
  const [firestoreWishlistIds, setFirestoreWishlistIds] = useState<string[]>([]);
  const [firestoreOrders, setFirestoreOrders] = useState<FirestoreOrderSummary[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && PRODUCT_MAP.has(item.productId))
        : [];
    } catch {
      return [];
    }
  });

  const [recentLocalOrders, setRecentLocalOrders] = useState<
    Array<{ orderNumber: string; trackingAccessToken: string; totalCents: number; status: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [selectedProduct, setSelectedProduct] = useState<WinterProduct | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [sizeGuideAudience, setSizeGuideAudience] = useState<AudienceCategory>('Women');
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [activeTrackOrderNumber, setActiveTrackOrderNumber] = useState<string | null>(null);
  const [activeTrackToken, setActiveTrackToken] = useState<string | null>(null);

  const [audienceFilter, setAudienceFilter] = useState<'All' | AudienceCategory>('All');
  const [materialFilter, setMaterialFilter] = useState<WinterMaterial[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'warmth'>('featured');

  const isAdmin = Boolean(user && user.emailVerified && user.email === STORE_ADMIN_EMAIL);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(guestWishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [guestWishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(recentLocalOrders));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentLocalOrders]);

  // Sync guest wishlist into Firestore on sign-in & listen in real time
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setFirestoreWishlistIds([]);
      return;
    }

    const wishlistPath = `users/${user.uid}/wishlist`;
    const wishlistRef = collection(db, 'users', user.uid, 'wishlist');

    if (guestWishlistIds.length > 0) {
      const toMerge = [...guestWishlistIds];
      void (async () => {
        for (const pid of toMerge) {
          const prod = PRODUCT_MAP.get(pid);
          if (!prod) continue;
          try {
            await setDoc(doc(db, 'users', user.uid, 'wishlist', prod.id), {
              userId: user.uid,
              productId: prod.id,
              productName: prod.name,
              audience: prod.audience,
              material: prod.primaryMaterial,
              priceCents: prod.priceCents,
              addedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `${wishlistPath}/${prod.id}`);
          }
        }
        setGuestWishlistIds([]);
      })();
    }

    const unsub = onSnapshot(
      wishlistRef,
      (snap) => {
        setFirestoreWishlistIds(snap.docs.map((d) => d.id));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, wishlistPath);
      }
    );

    return () => unsub();
  }, [authReady, user]);

  // Real-time Firestore listener for signed-in customer orders (or all orders for admin)
  useEffect(() => {
    if (!authReady || !user) {
      setFirestoreOrders([]);
      return;
    }

    const ordersRef = collection(db, 'orders');
    const q = isAdmin
      ? query(ordersRef)
      : query(ordersRef, where('customerId', '==', user.uid));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const mapped: FirestoreOrderSummary[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            orderNumber: String(data.orderNumber || d.id),
            customerId: String(data.customerId || ''),
            customerName: String(data.customerName || ''),
            customerEmail: String(data.customerEmail || ''),
            shippingCity: String(data.shippingCity || ''),
            shippingCountry: String(data.shippingCountry || ''),
            status: String(data.status || 'Order Confirmed'),
            carrier: String(data.carrier || 'AHB Priority Courier'),
            totalCents: Number(data.totalCents || 0),
            paymentMethodSummary: String(data.paymentMethodSummary || ''),
            itemSummaries: Array.isArray(data.itemSummaries) ? data.itemSummaries : [],
            createdAtMs: ts,
          };
        });
        mapped.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setFirestoreOrders(mapped);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );

    return () => unsub();
  }, [authReady, user, isAdmin]);

  const wishlistIds = user && user.emailVerified ? firestoreWishlistIds : guestWishlistIds;

  async function toggleWishlist(product: WinterProduct) {
    if (user && user.emailVerified) {
      const docPath = `users/${user.uid}/wishlist/${product.id}`;
      const docRef = doc(db, 'users', user.uid, 'wishlist', product.id);
      const exists = firestoreWishlistIds.includes(product.id);
      try {
        if (exists) {
          await deleteDoc(docRef);
        } else {
          await setDoc(docRef, {
            userId: user.uid,
            productId: product.id,
            productName: product.name,
            audience: product.audience,
            material: product.primaryMaterial,
            priceCents: product.priceCents,
            addedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, docPath);
      }
      return;
    }

    setGuestWishlistIds((prev) =>
      prev.includes(product.id) ? prev.filter((id) => id !== product.id) : [...prev, product.id]
    );
  }

  function addToCart(product: WinterProduct, size: string, color?: string, quantity = 1) {
    const chosenColor = color || product.colors[0].name;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.size === size);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(20, next[idx].quantity + quantity),
        };
        return next;
      }
      return [...prev, { productId: product.id, size, color: chosenColor, quantity }];
    });
  }

  function updateCartQuantity(productId: string, size: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(productId: string, size: string) {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  }

  function clearCart() {
    setCart([]);
  }

  async function saveCompletedOrder(
    order: TrackedOrder,
    trackingAccessToken: string,
    fullShipping: {
      fullName: string;
      email: string;
      line1: string;
      city: string;
      postalCode: string;
      country: string;
    }
  ) {
    setRecentLocalOrders((prev) => [
      {
        orderNumber: order.orderNumber,
        trackingAccessToken,
        totalCents: order.totalCents,
        status: order.status,
      },
      ...prev.filter((o) => o.orderNumber !== order.orderNumber).slice(0, 9),
    ]);

    if (user && user.emailVerified) {
      const orderId = order.orderNumber;
      const orderRef = doc(db, 'orders', orderId);
      const batch = writeBatch(db);

      const itemSummaries = order.items
        .slice(0, 20)
        .map((it) => `${it.productName} × ${it.quantity} (${it.size})`.slice(0, 160));

      batch.set(orderRef, {
        orderNumber: order.orderNumber,
        customerId: user.uid,
        customerName: fullShipping.fullName.slice(0, 100),
        customerEmail: fullShipping.email.slice(0, 150),
        shippingLine1: fullShipping.line1.slice(0, 150),
        shippingCity: fullShipping.city.slice(0, 100),
        shippingPostal: fullShipping.postalCode.slice(0, 20),
        shippingCountry: fullShipping.country.slice(0, 80),
        status: 'Order Confirmed',
        carrier: order.carrier.slice(0, 60),
        subtotalCents: order.subtotalCents,
        shippingCents: order.shippingCents,
        taxCents: order.taxCents,
        totalCents: order.totalCents,
        paymentMethodSummary: order.paymentMethodSummary.slice(0, 60),
        paymentReceiptHash: order.paymentReceiptHash,
        itemCount: order.items.reduce((acc, it) => acc + it.quantity, 0),
        itemSummaries,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      order.items.forEach((it, idx) => {
        const itemId = `item_${idx}_${it.productId}`;
        const itemRef = doc(db, 'orders', orderId, 'items', itemId);
        batch.set(itemRef, {
          orderId,
          productId: it.productId,
          productName: it.productName.slice(0, 120),
          audience: it.audience,
          material: it.material.slice(0, 60),
          size: it.size.slice(0, 16),
          quantity: it.quantity,
          unitPriceCents: it.unitPriceCents,
        });
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
      }
    }
  }

  async function advanceFirestoreOrderStatus(orderId: string, nextStatus: string) {
    if (!isAdmin) return;
    const orderRef = doc(db, 'orders', orderId);
    try {
      await updateDoc(orderRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  }

  function openSizeGuide(audience?: AudienceCategory) {
    if (audience) setSizeGuideAudience(audience);
    setSizeGuideOpen(true);
  }

  function closeSizeGuide() {
    setSizeGuideOpen(false);
  }

  function openTracker(orderNumber?: string, token?: string) {
    if (orderNumber) setActiveTrackOrderNumber(orderNumber);
    if (token) setActiveTrackToken(token);
    setTrackerOpen(true);
  }

  function closeTracker() {
    setTrackerOpen(false);
  }

  function toggleMaterialFilter(material: WinterMaterial) {
    setMaterialFilter((prev) =>
      prev.includes(material) ? prev.filter((m) => m !== material) : [...prev, material]
    );
  }

  function clearMaterialFilter() {
    setMaterialFilter([]);
  }

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotalCents = useMemo(
    () =>
      cart.reduce((sum, i) => {
        const p = PRODUCT_MAP.get(i.productId);
        return sum + (p ? p.priceCents * i.quantity : 0);
      }, 0),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = CATALOG_PRODUCTS.filter((p) => {
      if (audienceFilter !== 'All' && p.audience !== audienceFilter) return false;
      if (
        materialFilter.length > 0 &&
        !materialFilter.some((mat) => p.materials.includes(mat))
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.audience} ${p.materials.join(' ')} ${p.description} ${p.garmentType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceCents - b.priceCents);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceCents - a.priceCents);
    }
    if (sortBy === 'warmth') {
      return [...list].sort((a, b) => a.thermalMinC - b.thermalMinC);
    }
    return list;
  }, [audienceFilter, materialFilter, searchQuery, sortBy]);

  async function signIn() {
    await signInWithGoogle();
  }

  async function signOut() {
    await signOutAccount();
  }

  return (
    <StoreContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        signIn,
        signOut,
        wishlistIds,
        toggleWishlist,
        cart,
        cartCount,
        cartSubtotalCents,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        recentLocalOrders,
        firestoreOrders,
        saveCompletedOrder,
        advanceFirestoreOrderStatus,
        selectedProduct,
        setSelectedProduct,
        sizeGuideOpen,
        sizeGuideAudience,
        openSizeGuide,
        closeSizeGuide,
        wishlistOpen,
        setWishlistOpen,
        bagOpen,
        setBagOpen,
        trackerOpen,
        activeTrackOrderNumber,
        activeTrackToken,
        openTracker,
        closeTracker,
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
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
