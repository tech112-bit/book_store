import Link from "next/link";
import { query } from "@/lib/db";
import AdminLogoutButton from "@/components/admin/AdminLogoutButton";
import AdminMfaSettings from "@/components/admin/AdminMfaSettings";
import { requireAdminSession } from "@/lib/authGuards";

export const dynamic = "force-dynamic";

type AdminProfileRow = {
  email: string;
  role: string;
  created_at: string;
  admin_totp_enabled: boolean;
};

type AdminLoginRow = {
  created_at: string;
};

export default async function AdminProfilePage() {
  const session = await requireAdminSession();
  const adminId = session?.sub ?? null;

  let profile: AdminProfileRow | null = null;
  let lastLogin: string | null = null;

  if (adminId) {
    const profileResult = await query<AdminProfileRow>(
      "SELECT email, role, created_at, admin_totp_enabled FROM users WHERE id = $1",
      [adminId],
    );
    profile = profileResult.rows[0] ?? null;

    const loginResult = await query<AdminLoginRow>(
      `
        SELECT created_at
        FROM admin_audit_logs
        WHERE admin_id = $1 AND action = 'admin_login_success'
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [adminId],
    );
    lastLogin = loginResult.rows[0]?.created_at ?? null;
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-container admin-header-inner">
          <div className="admin-brand">
            <span className="admin-badge">Admin</span>
            <div>
              <p className="admin-title">Admin profile</p>
              <p className="admin-subtitle">Security and account overview.</p>
            </div>
          </div>
          <div className="admin-actions">
            <Link className="admin-button admin-button-secondary" href="/admin/dashboard">
              Back to dashboard
            </Link>
            <AdminLogoutButton redirectTo="/admin/login" />
          </div>
        </div>
      </header>

      <main className="admin-main">
        <section className="admin-section">
          <div className="admin-container admin-split">
            <article className="admin-panel">
              <header>
                <h3>Account details</h3>
                <p>High-level information about your admin account.</p>
              </header>
              <div className="admin-profile-info">
                <div className="admin-profile-row">
                  <span>Email</span>
                  <strong>{profile?.email ?? "admin@bookstore.com"}</strong>
                </div>
                <div className="admin-profile-row">
                  <span>Role</span>
                  <strong>{profile?.role ?? "admin"}</strong>
                </div>
                <div className="admin-profile-row">
                  <span>Created</span>
                  <strong>
                    {profile?.created_at
                      ? new Date(profile.created_at).toLocaleDateString("en-US")
                      : "—"}
                  </strong>
                </div>
                <div className="admin-profile-row">
                  <span>Last login</span>
                  <strong>
                    {lastLogin
                      ? new Date(lastLogin).toLocaleString("en-US")
                      : "First login"}
                  </strong>
                </div>
              </div>
            </article>

            <article className="admin-panel">
              <header>
                <h3>Security</h3>
                <p>Account protection status.</p>
              </header>
              <ul className="admin-task-list">
                <li>Admin-only access enforced by middleware.</li>
                <li>JWT stored in secure httpOnly cookies.</li>
                <li>Rate limits applied to admin actions.</li>
                <li>Audit logs tracked for exports and uploads.</li>
              </ul>
            </article>

            <AdminMfaSettings
              enabled={Boolean(profile?.admin_totp_enabled)}
              email={profile?.email ?? "admin@bookstore.com"}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
