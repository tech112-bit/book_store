"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { normalizeEmail, sanitizeTextInput, validateEmail } from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");
  const [csrfToken, setCsrfToken] = useState("");

  useEffect(() => {
    let cancelled = false;
    const loadCsrf = async () => {
      try {
        const response = await fetch("/api/auth/csrf", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const payload = await response.json();
        if (!response.ok || !payload.ok || typeof payload.csrfToken !== "string") {
          throw new Error(payload.error ?? "Unable to initialize security token.");
        }
        if (!cancelled) {
          setCsrfToken(payload.csrfToken);
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(error instanceof Error ? error.message : "Unable to initialize security token.");
          setStatus("error");
        }
      }
    };

    void loadCsrf();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setMessage("");
    if (!csrfToken) {
      setStatus("error");
      setMessage("Security token is missing. Refresh and try again.");
      return;
    }

    const safeEmail = normalizeEmail(sanitizeTextInput(email, 255));
    const safePassword = sanitizeTextInput(password, 72);
    if (!validateEmail(safeEmail).ok || safePassword.length < 8) {
      setStatus("error");
      setMessage("Please enter a valid email and password.");
      return;
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        credentials: "include",
        body: JSON.stringify({ email: safeEmail, password: safePassword }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? "Registration failed.");
      }

      setStatus("success");
      setMessage("Check your email for the verification link.");
      setTimeout(() => router.push("/login"), 1200);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Registration failed.");
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-head">
          <h1>Create your account</h1>
          <p>Use a valid email to verify your account.</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            <span>Email</span>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            <span>Password</span>
            <input
              type="password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
            />
          </label>
          <button type="submit" disabled={status === "loading"}>
            {status === "loading" ? "Creating..." : "Create account"}
          </button>
        </form>
        {message ? (
          <p className={`auth-message ${status === "error" ? "is-error" : "is-success"}`}>
            {message}
          </p>
        ) : null}
        <p className="auth-foot">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
