"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fetchCsrfToken } from "@/lib/clientSecurity";

type AdminMfaSettingsProps = {
  enabled: boolean;
  email: string;
};

type ApiResponse = {
  ok?: boolean;
  error?: string;
  secret?: string;
  otpAuthUri?: string;
};

export default function AdminMfaSettings({ enabled, email }: AdminMfaSettingsProps) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [otpAuthUri, setOtpAuthUri] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [showDisable, setShowDisable] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");

  const withCsrfHeaders = async () => {
    const token = await fetchCsrfToken();
    return {
      "Content-Type": "application/json",
      "X-CSRF-Token": token,
    };
  };

  const startSetup = async () => {
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/auth/admin/mfa/setup", {
        method: "POST",
        credentials: "include",
        headers: await withCsrfHeaders(),
        body: "{}",
      });
      const payload = (await response.json()) as ApiResponse;
      if (!response.ok || !payload.ok || !payload.secret || !payload.otpAuthUri) {
        throw new Error(payload.error ?? "Unable to start MFA setup.");
      }
      setSetupSecret(payload.secret);
      setOtpAuthUri(payload.otpAuthUri);
      setStatus("idle");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to start MFA setup.");
    }
  };

  const confirmEnable = async () => {
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/auth/admin/mfa/enable", {
        method: "POST",
        credentials: "include",
        headers: await withCsrfHeaders(),
        body: JSON.stringify({ code: setupCode }),
      });
      const payload = (await response.json()) as ApiResponse;
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? "Unable to enable MFA.");
      }
      setStatus("success");
      setMessage("MFA enabled successfully.");
      setSetupSecret("");
      setOtpAuthUri("");
      setSetupCode("");
      router.refresh();
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to enable MFA.");
    }
  };

  const disableMfa = async () => {
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/auth/admin/mfa/disable", {
        method: "POST",
        credentials: "include",
        headers: await withCsrfHeaders(),
        body: JSON.stringify({
          password: disablePassword,
          code: disableCode,
        }),
      });
      const payload = (await response.json()) as ApiResponse;
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? "Unable to disable MFA.");
      }
      setStatus("success");
      setMessage("MFA disabled.");
      setShowDisable(false);
      setDisablePassword("");
      setDisableCode("");
      router.refresh();
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to disable MFA.");
    }
  };

  const isLoading = status === "loading";

  return (
    <div className="admin-panel">
      <header>
        <h3>Multi-factor authentication (MFA)</h3>
        <p>Protect admin sign-in with a 6-digit authenticator code.</p>
      </header>

      <div className="admin-profile-info">
        <div className="admin-profile-row">
          <span>Status</span>
          <strong>{enabled ? "Enabled" : "Disabled"}</strong>
        </div>
        <div className="admin-profile-row">
          <span>Account</span>
          <strong>{email}</strong>
        </div>
      </div>

      {!enabled ? (
        <>
          {!setupSecret ? (
            <button className="admin-button" type="button" onClick={startSetup} disabled={isLoading}>
              {isLoading ? "Preparing..." : "Set up MFA"}
            </button>
          ) : null}

          {setupSecret ? (
            <div className="admin-form-grid admin-form-grid-compact">
              <label className="admin-field admin-field-wide">
                <span>Authenticator secret</span>
                <input type="text" value={setupSecret} readOnly />
              </label>
              <label className="admin-field admin-field-wide">
                <span>otpauth URI</span>
                <input type="text" value={otpAuthUri} readOnly />
              </label>
              <label className="admin-field">
                <span>6-digit code</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="123456"
                  value={setupCode}
                  onChange={(event) =>
                    setSetupCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
              </label>
              <p className="admin-subtitle">
                Use the latest secret shown above. If code fails, ensure your phone time is set to
                automatic.
              </p>
              <div className="admin-actions">
                <button
                  className="admin-button"
                  type="button"
                  onClick={confirmEnable}
                  disabled={isLoading || setupCode.length !== 6}
                >
                  {isLoading ? "Enabling..." : "Enable MFA"}
                </button>
                <button
                  className="admin-button admin-button-secondary"
                  type="button"
                  onClick={startSetup}
                  disabled={isLoading}
                >
                  Generate new secret
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <>
          {!showDisable ? (
            <button
              className="admin-button admin-button-secondary"
              type="button"
              onClick={() => setShowDisable(true)}
            >
              Disable MFA
            </button>
          ) : (
            <div className="admin-form-grid admin-form-grid-compact">
              <label className="admin-field">
                <span>Current password</span>
                <input
                  type="password"
                  value={disablePassword}
                  onChange={(event) => setDisablePassword(event.target.value)}
                />
              </label>
              <label className="admin-field">
                <span>Authenticator code</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="123456"
                  value={disableCode}
                  onChange={(event) =>
                    setDisableCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
              </label>
              <div className="admin-actions">
                <button
                  className="admin-button admin-button-secondary"
                  type="button"
                  onClick={disableMfa}
                  disabled={isLoading || disablePassword.length < 8 || disableCode.length !== 6}
                >
                  {isLoading ? "Disabling..." : "Confirm disable"}
                </button>
                <button
                  className="admin-button admin-button-secondary"
                  type="button"
                  onClick={() => {
                    setShowDisable(false);
                    setDisablePassword("");
                    setDisableCode("");
                  }}
                  disabled={isLoading}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {message ? (
        <p className={status === "success" ? "auth-message is-success" : "auth-message is-error"}>
          {message}
        </p>
      ) : null}
    </div>
  );
}
