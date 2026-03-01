"use client";

import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import useAuthRedirect from "@/hooks/useAuthRedirect";

type NonAdminRouteGuardProps = {
  children: ReactNode;
};

export default function NonAdminRouteGuard({ children }: NonAdminRouteGuardProps) {
  const { loading, denied } = useAuthRedirect({
    denyRoles: ["admin"],
    redirectTo: "/admin/dashboard",
  });
  const router = useRouter();

  if (denied) {
    return (
      <div className="route-guard route-guard-restricted">
        <p className="route-guard-message">
          Admin access is not allowed on this page.
        </p>
        <button
          type="button"
          className="route-guard-action"
          onClick={() => router.push("/admin/dashboard")}
        >
          Go back to dashboard
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="route-guard route-guard-loading">
        <p className="route-guard-message">Verifying access…</p>
      </div>
    );
  }

  return <>{children}</>;
}
