"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fetchCsrfToken } from "@/lib/clientSecurity";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const csrfToken = await fetchCsrfToken();
      const response = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        credentials: "include",
        body: JSON.stringify({ email, password, totpCode }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string; mfaRequired?: boolean };
      if (!response.ok || !payload.ok) {
        setMfaRequired(Boolean(payload.mfaRequired));
        throw new Error(payload.error ?? "Login failed.");
      }
      router.push("/admin/dashboard");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Login failed.");
    }
  };

  return (
    <div className="auth-shell auth-shell-admin">
      <div className="auth-card">
        <div className="auth-head">
          <h1>Admin access</h1>
          <p>Use your admin credentials to continue.</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            <span>Email</span>
            <input
              type="email"
              placeholder="admin@bookstore.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            <span>Password</span>
            <input
              type="password"
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {mfaRequired ? (
            <label>
              <span>Authenticator code</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="123456"
                value={totpCode}
                onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </label>
          ) : null}
          <button type="submit" disabled={status === "loading"}>
            {status === "loading" ? "Signing in..." : mfaRequired ? "Verify and sign in" : "Sign in"}
          </button>
        </form>
        {message ? <p className="auth-message is-error">{message}</p> : null}
      </div>
    </div>
  );
}
