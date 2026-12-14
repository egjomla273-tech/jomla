"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { AlertCircle, Check, Info } from "lucide-react";
import {
  buildCartItem,
  cartItemKey,
  findVariant,
  getFirstAvailableVariant,
  getVariantStock,
  isSelectionComplete,
} from "@/lib/catalog";
import {
  CART_MAX_LINE_QUANTITY,
  CART_STORAGE_KEY,
  cartLinesEqual,
  parseCartLines,
  parseStoredCart,
} from "@/lib/cart";
import { cn } from "@/lib/utils";
import type {
  CartIssue,
  CartItem,
  CartLine,
  CartResolution,
  Category,
  Product,
  ProductVariant,
} from "@/types";

const WISHLIST_STORAGE_KEY = "jomla.wishlist.v1";

type ToastTone = "success" | "error" | "info";

type ToastState = {
  id: number;
  message: string;
  tone: ToastTone;
};

type AddToCartOptions = {
  selection?: Record<string, string>;
  variantId?: string | null;
  quantity?: number;
  silent?: boolean;
};

type StoreContextValue = {
  hydrated: boolean;
  cartLines: CartLine[];
  cartItems: CartItem[];
  cartCount: number;
  cartIssues: CartIssue[];
  cartLoading: boolean;
  cartError: string | null;
  refreshCart: () => void;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, options?: AddToCartOptions) => boolean;
  updateQuantity: (
    productId: string,
    variantId: string | null,
    quantity: number,
  ) => boolean;
  removeItem: (productId: string, variantId: string | null) => void;
  clearCart: () => void;
  wishlist: string[];
  wishlistItems: Product[];
  catalogProducts: Product[];
  catalogCategories: Category[];
  catalogLoading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  clearWishlist: () => void;
  notify: (message: string, tone?: ToastTone) => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

function readCart(): CartLine[] {
  if (typeof window === "undefined") return [];

  try {
    return parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

function readWishlist(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Keep raw product ids here. They reference live D1 products, so they
    // must be resolved against the /api/catalog payload rather than the
    // static seed data.
    return Array.from(
      new Set(
        parsed.filter((id): id is string => typeof id === "string" && id.length > 0),
      ),
    );
  } catch {
    return [];
  }
}

function persist(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private browsing; the cart still works for the session.
  }
}

type PersistedState = {
  cartLines: CartLine[];
  wishlist: string[];
};

const emptyState: PersistedState = { cartLines: [], wishlist: [] };

let clientState: PersistedState | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): PersistedState {
  if (!clientState) {
    clientState = {
      cartLines: readCart(),
      wishlist: readWishlist(),
    };
  }

  return clientState;
}

function getServerSnapshot(): PersistedState {
  return emptyState;
}

function updateState(updater: (current: PersistedState) => PersistedState) {
  const current = getSnapshot();
  const next = updater(current);
  if (next === current) return;

  clientState = next;
  persist(CART_STORAGE_KEY, next.cartLines);
  persist(WISHLIST_STORAGE_KEY, next.wishlist);
  emitChange();
}

const subscribeHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getHydratedServerSnapshot = () => false;

