export interface PurchaseRecord {
  bookId: string;
  purchasedAt: string;
}

export interface CheckoutCustomer {
  name: string;
  email: string;
}

export interface CheckoutItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
}

export interface CheckoutRequestBody {
  customer: CheckoutCustomer;
  items: CheckoutItem[];
}

export interface CheckoutResponseBody {
  ok: boolean;
  orderId?: string;
  purchasedBookIds?: string[];
  error?: string;
}
