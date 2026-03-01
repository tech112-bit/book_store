"use client";

import { useState, type FormEvent } from "react";
import { fetchCsrfToken } from "@/lib/clientSecurity";

type RequestStatus = "idle" | "loading" | "success" | "error";

export default function ChangePasswordPanel() {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<RequestStatus>("idle");
  const [message, setMessage] = useState("");

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      setStatus("error");
      setMessage("Please fill in all password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus("error");
      setMessage("New password and confirmation do not match.");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      const csrfToken = await fetchCsrfToken();
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? "Unable to change password.");
      }

      setStatus("success");
      setMessage("Password updated successfully.");
      resetForm();
      setOpen(false);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to change password.");
    }
  };

  const isLoading = status === "loading";

  return (
    <div>
      {!open ? (
        <button
          className="profile-button profile-button-ghost"
          type="button"
          onClick={() => {
            setMessage("");
            setStatus("idle");
            setOpen(true);
          }}
        >
          Change password
        </button>
      ) : (
        <form className="profile-form profile-form-compact" onSubmit={handleSubmit}>
          <label className="profile-field profile-field-wide">
            <span>Current password</span>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <label className="profile-field">
            <span>New password</span>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
            />
          </label>
          <label className="profile-field">
            <span>Confirm new password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
            />
          </label>
          <div className="profile-actions">
            <button className="profile-button profile-button-primary" type="submit" disabled={isLoading}>
              {isLoading ? "Updating..." : "Update password"}
            </button>
            <button
              className="profile-button profile-button-ghost"
              type="button"
              disabled={isLoading}
              onClick={() => {
                setOpen(false);
                setStatus("idle");
                setMessage("");
                resetForm();
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {message ? (
        <p className={status === "success" ? "auth-message" : "auth-message is-error"}>{message}</p>
      ) : null}
    </div>
  );
}
