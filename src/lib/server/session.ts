import "server-only";
import { cookies } from "next/headers";
import { newSessionToken, nowIso, sha256Hex } from "./crypto";
import {
  createSessionRow,
  deleteSessionRow,
  getSessionUserRow,
  type UserRow,
} from "./db";

/**
 * App session (zelthia pattern, adapted): the cookie carries an opaque
 * random token; the database stores ONLY sha256(token). Firebase proves
 * identity at exchange time; this cookie is the day-to-day authority.
 * No key material ever travels in the cookie — vault keys are derived
 * client-side and never reach the server.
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

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = getSessionUserRow(sha256Hex(token));
  if (!row) return null;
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

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) deleteSessionRow(sha256Hex(token));
  jar.delete(SESSION_COOKIE);
}

export { nowIso };
