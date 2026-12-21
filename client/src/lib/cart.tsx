import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type LocalCartItem = {
  productId: number;
  slug: string;
  name: string;
  image: string | null;
  storeName: string;
  price: string | null;
  stock: number | null;
  quantity: number;
};

type CartContextValue = {
  items: LocalCartItem[];
  count: number;
  subtotal: number;
  add: (item: Omit<LocalCartItem, "quantity">, quantity?: number) => { ok: boolean; message?: string };
  update: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
};

const STORAGE_KEY = "rj-marketplace-cart";
const CartContext = createContext<CartContextValue | null>(null);

function toPrice(value: string | null) {
  if (!value) return 0;
  const normalized = value.replace(/[^0-9,.-]/g, "").replace(/,(?=\d{1,3}$)/, ".").replace(/,/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<LocalCartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as LocalCartItem[]; } catch { return []; }
  });
  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(items)), [items]);
  const value = useMemo<CartContextValue>(() => ({
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + toPrice(item.price) * item.quantity, 0),
    add: (item, quantity = 1) => {
      if (!Number.isInteger(quantity) || quantity < 1) return { ok: false, message: "Quantité invalide" };
      if (item.stock === null) return { ok: false, message: "Stock non confirmé pour ce produit" };
      setItems(current => {
        const existing = current.find(line => line.productId === item.productId);
        const nextQuantity = (existing?.quantity ?? 0) + quantity;
        if (nextQuantity > item.stock!) return current;
        return existing ? current.map(line => line.productId === item.productId ? { ...line, quantity: nextQuantity } : line) : [...current, { ...item, quantity }];
      });
      const existing = items.find(line => line.productId === item.productId);
      if ((existing?.quantity ?? 0) + quantity > item.stock) return { ok: false, message: "Quantité supérieure au stock" };
      return { ok: true };
    },
    update: (productId, quantity) => setItems(current => current.flatMap(item => item.productId === productId ? (quantity > 0 && (item.stock === null || quantity <= item.stock) ? [{ ...item, quantity }] : []) : [item])),
    remove: productId => setItems(current => current.filter(item => item.productId !== productId)),
    clear: () => setItems([]),
  }), [items]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}

