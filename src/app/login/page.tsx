"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { normalizeEmail, sanitizeTextInput, validateEmail } from "@/lib/validation";

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  const [csrfToken, setCsrfToken] = useState("");

  const verifiedMessage = useMemo(() => {
    if (!searchParams) {
      return "";
    }
    return searchParams.get("verified") === "1"
      ? "Email verified. You can sign in now."
      : "";
  }, [searchParams]);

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
      const response = await fetch("/api/auth/login", {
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
        throw new Error(payload.error ?? "Login failed.");
      }
      router.push("/profile");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Login failed.");
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-head">
          <h1>Welcome back</h1>
          <p>Sign in to access your account.</p>
        </div>
        {verifiedMessage ? <p className="auth-message is-success">{verifiedMessage}</p> : null}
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
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button type="submit" disabled={status === "loading"}>
            {status === "loading" ? "Signing in..." : "Sign in"}
          </button>
        </form>
        {message ? <p className="auth-message is-error">{message}</p> : null}
        <p className="auth-foot">
          New here? <Link href="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

function LoginFallback() {
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-head">
          <h1>Welcome back</h1>
          <p>Sign in to access your account.</p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginPageInner />
    </Suspense>
  );
}
