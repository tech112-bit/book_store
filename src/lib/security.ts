import crypto from "node:crypto";

const TRUST_PROXY_HEADERS =
  (process.env.TRUST_PROXY_HEADERS ?? "").trim().toLowerCase() === "true";

function isLoopbackHost(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function isEquivalentLocalDevOrigin(origin: string, baseUrl: string) {
  try {
    const originUrl = new URL(origin);
    const base = new URL(baseUrl);
    const sameProtocol = originUrl.protocol === base.protocol;
    const samePort = originUrl.port === base.port;
    if (!sameProtocol || !samePort) {
      return false;
    }
    return isLoopbackHost(originUrl.hostname) && isLoopbackHost(base.hostname);
  } catch {
    return false;
  }
}

function normalizeOrigin(value: string) {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function getAllowedOrigins(req: Request) {
  const allowed = new Set<string>();
  const baseUrl = (process.env.APP_BASE_URL ?? "").trim();
  const baseOrigin = baseUrl ? normalizeOrigin(baseUrl) : null;
  if (baseOrigin) {
    allowed.add(baseOrigin);
  }

  const host = req.headers.get("host");
  if (host) {
    allowed.add(`http://${host}`);
    allowed.add(`https://${host}`);
  }

  return { allowed, baseUrl };
}

function matchAllowedOrigin(origin: string, req: Request) {
  const { allowed, baseUrl } = getAllowedOrigins(req);
  if (allowed.has(origin)) {
    return true;
  }
  if (baseUrl && process.env.NODE_ENV !== "production") {
    return isEquivalentLocalDevOrigin(origin, baseUrl);
  }
  return false;
}

function normalizeProxyForwardedIp(value: string) {
  const first = value.split(",")[0]?.trim() ?? "";
  if (!first) {
    return null;
  }
  // Common form: "ip:port" for IPv4 in some proxies.
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(first)) {
    return first.split(":")[0] ?? null;
  }
  return first;
}

export function getClientIp(req: Request) {
  if (TRUST_PROXY_HEADERS) {
    const forwardedFor = req.headers.get("x-forwarded-for");
    if (forwardedFor) {
      const ip = normalizeProxyForwardedIp(forwardedFor);
      if (ip) return ip;
    }

    const realIp = req.headers.get("x-real-ip")?.trim();
    if (realIp) {
      return realIp;
    }

    const vercelForwarded = req.headers.get("x-vercel-forwarded-for");
    if (vercelForwarded) {
      const ip = normalizeProxyForwardedIp(vercelForwarded);
      if (ip) return ip;
    }

    const cfIp = req.headers.get("cf-connecting-ip")?.trim();
    if (cfIp) {
      return cfIp;
    }
  }

  return "unknown";
}

export function isSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (origin) {
    const normalized = normalizeOrigin(origin);
    return normalized ? matchAllowedOrigin(normalized, req) : false;
  }

  const referer = req.headers.get("referer");
  if (referer) {
    const refererOrigin = normalizeOrigin(referer);
    return refererOrigin ? matchAllowedOrigin(refererOrigin, req) : false;
  }

  return false;
}

export function isJsonContentType(req: Request) {
  const contentType = req.headers.get("content-type") ?? "";
  return contentType.toLowerCase().includes("application/json");
}

export function normalizeSafeLinkTarget(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) {
    return null;
  }

  if (trimmed.startsWith("/")) {
    return trimmed.startsWith("//") ? null : trimmed;
  }

  if (!trimmed.includes(":")) {
    if (/["'<>\\\r\n]/.test(trimmed) || trimmed.startsWith("./") || trimmed.startsWith("../")) {
      return null;
    }
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}
