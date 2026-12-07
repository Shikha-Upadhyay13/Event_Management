import { headers } from "next/headers";
import { isLocalOnlyUrl } from "@/lib/utils";

function normalizeBase(raw: string) {
  try {
    const parsed = new URL(raw);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return raw.replace(/\/$/, "");
  }
}

/** Public base URL for invite / OG links. Prefer NEXT_PUBLIC_APP_URL for production. */
export async function getAppBaseUrl() {
  const publicAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (publicAppUrl) {
    return normalizeBase(publicAppUrl);
  }

  const headerStore = await headers();
  const host =
    headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? null;
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  const requestBase = host ? `${proto}://${host}` : null;

  // If the host opened the app via LAN IP / public host, use that for share links
  // instead of AUTH_URL=http://localhost:3000.
  if (requestBase && !isLocalOnlyUrl(requestBase)) {
    return normalizeBase(requestBase);
  }

  const authUrl = process.env.AUTH_URL?.trim();
  if (authUrl) {
    return normalizeBase(authUrl);
  }

  if (requestBase) {
    return normalizeBase(requestBase);
  }

  return "http://localhost:3000";
}

export async function absoluteUrl(path = "") {
  const base = await getAppBaseUrl();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base.replace(/\/$/, "")}${normalized}`;
}
