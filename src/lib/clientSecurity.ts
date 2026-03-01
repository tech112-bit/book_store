export async function fetchCsrfToken() {
  const response = await fetch("/api/auth/csrf", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  const payload = (await response.json()) as { ok?: boolean; csrfToken?: string; error?: string };
  if (!response.ok || !payload.ok || typeof payload.csrfToken !== "string") {
    throw new Error(payload.error ?? "Unable to initialize security token.");
  }
  return payload.csrfToken;
}
