import crypto from "node:crypto";
import type { NextResponse } from "next/server";

export const CSRF_COOKIE_NAME = "bookstore_csrf_token";
const CSRF_HEADER_NAME = "x-csrf-token";
const CSRF_TOKEN_REGEX = /^[a-f0-9]{64}$/i;
const CSRF_MAX_AGE_SECONDS = 2 * 60 * 60;

type CsrfCheckResult =
  | { ok: true }
  | { ok: false; error: string };

export function createCsrfToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function setCsrfCookie(response: NextResponse, token: string) {
  response.cookies.set(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: CSRF_MAX_AGE_SECONDS,
    path: "/",
  });
}

function readCookieValue(req: Request, name: string) {
  const cookieHeader = req.headers.get("cookie") ?? "";
  if (!cookieHeader) {
    return null;
  }

  const entries = cookieHeader.split(";");
  for (const entry of entries) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    if (key !== name) continue;
    const value = trimmed.slice(eqIndex + 1).trim();
    return decodeURIComponent(value);
  }

  return null;
}

function timingSafeEqualText(a: string, b: string) {
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export function validateCsrf(req: Request): CsrfCheckResult {
  const headerToken = (req.headers.get(CSRF_HEADER_NAME) ?? "").trim();
  const cookieToken = readCookieValue(req, CSRF_COOKIE_NAME)?.trim() ?? "";

  if (!headerToken || !cookieToken) {
    return { ok: false, error: "Invalid CSRF token." };
  }

  if (!CSRF_TOKEN_REGEX.test(headerToken) || !CSRF_TOKEN_REGEX.test(cookieToken)) {
    return { ok: false, error: "Invalid CSRF token." };
  }

  if (!timingSafeEqualText(headerToken, cookieToken)) {
    return { ok: false, error: "Invalid CSRF token." };
  }

  return { ok: true };
}
