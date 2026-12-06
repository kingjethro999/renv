import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";

/** SHA-256 hex digest — used for session tokens at rest (zelthia pattern). */
export const sha256Hex = (value: string): string =>
  createHash("sha256").update(value, "utf8").digest("hex");

/** Opaque session token: 32 random bytes, base64url. Only its hash is stored. */
export const newSessionToken = (): string =>
  randomBytes(32).toString("base64url");

export const newId = (): string => randomUUID();

export const nowIso = (): string => new Date().toISOString();
