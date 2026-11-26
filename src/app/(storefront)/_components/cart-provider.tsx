'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { CartSummary } from '@/modules/cart/domain/entities';

interface CartContextValue {
  cart: CartSummary | null;
  setCart: (cart: CartSummary) => void;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue>({
  cart: null,
  setCart: () => {},
  refreshCart: async () => {},
});

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartSummary | null>(null);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as { data: CartSummary };
      setCart(json.data);
    } catch {
      // Silencioso no carregamento inicial do header
    }
  }, []);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  return (
    <CartContext.Provider value={{ cart, setCart, refreshCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
