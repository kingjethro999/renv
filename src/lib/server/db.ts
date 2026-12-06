import "server-only";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { newId, nowIso } from "./crypto";

/**
 * SQLite store (built-in node:sqlite — zero dependencies).
 * Holds NO plaintext secrets: users carry only a vault salt + wrapped key;
 * variables carry only client-side ciphertext. Idempotent schema applied
 * on first use (zelthia pattern). Postgres via DATABASE_URL replaces this
 * in the hosted deployment; the query surface stays the same.
 */

export interface UserRow {
  id: string;
  firebase_uid: string;
  email: string | null;
  display_name: string | null;
  vault_salt: string | null;
  wrapped_vault_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface RepoRow {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  wrapped_key: string;
  created_at: string;
}

export interface VariableRow {
  id: string;
  repo_id: string;
  branch: string;
  environment: string;
  name: string;
  ciphertext: string;
  updated_by: string | null;
  updated_at: string;
}

const SCHEMA = `
create table if not exists users (
  id text primary key,
  firebase_uid text not null unique,
  email text,
  display_name text,
  vault_salt text,
  wrapped_vault_key text,
  created_at text not null,
  updated_at text not null
);
create table if not exists sessions (
  token_hash text primary key,
  user_id text not null references users(id) on delete cascade,
  expires_at text not null
);
create index if not exists idx_sessions_user on sessions(user_id);
create table if not exists repositories (
  id text primary key,
  owner_id text not null references users(id) on delete cascade,
  name text not null,
  slug text not null,
  wrapped_key text not null,
  created_at text not null,
  unique(owner_id, slug)
);
create table if not exists variables (
  id text primary key,
  repo_id text not null references repositories(id) on delete cascade,
  branch text not null default 'main',
  environment text not null default 'development',
  name text not null,
  ciphertext text not null,
  updated_by text,
  updated_at text not null,
  unique(repo_id, branch, environment, name)
);
create table if not exists audit_log (
  id text primary key,
  user_id text not null,
  repo_id text,
  action text not null,
  target_name text,
  branch text,
  environment text,
  created_at text not null
);
`;

type Db = DatabaseSync;

let cached: Db | null = null;

export function getDb(): Db {
  if (cached) return cached;
  const path =
    process.env.RENV_DB_PATH ?? join(process.cwd(), "data", "renv.db");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("pragma journal_mode = wal;");
  db.exec("pragma foreign_keys = on;");
  db.exec(SCHEMA);
  cached = db;
  return db;
}

/* ------------------------------- users ------------------------------- */

export function upsertUser(input: {
  firebaseUid: string;
  email: string | null;
  displayName: string | null;
}): UserRow {
  const db = getDb();
  const existing = db
    .prepare("select * from users where firebase_uid = ?")
    .get(input.firebaseUid) as unknown as UserRow | undefined;
  if (existing) {
    db.prepare(
      "update users set email = coalesce(?, email), display_name = coalesce(?, display_name), updated_at = ? where id = ?"
    ).run(input.email, input.displayName, nowIso(), existing.id);
    return db
      .prepare("select * from users where id = ?")
      .get(existing.id) as unknown as UserRow;
  }
  const id = newId();
  const now = nowIso();
  db.prepare(
    "insert into users (id, firebase_uid, email, display_name, created_at, updated_at) values (?, ?, ?, ?, ?, ?)"
  ).run(id, input.firebaseUid, input.email, input.displayName, now, now);
  return db.prepare("select * from users where id = ?").get(id) as unknown as UserRow;
}

export function getUserById(id: string): UserRow | null {
  const row = getDb()
    .prepare("select * from users where id = ?")
    .get(id) as unknown as UserRow | undefined;
  return row ?? null;
}

export function setVault(
  userId: string,
  salt: string,
  wrappedVaultKey: string
): void {
  getDb()
    .prepare(
      "update users set vault_salt = ?, wrapped_vault_key = ?, updated_at = ? where id = ?"
    )
    .run(salt, wrappedVaultKey, nowIso(), userId);
}

/* ----------------------------- sessions ------------------------------ */

export function createSessionRow(
  tokenHash: string,
  userId: string,
  expiresAtIso: string
): void {
  const db = getDb();
  db.prepare("delete from sessions where user_id = ? and expires_at <= ?").run(
    userId,
    nowIso()
  );
  db.prepare(
    "insert into sessions (token_hash, user_id, expires_at) values (?, ?, ?)"
  ).run(tokenHash, userId, expiresAtIso);
}

export function getSessionUserRow(tokenHash: string): UserRow | null {
  const db = getDb();
  const row = db
    .prepare(
      `select u.* from sessions s join users u on u.id = s.user_id
       where s.token_hash = ? and s.expires_at > ?`
    )
    .get(tokenHash, nowIso()) as unknown as UserRow | undefined;
  return row ?? null;
}

export function deleteSessionRow(tokenHash: string): void {
  getDb().prepare("delete from sessions where token_hash = ?").run(tokenHash);
}

/* ---------------------------- repositories --------------------------- */

export function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "repo";
}

