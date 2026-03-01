import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const adminSession = await getAuthSession("admin");
  redirect(adminSession?.role === "admin" ? "/admin/dashboard" : "/admin/login");
}
