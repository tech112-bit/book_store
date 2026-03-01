import type { CartBookInput, CartItem } from "@/types/cart";
import { sanitizeDisplayText, sanitizeTextInput, validateBookId } from "@/lib/validation";

export const CART_STORAGE_KEY = "bookstore.cart.items";
export const CART_UPDATED_EVENT = "bookstore:cart-updated";

function isBrowser() {
  return typeof window !== "undefined";
}

function sanitizeCoverTone(value: string) {
  const trimmed = sanitizeTextInput(value, 160);
  if (
    /^linear-gradient\([\w\s,.%#()-]+\)$/i.test(trimmed) ||
    /^#([a-f0-9]{3}|[a-f0-9]{6})$/i.test(trimmed) ||
    /^rgba?\([\d\s,.%]+\)$/i.test(trimmed) ||
    /^hsla?\([\d\s,.%]+\)$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return "linear-gradient(135deg, #496177 0%, #7892a8 100%)";
}

function sanitizeCart(items: unknown): CartItem[] {
  if (!Array.isArray(items)) {
    return [];
  }

  const safeItems: CartItem[] = [];

  for (const item of items) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const candidate = item as Partial<CartItem>;
    if (
      typeof candidate.id !== "string" ||
      typeof candidate.title !== "string" ||
      typeof candidate.author !== "string" ||
      typeof candidate.price !== "number" ||
      !Number.isFinite(candidate.price)
    ) {
      continue;
    }

    const quantityValue =
      typeof candidate.quantity === "number" && Number.isFinite(candidate.quantity)
        ? Math.max(1, Math.floor(candidate.quantity))
        : 1;

    const id = sanitizeTextInput(candidate.id, 64);
    const title = sanitizeDisplayText(candidate.title, 200);
    const author = sanitizeDisplayText(candidate.author, 120);
    if (!validateBookId(id).ok || !title || !author || candidate.price <= 0) {
      continue;
    }

    safeItems.push({
      id,
      title,
      author,
      price: candidate.price,
      coverTone:
        typeof candidate.coverTone === "string"
          ? sanitizeCoverTone(candidate.coverTone)
          : "linear-gradient(135deg, #496177 0%, #7892a8 100%)",
      quantity: quantityValue,
    });
  }

  return safeItems;
}

function emitCartUpdate() {
  if (!isBrowser()) {
    return;
  }

  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export function getStoredCart(): CartItem[] {
  if (!isBrowser()) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    return sanitizeCart(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveStoredCart(items: CartItem[]): CartItem[] {
  const safeItems = sanitizeCart(items);

  if (!isBrowser()) {
    return safeItems;
  }

  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(safeItems));
  emitCartUpdate();
  return safeItems;
}

export function addBookToCart(book: CartBookInput, quantity = 1): CartItem[] {
  const safeQuantity = Math.max(1, Math.floor(quantity));
  const safeId = sanitizeTextInput(book.id, 64);
  const safeTitle = sanitizeDisplayText(book.title, 200);
  const safeAuthor = sanitizeDisplayText(book.author, 120);
  if (!validateBookId(safeId).ok || !safeTitle || !safeAuthor || !Number.isFinite(book.price) || book.price <= 0) {
    return getStoredCart();
  }

  const items = getStoredCart();
  const existingItem = items.find((item) => item.id === safeId);

  if (existingItem) {
    existingItem.quantity += safeQuantity;
    return saveStoredCart(items);
  }

  return saveStoredCart([
    ...items,
    {
      id: safeId,
      title: safeTitle,
      author: safeAuthor,
      price: book.price,
      coverTone: sanitizeCoverTone(book.coverTone),
      quantity: safeQuantity,
    },
  ]);
}

export function setBookQuantity(bookId: string, quantity: number): CartItem[] {
  const safeBookId = sanitizeTextInput(bookId, 64);
  if (!validateBookId(safeBookId).ok) {
    return getStoredCart();
  }
  const safeQuantity = Math.floor(quantity);
  const items = getStoredCart();

  if (safeQuantity <= 0) {
    return saveStoredCart(items.filter((item) => item.id !== safeBookId));
  }

  return saveStoredCart(
    items.map((item) =>
      item.id === safeBookId ? { ...item, quantity: safeQuantity } : item,
    ),
  );
}

export function removeBookFromCart(bookId: string): CartItem[] {
  const safeBookId = sanitizeTextInput(bookId, 64);
  if (!validateBookId(safeBookId).ok) {
    return getStoredCart();
  }
  const items = getStoredCart();
  return saveStoredCart(items.filter((item) => item.id !== safeBookId));
}

export function clearStoredCart(): CartItem[] {
  return saveStoredCart([]);
}

export function getCartItemCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
