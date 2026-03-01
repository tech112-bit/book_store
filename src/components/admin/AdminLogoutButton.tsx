"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fetchCsrfToken } from "@/lib/clientSecurity";

type LogoutButtonProps = {
  redirectTo: string;
  className?: string;
  label?: string;
};

function normalizeSafeLinkTarget(value: string) {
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

export default function AdminLogoutButton({
  redirectTo,
  className = "admin-button admin-button-secondary",
  label = "Sign out",
}: LogoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    const safeRedirectTarget = normalizeSafeLinkTarget(redirectTo);
    const redirectPath =
      safeRedirectTarget && safeRedirectTarget.startsWith("/")
        ? safeRedirectTarget
        : "/";
    setError("");
    setLoading(true);
    try {
      const csrfToken = await fetchCsrfToken();
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
        credentials: "include",
      });

      let payload: { ok?: boolean; error?: string } | null = null;
      try {
        payload = (await response.json()) as { ok?: boolean; error?: string };
      } catch {
        payload = null;
      }

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error ?? "Sign out failed.");
      }

      router.refresh();
      window.location.replace(redirectPath);
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Sign out failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={handleLogout} disabled={loading}>
        {loading ? "Signing out..." : label}
      </button>
      {error ? <p className="auth-message is-error">{error}</p> : null}
    </>
  );
}
