"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getPurchasedRecords,
  isBookPurchased,
  markBookAsPurchased,
  PURCHASE_STORAGE_KEY,
  PURCHASE_UPDATED_EVENT,
} from "@/lib/purchases";
import type { PurchaseRecord } from "@/types/order";

export function usePurchases() {
  const [records, setRecords] = useState<PurchaseRecord[]>([]);

  const refreshPurchases = useCallback(() => {
    setRecords(getPurchasedRecords());
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === PURCHASE_STORAGE_KEY) {
        refreshPurchases();
      }
    };

    const handlePurchaseUpdate = () => {
      refreshPurchases();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(PURCHASE_UPDATED_EVENT, handlePurchaseUpdate);
    const frame = window.requestAnimationFrame(handlePurchaseUpdate);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(PURCHASE_UPDATED_EVENT, handlePurchaseUpdate);
    };
  }, [refreshPurchases]);

  const purchasedBookIds = useMemo(
    () => new Set(records.map((record) => record.bookId)),
    [records],
  );

  const buyPdf = useCallback((bookId: string) => {
    setRecords(markBookAsPurchased(bookId));
  }, []);

  const hasPurchased = useCallback(
    (bookId: string) => {
      if (purchasedBookIds.has(bookId)) {
        return true;
      }

      return isBookPurchased(bookId);
    },
    [purchasedBookIds],
  );

  return {
    records,
    purchasedBookIds,
    buyPdf,
    hasPurchased,
    refreshPurchases,
  };
}
