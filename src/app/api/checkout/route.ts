import { NextResponse } from "next/server";
import type {
  CheckoutItem,
  CheckoutRequestBody,
  CheckoutResponseBody,
} from "@/types/order";
import {
  normalizeEmail,
  sanitizeDisplayText,
  sanitizeTextInput,
  validateBookId,
  validateEmail,
} from "@/lib/validation";
import { getAuthSession } from "@/lib/auth";
import { validateCsrf } from "@/lib/csrf";
import { query, withTransaction } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isJsonContentType, isSameOrigin } from "@/lib/security";
import { createPdfAccessToken, parsePdfAccessToken, PDF_ACCESS_COOKIE } from "@/lib/pdfAccess";

function isValidItem(item: CheckoutItem): boolean {
  const id = sanitizeTextInput(item.id ?? "", 64);
  const title = sanitizeDisplayText(item.title ?? "", 200);

  return (
    typeof item.id === "string" &&
    validateBookId(id).ok &&
    typeof item.title === "string" &&
    title.length > 0 &&
    typeof item.price === "number" &&
    Number.isFinite(item.price) &&
    item.price > 0 &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0
  );
}

function createOrderId() {
  return `ORD-${Date.now()}-${Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0")}`;
}

function getCookieValue(req: Request, cookieName: string): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) {
    return null;
  }

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const [key, ...rest] = pair.trim().split("=");
    if (key === cookieName) {
      return rest.join("=");
    }
  }

  return null;
}

type CheckoutBookRow = {
  id: string;
  title: string;
  author: string;
  cover_tone: string;
  price: string | number;
};

function toNumber(value: string | number) {
  if (typeof value === "number") {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Invalid origin." },
      { status: 403 },
    );
  }
  if (!isJsonContentType(req)) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Content-Type must be application/json." },
      { status: 415 },
    );
  }
  const csrf = validateCsrf(req);
  if (!csrf.ok) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: csrf.error },
      { status: 403 },
    );
  }
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`checkout:${ip}`, { windowMs: 15 * 60 * 1000, max: 30 });
  if (!rate.allowed) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Too many checkout attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }
  const session = await getAuthSession("user");
  if (!session || session.role !== "user") {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Unauthorized." },
      { status: 401 },
    );
  }

  let body: CheckoutRequestBody | null = null;

  try {
    body = (await req.json()) as CheckoutRequestBody;
  } catch {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Invalid request body." },
      { status: 400 },
    );
  }

  if (!body) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Missing checkout payload." },
      { status: 400 },
    );
  }

  const customerName = sanitizeDisplayText(body.customer?.name ?? "", 120);
  const customerEmail = normalizeEmail(body.customer?.email ?? "");
  const items = Array.isArray(body.items) ? body.items : [];

  if (!customerName || customerName.length < 2) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Please enter a valid name." },
      { status: 400 },
    );
  }

  if (!validateEmail(customerEmail).ok) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (items.length === 0 || !items.every(isValidItem)) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Your cart is empty or invalid." },
      { status: 400 },
    );
  }
  if (items.length > 100) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Too many items in a single checkout." },
      { status: 400 },
    );
  }

  const requestedBookIds = Array.from(new Set(items.map((item) => item.id)));
  const booksResult = await query<CheckoutBookRow>(
    `
      SELECT id, title, author, cover_tone, price
      FROM books
      WHERE is_published = true AND id = ANY($1::text[])
    `,
    [requestedBookIds],
  );
  const catalogMap = new Map(booksResult.rows.map((book) => [book.id, book]));

  if (catalogMap.size !== requestedBookIds.length) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Cart contains an unknown book." },
      { status: 400 },
    );
  }

  const aggregatedItems = new Map<
    string,
    {
      id: string;
      title: string;
      unitPrice: number;
      quantity: number;
    }
  >();

  for (const item of items) {
    const serverBook = catalogMap.get(item.id);
    if (!serverBook) {
      return NextResponse.json<CheckoutResponseBody>(
        { ok: false, error: "Cart contains an unknown book." },
        { status: 400 },
      );
    }

    const serverPrice = toNumber(serverBook.price);
    if (!Number.isFinite(serverPrice)) {
      return NextResponse.json<CheckoutResponseBody>(
        { ok: false, error: "Cart contains invalid pricing." },
        { status: 500 },
      );
    }

    if (Math.abs(serverPrice - item.price) > 0.0001) {
      return NextResponse.json<CheckoutResponseBody>(
        { ok: false, error: "Cart contains invalid pricing." },
        { status: 400 },
      );
    }

    const existing = aggregatedItems.get(item.id);
    if (existing) {
      existing.quantity += item.quantity;
      continue;
    }

    aggregatedItems.set(item.id, {
      id: item.id,
      title: serverBook.title,
      unitPrice: serverPrice,
      quantity: item.quantity,
    });
  }

  const orderId = createOrderId();
  const purchasedBookIds = Array.from(aggregatedItems.keys());

  const totalAmount = Number(
    Array.from(aggregatedItems.values())
      .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
      .toFixed(2),
  );

  try {
    await withTransaction(async (client) => {
      await client.query(
        `
          INSERT INTO orders (
            id,
            user_id,
            customer_name,
            customer_email,
            status,
            currency,
            total_amount
          )
          VALUES ($1, $2, $3, $4, 'paid', 'MMK', $5)
        `,
        [orderId, session.sub, customerName, customerEmail, totalAmount],
      );

      for (const item of aggregatedItems.values()) {
        const lineTotal = Number((item.unitPrice * item.quantity).toFixed(2));
        await client.query(
          `
            INSERT INTO order_items (
              order_id,
              book_id,
              title_snapshot,
              unit_price,
              quantity,
              line_total
            )
            VALUES ($1, $2, $3, $4, $5, $6)
          `,
          [orderId, item.id, item.title, item.unitPrice, item.quantity, lineTotal],
        );
      }
    });
  } catch {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Unable to create order. Please try again." },
      { status: 500 },
    );
  }

  const previousPurchasedIds = parsePdfAccessToken(
    getCookieValue(req, PDF_ACCESS_COOKIE),
    session.sub,
  );
  const mergedPurchasedIds = Array.from(
    new Set([...previousPurchasedIds, ...purchasedBookIds]),
  );
  const accessToken = createPdfAccessToken(session.sub, mergedPurchasedIds);
  if (!accessToken) {
    return NextResponse.json<CheckoutResponseBody>(
      { ok: false, error: "Unable to issue access token." },
      { status: 500 },
    );
  }

  const response = NextResponse.json<CheckoutResponseBody>({
    ok: true,
    orderId,
    purchasedBookIds,
  });

  response.cookies.set({
    name: PDF_ACCESS_COOKIE,
    value: accessToken,
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 180,
  });

  return response;
}
