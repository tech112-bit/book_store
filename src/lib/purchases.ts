import type { PurchaseRecord } from "@/types/order";
import { sanitizeTextInput, validateBookId } from "@/lib/validation";

export const PURCHASE_STORAGE_KEY = "bookstore.purchased.pdfs";
export const PURCHASE_UPDATED_EVENT = "bookstore:purchase-updated";

function isBrowser() {
  return typeof window !== "undefined";
}

function sanitizePurchaseRecords(value: unknown): PurchaseRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const safe: PurchaseRecord[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const candidate = item as Partial<PurchaseRecord>;
    if (
      typeof candidate.bookId !== "string" ||
      typeof candidate.purchasedAt !== "string"
    ) {
      continue;
    }
    const safeBookId = sanitizeTextInput(candidate.bookId, 64);
    if (!validateBookId(safeBookId).ok || Number.isNaN(new Date(candidate.purchasedAt).getTime())) {
      continue;
    }

    safe.push({
      bookId: safeBookId,
      purchasedAt: candidate.purchasedAt,
    });
  }

  return safe;
}

function emitPurchaseUpdate() {
  if (!isBrowser()) {
    return;
  }

  window.dispatchEvent(new Event(PURCHASE_UPDATED_EVENT));
}

export function getPurchasedRecords(): PurchaseRecord[] {
  if (!isBrowser()) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(PURCHASE_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    return sanitizePurchaseRecords(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function savePurchasedRecords(records: PurchaseRecord[]): PurchaseRecord[] {
  const safe = sanitizePurchaseRecords(records);

  if (!isBrowser()) {
    return safe;
  }

  window.localStorage.setItem(PURCHASE_STORAGE_KEY, JSON.stringify(safe));
  emitPurchaseUpdate();
  return safe;
}

export function markBookAsPurchased(bookId: string): PurchaseRecord[] {
  const safeBookId = sanitizeTextInput(bookId, 64);
  if (!validateBookId(safeBookId).ok) {
    return getPurchasedRecords();
  }
  const current = getPurchasedRecords();
  const alreadyExists = current.some((record) => record.bookId === safeBookId);

  if (alreadyExists) {
    return current;
  }

  return savePurchasedRecords([
    ...current,
    {
      bookId: safeBookId,
      purchasedAt: new Date().toISOString(),
    },
  ]);
}

export function isBookPurchased(bookId: string): boolean {
  const safeBookId = sanitizeTextInput(bookId, 64);
  if (!validateBookId(safeBookId).ok) {
    return false;
  }
  return getPurchasedRecords().some((record) => record.bookId === safeBookId);
}

export function markBooksAsPurchased(bookIds: string[]): PurchaseRecord[] {
  const uniqueIds = Array.from(
    new Set(
      bookIds
        .map((id) => sanitizeTextInput(id, 64))
        .filter((id) => validateBookId(id).ok),
    ),
  );
  if (uniqueIds.length === 0) {
    return getPurchasedRecords();
  }

  const current = getPurchasedRecords();
  const currentIds = new Set(current.map((record) => record.bookId));
  const purchasedAt = new Date().toISOString();

  const additions = uniqueIds
    .filter((bookId) => !currentIds.has(bookId))
    .map((bookId) => ({
      bookId,
      purchasedAt,
    }));

  if (additions.length === 0) {
    return current;
  }

  return savePurchasedRecords([...current, ...additions]);
}
