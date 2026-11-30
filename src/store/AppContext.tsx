import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CartItem,
  CustomerProfile,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  StoreSettings,
} from '../types';
import {
  INITIAL_CUSTOMER,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
} from '../data/initialData';
import { playOrderChime } from '../utils/sound';

const STORAGE_KEYS = {
  products: 'dasj_products_v1',
  orders: 'dasj_orders_v1',
  settings: 'dasj_settings_v1',
  customer: 'dasj_customer_v1',
  myOrderIds: 'dasj_my_order_ids_v1',
};

const SYNC_CHANNEL = 'disk-agua-sao-judas-sync-v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export interface PlaceOrderInput {
  customer: CustomerProfile;
  paymentMethod: PaymentMethod;
  changeFor?: number | null;
  notes?: string;
  scheduledFor?: string;
}

interface AppContextValue {
  products: Product[];
  orders: Order[];
  settings: StoreSettings;
  customerProfile: CustomerProfile;
  cart: CartItem[];
  myOrderIds: string[];
  addToCart: (product: Product, includeVasilhame?: boolean, quantity?: number) => void;
  updateCartQuantity: (productId: string, includeVasilhame: boolean, delta: number) => void;
  removeFromCart: (productId: string, includeVasilhame: boolean) => void;
  clearCart: () => void;
  loadOrderIntoCart: (order: Order) => void;
  placeOrder: (input: PlaceOrderInput) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updateProduct: (productId: string, patch: Partial<Product>) => void;
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateSettings: (patch: Partial<StoreSettings>) => void;
  saveCustomerProfile: (profile: CustomerProfile) => void;
  resetDemoData: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() =>
    readStorage(STORAGE_KEYS.products, INITIAL_PRODUCTS)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage(STORAGE_KEYS.orders, INITIAL_ORDERS)
  );
  const [settings, setSettings] = useState<StoreSettings>(() =>
    readStorage(STORAGE_KEYS.settings, INITIAL_SETTINGS)
  );
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(() =>
    readStorage(STORAGE_KEYS.customer, INITIAL_CUSTOMER)
  );
  const [myOrderIds, setMyOrderIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.myOrderIds, ['ord-1042'])
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const broadcastSync = useCallback((eventType: string) => {
    try {
      if ('BroadcastChannel' in window) {
        const ch = new BroadcastChannel(SYNC_CHANNEL);
        ch.postMessage({ type: eventType, ts: Date.now() });
        ch.close();
      }
    } catch {
      // Fallback handled by storage event
    }
  }, []);

  useEffect(() => {
    const syncFromStorage = () => {
      setProducts(readStorage(STORAGE_KEYS.products, INITIAL_PRODUCTS));
      setOrders(readStorage(STORAGE_KEYS.orders, INITIAL_ORDERS));
      setSettings(readStorage(STORAGE_KEYS.settings, INITIAL_SETTINGS));
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key && Object.values(STORAGE_KEYS).includes(e.key)) {
        syncFromStorage();
      }
    };
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(SYNC_CHANNEL);
      channel.onmessage = (ev) => {
        syncFromStorage();
        if (ev.data?.type === 'new_order') {
          playOrderChime();
        }
      };
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  }, []);

  const addToCart = useCallback(
    (product: Product, includeVasilhame = false, quantity = 1) => {
      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (item) =>
            item.productId === product.id && item.includeVasilhame === includeVasilhame
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + quantity,
            unitPrice: product.price,
            vasilhamePrice: product.vasilhamePrice,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            productName: `${product.name} ${product.volume}`,
            unitPrice: product.price,
            vasilhamePrice: product.vasilhamePrice,
            includeVasilhame,
            quantity,
            image: product.image,
          },
        ];
      });
    },
    []
  );

  const updateCartQuantity = useCallback(
    (productId: string, includeVasilhame: boolean, delta: number) => {
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.productId === productId && item.includeVasilhame === includeVasilhame) {
              return { ...item, quantity: item.quantity + delta };
            }
            return item;
          })
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const removeFromCart = useCallback((productId: string, includeVasilhame: boolean) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.includeVasilhame === includeVasilhame)
      )
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const loadOrderIntoCart = useCallback(
    (order: Order) => {
      const rebuilt: CartItem[] = order.items.map((item) => {
        const liveProduct = products.find((p) => p.id === item.productId);
        return {
          ...item,
          unitPrice: liveProduct?.price ?? item.unitPrice,
          vasilhamePrice: liveProduct?.vasilhamePrice ?? item.vasilhamePrice,
          image: liveProduct?.image ?? item.image,
        };
      });
      setCart(rebuilt);
      showToast(`Itens do pedido ${order.code} adicionados à sacola!`);
    },
    [products, showToast]
  );

  const saveCustomerProfile = useCallback((profile: CustomerProfile) => {
    setCustomerProfile(profile);
    writeStorage(STORAGE_KEYS.customer, profile);
  }, []);

  const placeOrder = useCallback(
    (input: PlaceOrderInput): Order => {
      const subtotal = cart.reduce(
        (sum, item) =>
          sum +
          (item.unitPrice + (item.includeVasilhame ? item.vasilhamePrice : 0)) * item.quantity,
        0
      );
      const deliveryFee = settings.deliveryFee;
      const total = subtotal + deliveryFee;

      const numericCodes = orders
        .map((o) => parseInt(o.code.replace('#', ''), 10))
        .filter((n) => !Number.isNaN(n));
      const nextNum = numericCodes.length > 0 ? Math.max(...numericCodes) + 1 : 1044;
      const nowIso = new Date().toISOString();

      const newOrder: Order = {
        id: `ord-${nextNum}-${Date.now()}`,
        code: `#${nextNum}`,
        createdAt: nowIso,
        updatedAt: nowIso,
        status: 'novo',
        items: [...cart],
        subtotal,
        deliveryFee,
        total,
        customer: input.customer,
        paymentMethod: input.paymentMethod,
        changeFor: input.changeFor ?? null,
        notes: input.notes?.trim() || undefined,
        scheduledFor: input.scheduledFor,
      };

      const updatedOrders = [newOrder, ...orders];
      setOrders(updatedOrders);
      writeStorage(STORAGE_KEYS.orders, updatedOrders);

      const updatedMyIds = [newOrder.id, ...myOrderIds];
      setMyOrderIds(updatedMyIds);
      writeStorage(STORAGE_KEYS.myOrderIds, updatedMyIds);

      saveCustomerProfile(input.customer);
      setCart([]);
      playOrderChime();
      broadcastSync('new_order');
      showToast(`Pedido ${newOrder.code} enviado com sucesso!`);

      return newOrder;
    },
    [cart, orders, myOrderIds, settings.deliveryFee, saveCustomerProfile, broadcastSync, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) => {
        const updated = prev.map((order) =>
          order.id === orderId
            ? { ...order, status, updatedAt: new Date().toISOString() }
            : order
        );
        writeStorage(STORAGE_KEYS.orders, updated);
        return updated;
      });
      broadcastSync('order_updated');
    },
    [broadcastSync]
  );

  const updateProduct = useCallback(
    (productId: string, patch: Partial<Product>) => {
      setProducts((prev) => {
        const updated = prev.map((p) => (p.id === productId ? { ...p, ...patch } : p));
        writeStorage(STORAGE_KEYS.products, updated);
        return updated;
      });
      broadcastSync('products_updated');
    },
    [broadcastSync]
  );

  const addProduct = useCallback(
    (product: Omit<Product, 'id'>) => {
      const slug =
        product.name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-') +
        '-' +
        Date.now().toString().slice(-4);
      const created: Product = { ...product, id: slug };
      setProducts((prev) => {
        const updated = [...prev, created];
        writeStorage(STORAGE_KEYS.products, updated);
        return updated;
      });
      broadcastSync('products_updated');
      showToast(`${product.name} adicionado ao catálogo!`);
    },
    [broadcastSync, showToast]
  );

  const updateSettings = useCallback(
    (patch: Partial<StoreSettings>) => {
      setSettings((prev) => {
        const updated = { ...prev, ...patch };
        writeStorage(STORAGE_KEYS.settings, updated);
        return updated;
      });
      broadcastSync('settings_updated');
    },
    [broadcastSync]
  );

  const resetDemoData = useCallback(() => {
    setProducts(INITIAL_PRODUCTS);
    setOrders(INITIAL_ORDERS);
    setSettings(INITIAL_SETTINGS);
    setCustomerProfile(INITIAL_CUSTOMER);
    setMyOrderIds(['ord-1042']);
    setCart([]);

    writeStorage(STORAGE_KEYS.products, INITIAL_PRODUCTS);
    writeStorage(STORAGE_KEYS.orders, INITIAL_ORDERS);
    writeStorage(STORAGE_KEYS.settings, INITIAL_SETTINGS);
    writeStorage(STORAGE_KEYS.customer, INITIAL_CUSTOMER);
    writeStorage(STORAGE_KEYS.myOrderIds, ['ord-1042']);

    broadcastSync('reset');
    showToast('Dados de demonstração restaurados!');
  }, [broadcastSync, showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      products,
      orders,
      settings,
      customerProfile,
      cart,
      myOrderIds,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      loadOrderIntoCart,
      placeOrder,
      updateOrderStatus,
      updateProduct,
      addProduct,
      updateSettings,
      saveCustomerProfile,
      resetDemoData,
      toast,
      showToast,
    }),
    [
      products,
      orders,
      settings,
      customerProfile,
      cart,
      myOrderIds,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      loadOrderIntoCart,
      placeOrder,
      updateOrderStatus,
      updateProduct,
      addProduct,
      updateSettings,
      saveCustomerProfile,
      resetDemoData,
      toast,
      showToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
