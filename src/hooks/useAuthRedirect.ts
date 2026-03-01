"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthPayload } from "@/types/auth";

type UseAuthRedirectOptions = {
  denyRoles?: AuthPayload["role"][];
  redirectTo?: string;
};

type UseAuthRedirectResult = {
  loading: boolean;
  session: AuthPayload | null;
  denied: boolean;
  redirecting: boolean;
};

export default function useAuthRedirect(
  options: UseAuthRedirectOptions = {},
): UseAuthRedirectResult {
  const { denyRoles = ["admin"], redirectTo = "/admin/dashboard" } = options;
  const router = useRouter();

  const [session, setSession] = useState<AuthPayload | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;

    const fetchSession = async () => {
      try {
        const response = await fetch("/api/auth/session", {
          signal: controller.signal,
          credentials: "include",
        });
        if (!isActive) {
          return;
        }
        if (!response.ok) {
          setSession(null);
          return;
        }
        const payload = (await response.json()) as { session?: AuthPayload | null };
        setSession(payload.session ?? null);
      } catch {
        if (isActive) {
          setSession(null);
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    fetchSession();

    return () => {
      isActive = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (
      loading ||
      redirecting ||
      !session ||
      denyRoles.length === 0 ||
      !denyRoles.includes(session.role)
    ) {
      return;
    }

    setRedirecting(true);
    router.replace(redirectTo);
  }, [denyRoles, redirecting, redirectTo, router, session, loading]);

  const denied = !loading && Boolean(session && denyRoles.includes(session.role));

  return {
    loading,
    session: session ?? null,
    denied,
    redirecting,
  };
}