export function StoreProvider({ children }: { children: ReactNode }) {
  const { cartLines, wishlist } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getHydratedServerSnapshot,
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [resolution, setResolution] = useState<CartResolution>({
    items: [],
    issues: [],
    lines: [],
  });
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [catalogCategories, setCatalogCategories] = useState<Category[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const cartRequestIdRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastIdRef = useRef(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    // Catalog data is needed by client-side features that cannot render
    // server-side: wishlist resolution and the live search dialog. It is
    // loaded once per session and shared through context.
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch("/api/catalog", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json().catch(() => null)) as {
          products?: Product[];
          categories?: Category[];
        } | null;
        if (cancelled || !data) return;
        if (Array.isArray(data.products)) setCatalogProducts(data.products);
        if (Array.isArray(data.categories)) {
          setCatalogCategories(data.categories);
        }
      } catch {
        // Catalog loading is best-effort; server-rendered pages still work.
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === CART_STORAGE_KEY ||
        event.key === WISHLIST_STORAGE_KEY
      ) {
        clientState = {
          cartLines: readCart(),
          wishlist: readWishlist(),
        };
        emitChange();
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message, tone });

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const refreshCart = useCallback(() => {
    const lines = getSnapshot().cartLines;
    const requestId = ++cartRequestIdRef.current;

    if (lines.length === 0) {
      setResolution({ items: [], issues: [], lines: [] });
      setCartError(null);
      setCartLoading(false);
      return;
    }

    setCartLoading(true);

    void (async () => {
      try {
        const response = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines }),
          cache: "no-store",
        });

        if (requestId !== cartRequestIdRef.current) return;
        if (!response.ok) throw new Error(`cart request failed: ${response.status}`);

        const data = (await response.json().catch(() => null)) as Partial<
          CartResolution
        > | null;

        // A malformed or partial response must never replace the last good
        // resolution or be mistaken for an empty cart.
        if (
          !data ||
          !Array.isArray(data.items) ||
          !Array.isArray(data.issues) ||
          !Array.isArray(data.lines)
        ) {
          throw new Error("invalid cart response");
        }

        const items = data.items;
        const issues = data.issues;
        const serverLines = parseCartLines(data.lines);

        if (requestId !== cartRequestIdRef.current) return;

        setResolution({ items, issues, lines: serverLines });
        setCartError(null);

        if (!cartLinesEqual(getSnapshot().cartLines, serverLines)) {
          updateState((current) => ({ ...current, cartLines: serverLines }));

          const adjusted = issues.find(
            (issue) => issue.code === "quantity_adjusted",
          );
          if (adjusted) notify(adjusted.message, "info");
        }
      } catch {
        if (requestId !== cartRequestIdRef.current) return;
        setCartError(
          "معرفناش نحدّث السلة من الخادم. اتأكدي من الاتصال وحاولي تاني.",
        );
      } finally {
        if (requestId === cartRequestIdRef.current) setCartLoading(false);
      }
    })();
  }, [notify]);

  useEffect(() => {
    if (!hydrated) return;
    // The cart is resolved asynchronously from D1 after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshCart();
  }, [hydrated, cartLines, refreshCart]);

  useEffect(() => {
    if (!hydrated) return;

    const handleRefresh = () => refreshCart();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshCart();
    };

    window.addEventListener("focus", handleRefresh);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", handleRefresh);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [hydrated, refreshCart]);

  const cartItems = resolution.items;
  const cartIssues = resolution.issues;

  const cartCount = useMemo(
    () => cartLines.reduce((count, line) => count + line.quantity, 0),
    [cartLines],
  );

  const wishlistItems = useMemo(() => {
    const byId = new Map(catalogProducts.map((product) => [product.id, product]));
    return wishlist
      .map((id) => byId.get(id))
      .filter((product): product is Product => Boolean(product));
  }, [wishlist, catalogProducts]);

  const addToCart = useCallback(
    (product: Product, options: AddToCartOptions = {}) => {
      const requestedQuantity = options.quantity ?? 1;
      const quantity =
        Number.isFinite(requestedQuantity) && requestedQuantity >= 1
          ? Math.min(
              Math.floor(requestedQuantity),
              CART_MAX_LINE_QUANTITY,
            )
          : 1;

      let variant: ProductVariant | null = null;

      if (product.variants?.length) {
        if (options.variantId) {
          variant =
            product.variants.find(
              (item) => item.id === options.variantId,
            ) ?? null;
        } else if (options.selection) {
          if (!isSelectionComplete(product, options.selection)) {
            notify("اختاري كل الخيارات الأول", "error");
            return false;
          }
          variant = findVariant(product, options.selection);
        } else {
          variant = getFirstAvailableVariant(product);
        }

        if (!variant) {
          notify("المنتج ده مش متوفر دلوقتي", "error");
          return false;
        }
      }

      const maxStock = getVariantStock(product, variant);
      if (maxStock <= 0) {
        notify("المنتج ده نفد من المخزون", "error");
        return false;
      }

      const existing = getSnapshot().cartLines.find(
        (line) =>
          line.productId === product.id &&
          line.variantId === (variant?.id ?? null),
      );

      const currentQuantity = existing?.quantity ?? 0;
      if (currentQuantity >= maxStock) {
        notify(`المتاح من ${product.name} بس ${maxStock}`, "error");
        return false;
      }

      const nextQuantity = Math.min(
        currentQuantity + quantity,
        maxStock,
        CART_MAX_LINE_QUANTITY,
      );

      updateState((current) => {
        const index = current.cartLines.findIndex(
          (line) =>
            line.productId === product.id &&
            line.variantId === (variant?.id ?? null),
        );

        if (index === -1) {
          return {
            ...current,
            cartLines: [
              ...current.cartLines,
              {
                productId: product.id,
                variantId: variant?.id ?? null,
                quantity: nextQuantity,
              },
            ],
          };
        }

        return {
          ...current,
          cartLines: current.cartLines.map((line, lineIndex) =>
            lineIndex === index
              ? { ...line, quantity: nextQuantity }
              : line,
          ),
        };
      });

      // Reflect the change immediately in the drawer/header while the next
      // authoritative D1 resolution is in flight.
      const optimisticItem = buildCartItem(product, variant, nextQuantity);
      cartRequestIdRef.current += 1;
      setResolution((current) => ({
        items: current.items.some((item) => item.key === optimisticItem.key)
          ? current.items.map((item) =>
              item.key === optimisticItem.key ? optimisticItem : item,
            )
          : [...current.items, optimisticItem],
        issues: current.issues.filter(
          (issue) => issue.key !== optimisticItem.key,
        ),
        lines: getSnapshot().cartLines,
      }));

      if (!options.silent) {
        const variantSuffix = variant
          ? ` — ${product.options
              ?.map((option) => {
                const value = option.values.find(
                  (item) => item.id === variant.options[option.id],
                );
                return value?.label;
              })
              .filter(Boolean)
              .join(" · ")}`
          : "";
        notify(
          nextQuantity < currentQuantity + quantity
            ? `ضفنا الكمية المتاحة بس من ${product.name}`
            : `اتضاف للسلة: ${product.name}${variantSuffix}`,
        );
      }

      return true;
    },
    [notify],
  );

  const updateQuantity = useCallback(
    (
      productId: string,
      variantId: string | null,
      quantity: number,
    ) => {
      const line = getSnapshot().cartLines.find(
        (item) =>
          item.productId === productId &&
          item.variantId === (variantId ?? null),
      );
      if (!line) return false;

      if (!Number.isInteger(quantity) || quantity < 1) {
        notify("الكمية لازم تكون رقم صحيح أكبر من صفر", "error");
        return false;
      }

      const resolved = resolution.items.find(
        (item) =>
          item.product.id === productId &&
          (item.variant?.id ?? null) === (variantId ?? null),
      );

      if (resolved && quantity > resolved.maxStock) {
        notify(
          `المتاح من ${resolved.product.name} بس ${resolved.maxStock}`,
          "error",
        );
        return false;
      }

      const nextQuantity = Math.min(
        quantity,
        resolved?.maxStock ?? CART_MAX_LINE_QUANTITY,
        CART_MAX_LINE_QUANTITY,
      );

      updateState((current) => ({
        ...current,
        cartLines: current.cartLines.map((item) =>
          item.productId === productId &&
          item.variantId === (variantId ?? null)
            ? { ...item, quantity: nextQuantity }
            : item,
        ),
      }));

      if (resolved) {
        const optimisticItem = buildCartItem(
          resolved.product,
          resolved.variant,
          nextQuantity,
        );
        cartRequestIdRef.current += 1;
        setResolution((current) => ({
          ...current,
          items: current.items.map((item) =>
            item.key === optimisticItem.key ? optimisticItem : item,
          ),
          lines: getSnapshot().cartLines,
        }));
      }

      if (nextQuantity < quantity) {
        notify(`ظبطنا الكمية على ${nextQuantity} حسب المتاح`, "info");
      }

      return true;
    },
    [notify, resolution.items],
  );

  const removeItem = useCallback(
    (productId: string, variantId: string | null) => {
      const key = cartItemKey(productId, variantId);
      updateState((current) => ({
        ...current,
        cartLines: current.cartLines.filter(
          (line) =>
            !(
              line.productId === productId &&
              line.variantId === (variantId ?? null)
            ),
        ),
      }));
      cartRequestIdRef.current += 1;
      setResolution((current) => ({
        items: current.items.filter((item) => item.key !== key),
        issues: current.issues.filter((issue) => issue.key !== key),
        lines: getSnapshot().cartLines,
      }));
      notify("اتشال المنتج من السلة", "info");
    },
    [notify],
  );

  const clearCart = useCallback(() => {
    updateState((current) => ({ ...current, cartLines: [] }));
    cartRequestIdRef.current += 1;
    setResolution({ items: [], issues: [], lines: [] });
  }, []);

  const toggleWishlist = useCallback(
    (product: Product) => {
      const exists = getSnapshot().wishlist.includes(product.id);
      updateState((current) => ({
        ...current,
        wishlist: exists
          ? current.wishlist.filter((id) => id !== product.id)
          : [...current.wishlist, product.id],
      }));
      notify(
        exists
          ? `اتشالت من المفضلة: ${product.name}`
          : `اتضافت للمفضلة: ${product.name}`,
        exists ? "info" : "success",
      );
    },
    [notify],
  );

  const removeFromWishlist = useCallback(
    (productId: string) => {
      updateState((current) => ({
        ...current,
        wishlist: current.wishlist.filter((id) => id !== productId),
      }));
      notify("اتشالت القطعة من المفضلة", "info");
    },
    [notify],
  );

  const clearWishlist = useCallback(() => {
    updateState((current) => ({ ...current, wishlist: [] }));
    notify("فضّينا المفضلة", "info");
  }, [notify]);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist],
  );

  return (
    <StoreContext.Provider
      value={{
        hydrated,
        cartLines,
        cartItems,
        cartCount,
        cartIssues,
        cartLoading,
        cartError,
        refreshCart,
        cartOpen,
        openCart,
        closeCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        wishlist,
        wishlistItems,
        catalogProducts,
        catalogCategories,
        catalogLoading,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
        notify,
      }}
    >
      {children}

      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-x-4 bottom-5 z-[80] flex justify-center"
          >
            <div
              className={cn(
                "flex max-w-md items-center gap-2.5 rounded-full border px-5 py-3 text-sm font-medium shadow-soft",
                toast.tone === "error"
                  ? "border-pink-deep/30 bg-pink text-plum"
                  : toast.tone === "info"
                    ? "border-white/10 bg-plum text-cream"
                    : "border-white/10 bg-plum text-cream",
              )}
            >
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full",
                  toast.tone === "success" && "bg-sage text-plum",
                  toast.tone === "error" && "bg-plum text-cream",
                  toast.tone === "info" && "bg-cream/20 text-cream",
                )}
              >
                {toast.tone === "error" ? (
                  <AlertCircle
                    className="size-3"
                    strokeWidth={2.4}
                    aria-hidden="true"
                  />
                ) : toast.tone === "info" ? (
                  <Info
                    className="size-3"
                    strokeWidth={2.4}
                    aria-hidden="true"
                  />
                ) : (
                  <Check
                    className="size-3"
                    strokeWidth={2.6}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span>{toast.message}</span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used within StoreProvider");
  }
  return context;
}
