import type { ReactNode } from "react";
import { requireAdminSession } from "@/lib/authGuards";

export const dynamic = "force-dynamic";

export default async function AdminBooksLayout({ children }: { children: ReactNode }) {
  await requireAdminSession();
  return <>{children}</>;
}
