import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { query } from "@/lib/db";
import { normalizeSafeLinkTarget } from "@/lib/security";
import { validateVerificationToken } from "@/lib/validation";

export const runtime = "nodejs";
const VERIFICATION_TOKEN_MAX_HOURS = Number(process.env.VERIFICATION_TOKEN_MAX_HOURS ?? "24");

function getRedirectTarget(kind: "success" | "failure") {
  const fallback = kind === "success" ? "/login?verified=1" : "/login?verified=0";
  const key =
    kind === "success" ? "VERIFICATION_SUCCESS_REDIRECT" : "VERIFICATION_FAILURE_REDIRECT";
  const raw = (process.env[key] ?? fallback).trim();
  const normalized = normalizeSafeLinkTarget(raw);
  if (!normalized) {
    return fallback;
  }
  if (normalized.startsWith("http://") || normalized.startsWith("https://")) {
    return normalized;
  }
  if (normalized.startsWith("/")) {
    return normalized;
  }
  return `/${normalized}`;
}

function buildRedirectUrl(req: Request, target: string) {
  if (target.startsWith("http://") || target.startsWith("https://")) {
    return new URL(target);
  }

  const baseUrl = (process.env.APP_BASE_URL ?? "").trim();
  if (baseUrl) {
    return new URL(target, baseUrl);
  }

  return new URL(target, req.url);
}

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  const successRedirect = getRedirectTarget("success");
  const failureRedirect = getRedirectTarget("failure");

  if (!token || !validateVerificationToken(token).ok) {
    return NextResponse.redirect(buildRedirectUrl(req, failureRedirect));
  }

  const tokenHash = hashToken(token);
  const result = await query<{ id: string; verification_sent_at: string | null }>(
    `SELECT id, verification_sent_at FROM users WHERE verification_token_hash = $1`,
    [tokenHash],
  );

  if (!result.rowCount) {
    return NextResponse.redirect(buildRedirectUrl(req, failureRedirect));
  }

  const record = result.rows[0];
  const maxAgeMs =
    Number.isFinite(VERIFICATION_TOKEN_MAX_HOURS) && VERIFICATION_TOKEN_MAX_HOURS > 0
      ? Math.floor(VERIFICATION_TOKEN_MAX_HOURS * 60 * 60 * 1000)
      : 24 * 60 * 60 * 1000;
  const sentAt = record.verification_sent_at ? new Date(record.verification_sent_at) : null;
  const expired =
    !sentAt || Number.isNaN(sentAt.getTime()) || Date.now() - sentAt.getTime() > maxAgeMs;
  if (expired) {
    await query(
      `
      UPDATE users
      SET verification_token_hash = NULL, verification_sent_at = NULL
      WHERE id = $1
    `,
      [record.id],
    );
    return NextResponse.redirect(buildRedirectUrl(req, failureRedirect));
  }

  await query(
    `
    UPDATE users
    SET verified = true, verification_token_hash = NULL, verification_sent_at = NULL
    WHERE id = $1
  `,
    [record.id],
  );

  return NextResponse.redirect(buildRedirectUrl(req, successRedirect));
}
