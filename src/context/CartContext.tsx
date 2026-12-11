import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { CartItem, Product } from '../types';
import { validateStock } from '../lib/stockValidation';
import { supabase } from '../lib/supabase';

const CART_STORAGE_KEY = 'mimiko-cart';
const GUEST_WISHLIST_STORAGE_KEY = 'mimiko-guest-wishlist';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) as T : fallback;
  } catch (error) {
    console.warn(`Unable to restore ${key} from local storage.`, error);
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Unable to persist ${key} to local storage.`, error);
  }
}

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product, quantity?: number, size?: string, color?: string) => Promise<{ success: boolean; message?: string }>;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => Promise<{ success: boolean; message?: string }>;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<{ success: boolean; message?: string }>;
  isInWishlist: (productId: string) => boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readStorage<CartItem[]>(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() => readStorage<string[]>(GUEST_WISHLIST_STORAGE_KEY, []));
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    writeStorage(CART_STORAGE_KEY, items);
  }, [items]);

  useEffect(() => {
    if (!userId) writeStorage(GUEST_WISHLIST_STORAGE_KEY, wishlist);
  }, [userId, wishlist]);

  useEffect(() => {
    let active = true;
    const loadWishlist = async (customerId: string) => {
      const { data, error } = await supabase
        .from('wishlists')
        .select('product_id')
        .eq('customer_id', customerId);
      if (error) {
        console.error('Unable to load saved products:', error);
        return;
      }
      const savedIds = (data || []).map((item) => item.product_id);
      const guestIds = readStorage<string[]>(GUEST_WISHLIST_STORAGE_KEY, []);
      if (guestIds.length) {
        const { error: mergeError } = await supabase.from('wishlists').upsert(
          guestIds.map((productId) => ({ customer_id: customerId, product_id: productId })),
          { onConflict: 'customer_id,product_id' },
        );
        if (mergeError) {
          console.error('Unable to migrate guest favorites to the account:', mergeError);
          if (active) setWishlist(savedIds);
          return;
        }
        try {
          localStorage.removeItem(GUEST_WISHLIST_STORAGE_KEY);
        } catch (storageError) {
          console.error('Unable to clear migrated guest favorites:', storageError);
        }
      }
      if (active) setWishlist([...new Set([...savedIds, ...guestIds])]);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const customerId = session?.user.id || null;
      setUserId(customerId);
      if (customerId) {
        window.setTimeout(() => void loadWishlist(customerId), 0);
      } else {
        setWishlist(readStorage<string[]>(GUEST_WISHLIST_STORAGE_KEY, []));
      }
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Unable to restore authentication state:', error);
        return;
      }
      const customerId = data.session?.user.id || null;
      if (active) {
        setUserId(customerId);
        if (customerId) void loadWishlist(customerId);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const addItem = useCallback(async (product: Product, quantity = 1, size?: string, color?: string) => {
    // Validate stock
    const validation = await validateStock(product.id, quantity);
    
    if (!validation.valid) {
      return { success: false, message: validation.message };
    }

    const existing = items.find(item => item.product.id === product.id);
    const newQuantity = (existing?.quantity || 0) + quantity;
    if (newQuantity > product.stock_quantity) {
      return { success: false, message: `Only ${product.stock_quantity} items are currently available.` };
    }

    setItems(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: newQuantity }
            : item
        );
      }
      return [...prev, { product, quantity, selectedSize: size, selectedColor: color }];
    });

    return { success: true, message: 'Added to cart' };
  }, [items]);

  const removeItem = useCallback((productId: string) => {
    setItems(prev => prev.filter(item => item.product.id !== productId));
  }, []);

  const updateQuantity = useCallback(async (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems(prev => prev.filter(item => item.product.id !== productId));
      return { success: true, message: 'Removed from cart' };
    }

    // Get current cart item
    const currentItem = items.find(item => item.product.id === productId);
    if (!currentItem) {
      return { success: false, message: 'Product not in cart' };
    }

    // Validate stock
    const validation = await validateStock(productId, quantity);
    
    if (!validation.valid) {
      return { success: false, message: validation.message };
    }

    setItems(prev =>
      prev.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );

    return { success: true, message: 'Quantity updated' };
  }, [items]);

  const clearCart = useCallback(() => setItems([]), []);

  const toggleWishlist = useCallback(async (productId: string) => {
    const wasSaved = wishlist.includes(productId);
    const previousWishlist = wishlist;
    setWishlist(wasSaved
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId]);

    if (!userId) return { success: true };

    try {
      const result = wasSaved
        ? await supabase.from('wishlists').delete().eq('customer_id', userId).eq('product_id', productId)
        : await supabase.from('wishlists').upsert(
          { customer_id: userId, product_id: productId },
          { onConflict: 'customer_id,product_id' },
        );
      if (result.error) throw result.error;
    } catch (error) {
      console.error('Unable to update saved products:', error);
      setWishlist(previousWishlist);
      return { success: false, message: error instanceof Error ? error.message : 'Unable to update saved products.' };
    }
    return { success: true };
  }, [userId, wishlist]);

  const isInWishlist = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => {
    const price = item.product.sale_price ?? item.product.price;
    return sum + price * item.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items, addItem, removeItem, updateQuantity, clearCart,
        totalItems, totalPrice, wishlist, toggleWishlist, isInWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