export function createRepo(input: {
  ownerId: string;
  name: string;
  wrappedKey: string;
}): RepoRow {
  const db = getDb();
  const baseSlug = slugify(input.name);
  let slug = baseSlug;
  for (let n = 2; n < 100; n++) {
    const taken = db
      .prepare("select id from repositories where owner_id = ? and slug = ?")
      .get(input.ownerId, slug);
    if (!taken) break;
    slug = `${baseSlug}-${n}`;
  }
  const id = newId();
  db.prepare(
    "insert into repositories (id, owner_id, name, slug, wrapped_key, created_at) values (?, ?, ?, ?, ?, ?)"
  ).run(id, input.ownerId, input.name, slug, input.wrappedKey, nowIso());
  return db
    .prepare("select * from repositories where id = ?")
    .get(id) as unknown as RepoRow;
}

export function listRepos(ownerId: string): RepoRow[] {
  return getDb()
    .prepare(
      "select * from repositories where owner_id = ? order by created_at desc"
    )
    .all(ownerId) as unknown as RepoRow[];
}

export function getOwnedRepo(id: string, ownerId: string): RepoRow | null {
  const row = getDb()
    .prepare("select * from repositories where id = ? and owner_id = ?")
    .get(id, ownerId) as unknown as RepoRow | undefined;
  return row ?? null;
}

export function deleteRepo(id: string, ownerId: string): boolean {
  const res = getDb()
    .prepare("delete from repositories where id = ? and owner_id = ?")
    .run(id, ownerId);
  return res.changes > 0;
}

/* ----------------------------- variables ----------------------------- */

export function listVariables(
  repoId: string,
  branch: string,
  environment: string
): VariableRow[] {
  return getDb()
    .prepare(
      "select * from variables where repo_id = ? and branch = ? and environment = ? order by name asc"
    )
    .all(repoId, branch, environment) as unknown as VariableRow[];
}

export function upsertVariable(input: {
  repoId: string;
  branch: string;
  environment: string;
  name: string;
  ciphertext: string;
  userId: string;
}): VariableRow {
  const db = getDb();
  const now = nowIso();
  db.prepare(
    `insert into variables (id, repo_id, branch, environment, name, ciphertext, updated_by, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?)
     on conflict(repo_id, branch, environment, name)
     do update set ciphertext = excluded.ciphertext, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
  ).run(
    newId(),
    input.repoId,
    input.branch,
    input.environment,
    input.name,
    input.ciphertext,
    input.userId,
    now
  );
  return db
    .prepare(
      "select * from variables where repo_id = ? and branch = ? and environment = ? and name = ?"
    )
    .get(input.repoId, input.branch, input.environment, input.name) as unknown as VariableRow;
}

export function deleteVariable(input: {
  repoId: string;
  branch: string;
  environment: string;
  name: string;
}): boolean {
  const res = getDb()
    .prepare(
      "delete from variables where repo_id = ? and branch = ? and environment = ? and name = ?"
    )
    .run(input.repoId, input.branch, input.environment, input.name);
  return res.changes > 0;
}

/* ------------------------------- audit ------------------------------- */

export function addAudit(input: {
  userId: string;
  repoId: string | null;
  action: string;
  targetName?: string | null;
  branch?: string | null;
  environment?: string | null;
}): void {
  getDb()
    .prepare(
      "insert into audit_log (id, user_id, repo_id, action, target_name, branch, environment, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .run(
      newId(),
      input.userId,
      input.repoId,
      input.action,
      input.targetName ?? null,
      input.branch ?? null,
      input.environment ?? null,
      nowIso()
    );
}
