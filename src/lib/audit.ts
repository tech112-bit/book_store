import { query } from "@/lib/db";
import { sanitizeTextInput } from "@/lib/validation";

type AuditMeta = Record<string, unknown>;

export async function logAdminAction(
  adminId: string | null,
  action: string,
  ip: string,
  userAgent: string | null,
  metadata: AuditMeta = {},
) {
  const safeAction = sanitizeTextInput(action, 80);
  const safeIp = sanitizeTextInput(ip, 64);
  const safeUserAgent = sanitizeTextInput(userAgent ?? "", 512);

  await query(
    `
      INSERT INTO admin_audit_logs (admin_id, action, ip, user_agent, metadata)
      VALUES ($1, $2, $3, $4, $5)
    `,
    [adminId, safeAction, safeIp, safeUserAgent || null, JSON.stringify(metadata)],
  );
}
