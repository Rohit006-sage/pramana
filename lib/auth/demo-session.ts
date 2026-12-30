import "server-only";

export type AppRole = "student" | "startup" | "admin";

const cookieName = "skillpass_demo_session";
const encoder = new TextEncoder();

function secretKey() {
  const secret = process.env.SESSION_SECRET || "";
  if (secret.length < 32 || new TextEncoder().encode(secret).byteLength < 32) throw new Error("SESSION_SECRET must contain at least 32 characters for demo sessions.");
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function encode(value: Uint8Array) {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function decode(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

export async function createDemoToken(role: AppRole) {
  const payload = encode(encoder.encode(JSON.stringify({ role, exp: Date.now() + 8 * 60 * 60 * 1000 })));
  const signature = await crypto.subtle.sign("HMAC", await secretKey(), encoder.encode(payload));
  return `${payload}.${encode(new Uint8Array(signature))}`;
}

export async function verifyDemoToken(token: string | undefined): Promise<AppRole | null> {
  if (!token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  try {
    const valid = await crypto.subtle.verify("HMAC", await secretKey(), decode(signature), encoder.encode(payload));
    if (!valid) return null;
    const data = JSON.parse(new TextDecoder().decode(decode(payload))) as { role?: string; exp?: number };
    if (!data.exp || data.exp < Date.now() || !["student", "startup", "admin"].includes(data.role || "")) return null;
    return data.role as AppRole;
  } catch {
    return null;
  }
}

export function isDemoMode() {
  const serverEnabled = process.env.DEMO_MODE === "true";
  const clientEnabled = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const secret = process.env.SESSION_SECRET || "";
  const secretConfigured = secret.length >= 32 && new TextEncoder().encode(secret).byteLength >= 32;
  return serverEnabled && clientEnabled && secretConfigured;
}

export const demoCookieName = cookieName;
