import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { requireUserSession } from "@/lib/authGuards";

export default async function UserLayout({ children }: { children: ReactNode }) {
  const adminSession = await getAuthSession("admin");

  if (adminSession?.role === "admin") {
    redirect("/admin/dashboard");
  }

  await requireUserSession();

  return <>{children}</>;
}
