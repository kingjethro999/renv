import "server-only";
import { cookies, headers } from "next/headers";
import { newSessionToken, nowIso, sha256Hex } from "./crypto";
import {
  createSessionRow,
  deleteSessionRow,
  getSessionUserRow,
  type UserRow,
} from "./db";

/**
 * App session (adapted from zelthia): web cookies carry an opaque random
 * token while the CLI sends the same opaque token via Authorization: Bearer.
 * The database stores ONLY sha256(token). No key material ever travels in
 * sessions; vault keys are derived locally and stay on the user's device.
 */
export const SESSION_COOKIE = "renv_session";
const SESSION_DAYS = 30;

export type SessionUser = Pick<
  UserRow,
  | "id"
  | "firebase_uid"
  | "email"
  | "display_name"
  | "vault_salt"
  | "wrapped_vault_key"
  | "identity_public_key"
  | "identity_wrapped_private"
>;

function toSessionUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    firebase_uid: row.firebase_uid,
    email: row.email,
    display_name: row.display_name,
    vault_salt: row.vault_salt,
    wrapped_vault_key: row.wrapped_vault_key,
    identity_public_key: row.identity_public_key,
    identity_wrapped_private: row.identity_wrapped_private,
  };
}

async function getBearerToken(): Promise<string | null> {
  const auth = (await headers()).get("authorization");
  if (!auth) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(auth.trim());
  const token = match?.[1];
  if (!token || token.length < 20 || token.length > 256) return null;
  return token;
}

export async function createSession(userId: string): Promise<void> {
  const token = newSessionToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  createSessionRow(sha256Hex(token), userId, expires.toISOString());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

/** Issue a 30-day CLI bearer token. Only its SHA-256 hash is stored server-side. */
export function createCliSession(userId: string): string {
  const token = newSessionToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  createSessionRow(sha256Hex(token), userId, expires.toISOString());
  return token;
}

export async function getCurrentSessionHash(): Promise<string | null> {
  const bearer = await getBearerToken();
  if (bearer) return sha256Hex(bearer);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sha256Hex(token) : null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const bearer = await getBearerToken();
  if (bearer) {
    const row = getSessionUserRow(sha256Hex(bearer));
    if (row) return toSessionUser(row);
    return null;
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = getSessionUserRow(sha256Hex(token));
  if (!row) return null;
  return toSessionUser(row);
}

export async function destroySession(): Promise<void> {
  const bearer = await getBearerToken();
  if (bearer) {
    deleteSessionRow(sha256Hex(bearer));
  }
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) deleteSessionRow(sha256Hex(token));
  jar.delete(SESSION_COOKIE);
}

export { nowIso };
