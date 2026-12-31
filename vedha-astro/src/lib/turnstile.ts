/**
 * Cloudflare Turnstile — server-side token check for public forms.
 * The widget on the page is not enough: bots can POST straight to /api/contact/.
 */

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Cloudflare dummy keys. Always pass; for local development only. */
export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";
export const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA";

const DEFAULT_HOSTS = ["vedha.ae", "www.vedha.ae", "localhost", "127.0.0.1"];

type SiteverifyResponse = {
  success?: boolean;
  hostname?: string;
  "error-codes"?: string[];
};

export function turnstileSiteKey() {
  const fromEnv = String(import.meta.env.PUBLIC_TURNSTILE_SITE_KEY || "").trim();
  if (fromEnv) return fromEnv;
  return import.meta.env.DEV ? TURNSTILE_TEST_SITE_KEY : "";
}

export function turnstileSecret() {
  const fromEnv = String(import.meta.env.TURNSTILE_SECRET_KEY || process.env.TURNSTILE_SECRET_KEY || "").trim();
  if (fromEnv) return fromEnv;
  return import.meta.env.DEV ? TURNSTILE_TEST_SECRET : "";
}

export function turnstileEnabled() {
  return Boolean(turnstileSecret());
}

function allowedHosts() {
  const extra = String(import.meta.env.TURNSTILE_ALLOWED_HOSTS || process.env.TURNSTILE_ALLOWED_HOSTS || "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_HOSTS, ...extra]);
}

export function clientIp(request: Request) {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return request.headers.get("x-real-ip")?.trim() || "";
}

export async function verifyTurnstileToken(token: string, ip: string) {
  const secret = turnstileSecret();
  if (!secret) {
    return { ok: true as const, skipped: true as const };
  }

  const responseToken = token.trim();
  if (!responseToken || responseToken.length > 2048) {
    return { ok: false as const, error: "Please complete the security check and try again." };
  }

  let result: SiteverifyResponse;
  try {
    const body = new URLSearchParams({ secret, response: responseToken });
    if (ip) body.set("remoteip", ip);
    const res = await fetch(SITEVERIFY, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    result = (await res.json()) as SiteverifyResponse;
  } catch (error) {
    console.error("Turnstile siteverify failed:", error);
    return { ok: false as const, error: "Unable to complete the security check. Please try again." };
  }

  if (!result.success) {
    console.warn("Turnstile rejected a form token:", result["error-codes"] || []);
    return { ok: false as const, error: "Please complete the security check and try again." };
  }

  const hostname = String(result.hostname || "").toLowerCase();
  // Dummy keys report hostname "example.com".
  const usingTestSecret = secret === TURNSTILE_TEST_SECRET;
  if (hostname && !usingTestSecret && !allowedHosts().has(hostname)) {
    console.warn("Turnstile token hostname not allowed:", hostname);
    return { ok: false as const, error: "Please complete the security check and try again." };
  }

  return { ok: true as const, skipped: false as const };
}

/** Simple in-memory limit. Enough to slow a single bot; not a cluster-wide quota. */
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 8;

export function rateLimitForm(ip: string) {
  const key = ip || "unknown";
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
