import "server-only";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";

export async function requireAdminSession() {
  const session = await getAuthSession("admin");
  if (session?.role !== "admin") {
    redirect("/admin/login");
  }
  return session;
}

export async function requireUserSession() {
  const session = await getAuthSession("user");
  if (session?.role !== "user") {
    redirect("/login");
  }
  return session;
}
