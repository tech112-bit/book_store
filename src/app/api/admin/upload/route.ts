import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { validateCsrf } from "@/lib/csrf";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isSameOrigin, normalizeSafeLinkTarget } from "@/lib/security";

const VPS_UPLOAD_URL = process.env.VPS_UPLOAD_URL;
const VPS_UPLOAD_USER = process.env.VPS_UPLOAD_USER;
const VPS_UPLOAD_PASS = process.env.VPS_UPLOAD_PASS;
const VPS_UPLOAD_TIMEOUT_MS = Number(process.env.VPS_UPLOAD_TIMEOUT_MS ?? "15000");

export const runtime = "nodejs";

function getBasicAuthHeader() {
  if (!VPS_UPLOAD_USER || !VPS_UPLOAD_PASS) {
    return null;
  }
  const token = Buffer.from(`${VPS_UPLOAD_USER}:${VPS_UPLOAD_PASS}`).toString("base64");
  return `Basic ${token}`;
}

function getUpstreamErrorCode(error: unknown) {
  if (!(error instanceof Error)) {
    return null;
  }
  const cause = (error as { cause?: unknown }).cause;
  if (typeof cause !== "object" || cause === null) {
    return null;
  }
  const code = (cause as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
  }
  const csrf = validateCsrf(req);
  if (!csrf.ok) {
    return NextResponse.json({ ok: false, error: csrf.error }, { status: 403 });
  }

  const session = await getAuthSession("admin");
  if (!session || session.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`admin-upload:${ip}`, { windowMs: 5 * 60 * 1000, max: 15 });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many uploads. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  if (!VPS_UPLOAD_URL) {
    return NextResponse.json(
      { ok: false, error: "Missing VPS upload URL." },
      { status: 500 },
    );
  }

  const requestContentType = req.headers.get("content-type") ?? "";
  if (!requestContentType.toLowerCase().includes("multipart/form-data")) {
    return NextResponse.json(
      { ok: false, error: "Content-Type must be multipart/form-data." },
      { status: 415 },
    );
  }

  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "PDF file is required." },
      { status: 400 },
    );
  }

  const maxFileSize = 20 * 1024 * 1024;
  if (file.size > maxFileSize) {
    return NextResponse.json(
      { ok: false, error: "PDF must be 20MB or less." },
      { status: 413 },
    );
  }

  if (file.type !== "application/pdf") {
    return NextResponse.json(
      { ok: false, error: "Only PDF files are allowed." },
      { status: 400 },
    );
  }

  const upstreamForm = new FormData();
  upstreamForm.append("file", file, file.name);

  const headers: HeadersInit = {};
  const authHeader = getBasicAuthHeader();
  if (authHeader) {
    headers.Authorization = authHeader;
  }

  const timeoutMs =
    Number.isFinite(VPS_UPLOAD_TIMEOUT_MS) && VPS_UPLOAD_TIMEOUT_MS > 0
      ? Math.floor(VPS_UPLOAD_TIMEOUT_MS)
      : 15000;

  let response: Response;
  try {
    response = await fetch(VPS_UPLOAD_URL, {
      method: "POST",
      headers,
      body: upstreamForm,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const code = getUpstreamErrorCode(error);
    const timedOut =
      code === "UND_ERR_CONNECT_TIMEOUT" ||
      (error instanceof Error && error.name === "AbortError");
    await logAdminAction(session.sub, "admin_upload_failed", ip, req.headers.get("user-agent"), {
      code,
      error: error instanceof Error ? error.message : "Upstream request failed.",
    });
    return NextResponse.json(
      {
        ok: false,
        error: timedOut
          ? "Upload server timed out. Please try again."
          : "Upload server is unreachable. Please try again.",
      },
      { status: timedOut ? 504 : 502 },
    );
  }

  const responseContentType = response.headers.get("content-type") ?? "";
  let payload: unknown = null;

  try {
    if (responseContentType.includes("application/json")) {
      payload = await response.json();
    } else {
      payload = await response.text();
    }
  } catch {
    payload = null;
  }

  if (!response.ok) {
    await logAdminAction(session.sub, "admin_upload_failed", ip, req.headers.get("user-agent"), {
      status: response.status,
      details:
        typeof payload === "string"
          ? payload.slice(0, 400)
          : payload && typeof payload === "object"
            ? "json"
            : null,
    });
    return NextResponse.json(
      {
        ok: false,
        error: "Upload failed.",
      },
      { status: response.status },
    );
  }

  const url =
    typeof payload === "string"
      ? payload
      : (payload as { url?: string; fileUrl?: string; path?: string }).url ??
        (payload as { url?: string; fileUrl?: string; path?: string }).fileUrl ??
        (payload as { url?: string; fileUrl?: string; path?: string }).path ??
        "";
  const safeUrl = normalizeSafeLinkTarget(url);
  if (!safeUrl) {
    await logAdminAction(session.sub, "admin_upload_failed", ip, req.headers.get("user-agent"), {
      error: "Unsafe upload URL returned by upstream.",
    });
    return NextResponse.json(
      { ok: false, error: "Upload service returned an unsafe file URL." },
      { status: 502 },
    );
  }
  const lowerSafeUrl = safeUrl.toLowerCase();
  if (!lowerSafeUrl.endsWith(".pdf") && !lowerSafeUrl.includes(".pdf?")) {
    await logAdminAction(session.sub, "admin_upload_failed", ip, req.headers.get("user-agent"), {
      error: "Non-PDF URL returned by upstream.",
    });
    return NextResponse.json(
      { ok: false, error: "Upload service returned an invalid file type URL." },
      { status: 502 },
    );
  }

  await logAdminAction(session.sub, "admin_upload_success", ip, req.headers.get("user-agent"), {
    url: safeUrl,
  });
  return NextResponse.json({ ok: true, url: safeUrl });
}
