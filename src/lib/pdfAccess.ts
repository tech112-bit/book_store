import crypto from "node:crypto";
import { sanitizeTextInput, validateBookId } from "@/lib/validation";

export const PDF_ACCESS_COOKIE = "bookstore_pdf_access";
const AUTH_SECRET = process.env.AUTH_SECRET;

type PdfAccessPayload = {
  sub: string;
  ids: string[];
  iat: number;
};

function getSecret() {
  if (!AUTH_SECRET) {
    throw new Error("AUTH_SECRET is not set.");
  }
  return AUTH_SECRET;
}

function signPayload(payloadBase64: string) {
  return crypto.createHmac("sha256", getSecret()).update(payloadBase64).digest("base64url");
}

function normalizeBookIds(bookIds: string[]) {
  return Array.from(
    new Set(
      bookIds
        .map((id) => sanitizeTextInput(id, 64))
        .filter((id) => validateBookId(id).ok),
    ),
  ).slice(0, 500);
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

export function createPdfAccessToken(userId: string, bookIds: string[]) {
  const cleanUserId = sanitizeTextInput(userId, 120);
  if (!cleanUserId) {
    return null;
  }

  const payload: PdfAccessPayload = {
    sub: cleanUserId,
    ids: normalizeBookIds(bookIds),
    iat: Date.now(),
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(payloadBase64);
  return `${payloadBase64}.${signature}`;
}

export function parsePdfAccessToken(token: string | null, expectedUserId: string) {
  if (!token) {
    return [];
  }

  const cleanExpectedUserId = sanitizeTextInput(expectedUserId, 120);
  if (!cleanExpectedUserId) {
    return [];
  }

  const [payloadBase64, signature] = token.split(".");
  if (!payloadBase64 || !signature) {
    return [];
  }

  const expectedSignature = signPayload(payloadBase64);
  if (!safeEqual(signature, expectedSignature)) {
    return [];
  }

  try {
    const decoded = Buffer.from(payloadBase64, "base64url").toString("utf8");
    const payload = JSON.parse(decoded) as Partial<PdfAccessPayload>;
    if (!payload || typeof payload !== "object") {
      return [];
    }
    if (payload.sub !== cleanExpectedUserId || !Array.isArray(payload.ids)) {
      return [];
    }

    return normalizeBookIds(payload.ids);
  } catch {
    return [];
  }
}
