"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addBookToCart,
  CART_STORAGE_KEY,
  CART_UPDATED_EVENT,
  clearStoredCart,
  getCartItemCount,
  getCartSubtotal,
  getStoredCart,
  removeBookFromCart,
  setBookQuantity,
} from "@/lib/cart";
import type { CartBookInput, CartItem } from "@/types/cart";

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);

  const refreshCart = useCallback(() => {
    setItems(getStoredCart());
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) {
        refreshCart();
      }
    };

    const handleCartUpdate = () => {
      refreshCart();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdate);
    const frame = window.requestAnimationFrame(handleCartUpdate);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdate);
    };
  }, [refreshCart]);

  const itemCount = useMemo(() => getCartItemCount(items), [items]);
  const subtotal = useMemo(() => getCartSubtotal(items), [items]);

  const addItem = useCallback((book: CartBookInput, quantity = 1) => {
    setItems(addBookToCart(book, quantity));
  }, []);

  const removeItem = useCallback((bookId: string) => {
    setItems(removeBookFromCart(bookId));
  }, []);

  const setItemQuantity = useCallback((bookId: string, quantity: number) => {
    setItems(setBookQuantity(bookId, quantity));
  }, []);

  const clearCart = useCallback(() => {
    setItems(clearStoredCart());
  }, []);

  return {
    items,
    itemCount,
    subtotal,
    addItem,
    removeItem,
    setItemQuantity,
    clearCart,
    refreshCart,
  };
}
