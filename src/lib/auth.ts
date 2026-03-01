import type { NextResponse } from "next/server";
import type { AuthPayload, AuthRole } from "@/types/auth";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const AUTH_SECRET = process.env.AUTH_SECRET;
const SESSION_DAYS = Number(process.env.SESSION_DAYS ?? "7");
const ADMIN_COOKIE = "bookstore_admin_token";
const USER_COOKIE = "bookstore_user_token";

if (!AUTH_SECRET) {
  throw new Error("AUTH_SECRET is not set.");
}

const authKey = new TextEncoder().encode(AUTH_SECRET);

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function signAuthToken(payload: AuthPayload) {
  const expiration = `${SESSION_DAYS}d`;
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiration)
    .sign(authKey);
}

export async function verifyAuthToken(token: string) {
  try {
    const { payload } = await jwtVerify<AuthPayload>(token, authKey);
    return payload;
  } catch {
    return null;
  }
}

export function setAuthCookie(response: NextResponse, token: string, role: AuthRole) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const cookieName = role === "admin" ? ADMIN_COOKIE : USER_COOKIE;
  response.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge,
    path: "/",
  });
}

export function clearAuthCookie(response: NextResponse, role?: AuthRole) {
  if (role === "admin") {
    response.cookies.set(ADMIN_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      expires: new Date(0),
      maxAge: 0,
      path: "/",
    });
    return;
  }

  if (role === "user") {
    response.cookies.set(USER_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      expires: new Date(0),
      maxAge: 0,
      path: "/",
    });
    return;
  }

  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(0),
    maxAge: 0,
    path: "/",
  });

  response.cookies.set(USER_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(0),
    maxAge: 0,
    path: "/",
  });
}

export async function getAuthSession(role?: AuthRole) {
  const jar = await cookies();
  if (role === "admin") {
    const token = jar.get(ADMIN_COOKIE)?.value;
    if (!token) {
      return null;
    }
    const session = await verifyAuthToken(token);
    return session?.role === "admin" ? session : null;
  }

  if (role === "user") {
    const token = jar.get(USER_COOKIE)?.value;
    if (!token) {
      return null;
    }
    const session = await verifyAuthToken(token);
    return session?.role === "user" ? session : null;
  }

  const adminToken = jar.get(ADMIN_COOKIE)?.value;
  if (adminToken) {
    const adminSession = await verifyAuthToken(adminToken);
    if (adminSession?.role === "admin") {
      return adminSession;
    }
  }

  const userToken = jar.get(USER_COOKIE)?.value;
  if (userToken) {
    const userSession = await verifyAuthToken(userToken);
    if (userSession?.role === "user") {
      return userSession;
    }
  }

  return null;
}

export function createVerificationToken() {
  const token = crypto.randomBytes(32).toString("hex");
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, hash };
}
