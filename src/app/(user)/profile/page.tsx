import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import LogoutButton from "@/components/admin/AdminLogoutButton";
import ChangePasswordPanel from "@/components/profile/ChangePasswordPanel";
import { requireUserSession } from "@/lib/authGuards";
import { query } from "@/lib/db";

type UserProfileRow = {
  email: string;
  created_at: string;
};

function getAvatarText(email: string) {
  const localPart = email.split("@")[0] ?? "";
  const letters = localPart.replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase();
  return letters || "U";
}

export default async function ProfilePage() {
  const session = await requireUserSession();

  const result = await query<UserProfileRow>(
    "SELECT email, created_at FROM users WHERE id = $1 AND role = 'user' LIMIT 1",
    [session.sub],
  );
  const profile = result.rows[0] ?? null;
  const email = profile?.email ?? session.email ?? "";
  const avatarText = getAvatarText(email);
  const memberSince = profile?.created_at
    ? String(new Date(profile.created_at).getFullYear())
    : String(new Date().getFullYear());

  return (
    <div className="home-shell">
        <Navbar />
        <main className="home-main profile-page">
          <section className="home-section profile-hero">
            <div className="home-container">
              <div className="profile-hero-card">
                <div className="profile-identity">
                  <div className="profile-avatar" aria-hidden="true">
                    {avatarText}
                  </div>
                  <div className="profile-meta">
                    <p className="profile-eyebrow">Profile</p>
                    <h1 className="profile-title">Account settings</h1>
                    <p className="profile-subtitle">
                      Keep your details accurate and personalize how you shop.
                    </p>
                  </div>
                </div>
                <div className="profile-actions">
                  <button className="profile-button profile-button-primary" type="button">
                    Save changes
                  </button>
                  <button className="profile-button profile-button-ghost" type="button">
                    View public profile
                  </button>
                  <LogoutButton
                    redirectTo="/login"
                    className="profile-button profile-button-ghost"
                    label="Sign out"
                  />
                </div>
              </div>
            </div>
          </section>
          <section className="home-section profile-body">
            <div className="home-container profile-grid">
              <aside className="profile-nav">
                <div className="profile-nav-card">
                  <p className="profile-nav-title">Settings</p>
                  <nav className="profile-nav-list" aria-label="Profile sections">
                    <a className="profile-nav-link is-active" href="#personal">
                      Personal info
                    </a>
                    <a className="profile-nav-link" href="#security">
                      Security
                    </a>
                    <a className="profile-nav-link" href="#preferences">
                      Preferences
                    </a>
                    <a className="profile-nav-link" href="#notifications">
                      Notifications
                    </a>
                    <a className="profile-nav-link" href="#billing">
                      Billing
                    </a>
                  </nav>
                  <div className="profile-nav-note">
                    <span>Member since</span>
                    <strong>{memberSince}</strong>
                  </div>
                </div>
              </aside>
              <div className="profile-panels">
                <section id="personal" className="profile-panel">
                  <header className="profile-panel-head">
                    <div>
                      <h2>Personal info</h2>
                      <p>Keep your account details up to date.</p>
                    </div>
                    <span className="profile-status">Verified</span>
                  </header>
                  <form className="profile-form">
                    <label className="profile-field">
                      <span>Full name</span>
                      <input type="text" defaultValue="" />
                    </label>
                    <label className="profile-field">
                      <span>Email</span>
                      <input type="email" defaultValue={email} />
                    </label>
                    <label className="profile-field">
                      <span>Phone</span>
                      <input type="tel" defaultValue="" />
                    </label>
                    <label className="profile-field">
                      <span>Location</span>
                      <input type="text" defaultValue="" />
                    </label>
                    <label className="profile-field profile-field-wide">
                      <span>Bio</span>
                      <textarea rows={3} defaultValue="" />
                    </label>
                  </form>
                </section>

                <section id="security" className="profile-panel">
                  <header className="profile-panel-head">
                    <div>
                      <h2>Security</h2>
                      <p>Control how you sign in and keep your account safe.</p>
                    </div>
                    <span className="profile-status profile-status-soft">Protected</span>
                  </header>
                  <div className="profile-split">
                    <div>
                      <p className="profile-label">Password</p>
                      <p className="profile-muted">
                        Use a strong, unique password.
                      </p>
                    </div>
                    <ChangePasswordPanel />
                  </div>
                  <div className="profile-divider" />
                  <div className="profile-toggle">
                    <div>
                      <p className="profile-label">Two-factor authentication</p>
                      <p className="profile-muted">
                        Require a verification code when logging in.
                      </p>
                    </div>
                    <label className="profile-switch">
                      <input type="checkbox" defaultChecked />
                      <span aria-hidden="true" />
                    </label>
                  </div>
                </section>

                <section id="preferences" className="profile-panel">
                  <header className="profile-panel-head">
                    <div>
                      <h2>Preferences</h2>
                      <p>Choose how we personalize your experience.</p>
                    </div>
                  </header>
                  <form className="profile-form profile-form-compact">
                    <label className="profile-field">
                      <span>Favorite genre</span>
                      <select defaultValue="Fiction">
                        <option>Fiction</option>
                        <option>Productivity</option>
                        <option>Design</option>
                        <option>Romance</option>
                        <option>Technology</option>
                      </select>
                    </label>
                    <label className="profile-field">
                      <span>Reading pace</span>
                      <select defaultValue="Weekly">
                        <option>Daily</option>
                        <option>Weekly</option>
                        <option>Monthly</option>
                      </select>
                    </label>
                    <label className="profile-field profile-field-wide">
                      <span>Reading goals</span>
                      <input type="text" defaultValue="12 books this year" />
                    </label>
                  </form>
                </section>

                <section id="notifications" className="profile-panel">
                  <header className="profile-panel-head">
                    <div>
                      <h2>Notifications</h2>
                      <p>Decide what updates you want to receive.</p>
                    </div>
                  </header>
                  <div className="profile-toggle">
                    <div>
                      <p className="profile-label">Order updates</p>
                      <p className="profile-muted">Shipping, delivery, and returns.</p>
                    </div>
                    <label className="profile-switch">
                      <input type="checkbox" defaultChecked />
                      <span aria-hidden="true" />
                    </label>
                  </div>
                  <div className="profile-toggle">
                    <div>
                      <p className="profile-label">New arrivals</p>
                      <p className="profile-muted">Weekly highlights in your inbox.</p>
                    </div>
                    <label className="profile-switch">
                      <input type="checkbox" />
                      <span aria-hidden="true" />
                    </label>
                  </div>
                  <div className="profile-toggle">
                    <div>
                      <p className="profile-label">Recommendations</p>
                      <p className="profile-muted">Personal picks based on your reading.</p>
                    </div>
                    <label className="profile-switch">
                      <input type="checkbox" defaultChecked />
                      <span aria-hidden="true" />
                    </label>
                  </div>
                </section>

                <section id="billing" className="profile-panel">
                  <header className="profile-panel-head">
                    <div>
                      <h2>Billing</h2>
                      <p>Manage payment methods and invoices.</p>
                    </div>
                  </header>
                  <div className="profile-card-row">
                    <div>
                      <p className="profile-label">Default card</p>
                      <p className="profile-muted">Visa ending in 4242</p>
                    </div>
                    <button className="profile-button profile-button-ghost" type="button">
                      Update card
                    </button>
                  </div>
                  <div className="profile-divider" />
                  <div className="profile-card-row">
                    <div>
                      <p className="profile-label">Billing address</p>
                      <p className="profile-muted">2214 Pine St, Seattle, WA</p>
                    </div>
                    <button className="profile-button profile-button-ghost" type="button">
                      Edit address
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
  );
}
