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
  identity_public_key: string | null;
  identity_wrapped_private: string | null;
  created_at: string;
  updated_at: string;
}

export interface RepoRow {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  wrapped_key: string;
  org_id: string | null;
  created_at: string;
}

export interface OrgRow {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  created_at: string;
}

export type OrgRole = "owner" | "admin" | "member";

export interface OrgMemberRow {
  org_id: string;
  user_id: string;
  role: OrgRole;
  joined_at: string;
}

export interface ShareRow {
  id: string;
  repo_id: string;
  grantee_user_id: string;
  sharer_id: string;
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
create table if not exists organizations (
  id text primary key,
  owner_id text not null references users(id) on delete cascade,
  name text not null,
  slug text not null,
  created_at text not null,
  unique(owner_id, slug)
);
create table if not exists org_members (
  org_id text not null references organizations(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  role text not null default 'member',
  joined_at text not null,
  primary key(org_id, user_id)
);
create table if not exists repo_shares (
  id text primary key,
  repo_id text not null references repositories(id) on delete cascade,
  grantee_user_id text not null references users(id) on delete cascade,
  sharer_id text not null,
  wrapped_key text not null,
  created_at text not null,
  unique(repo_id, grantee_user_id)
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
  ensureColumn(db, "users", "identity_public_key", "TEXT");
  ensureColumn(db, "users", "identity_wrapped_private", "TEXT");
  ensureColumn(db, "repositories", "org_id", "TEXT");
  cached = db;
  return db;
}

function ensureColumn(db: Db, table: string, column: string, decl: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as unknown as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${decl}`);
  }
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
  orgId?: string | null;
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
    "insert into repositories (id, owner_id, name, slug, wrapped_key, org_id, created_at) values (?, ?, ?, ?, ?, ?, ?)"
  ).run(id, input.ownerId, input.name, slug, input.wrappedKey, input.orgId ?? null, nowIso());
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

/* ----------------------------- identity ------------------------------ */

export function getUserByEmail(email: string): UserRow | null {
  const row = getDb()
    .prepare("select * from users where lower(email) = lower(?)")
    .get(email) as unknown as UserRow | undefined;
  return row ?? null;
}

export function setIdentity(
  userId: string,
  publicKey: string,
  wrappedPrivate: string
): void {
  getDb()
    .prepare(
      "update users set identity_public_key = ?, identity_wrapped_private = ?, updated_at = ? where id = ?"
    )
    .run(publicKey, wrappedPrivate, nowIso(), userId);
}

export function getIdentityPublicKey(userId: string): string | null {
  const row = getDb()
    .prepare("select identity_public_key from users where id = ?")
    .get(userId) as unknown as { identity_public_key: string | null } | undefined;
  return row?.identity_public_key ?? null;
}

/* --------------------------- organizations --------------------------- */

export function createOrg(ownerId: string, name: string): OrgRow {
  const db = getDb();
  const baseSlug = slugify(name);
  let slug = baseSlug;
  for (let n = 2; n < 100; n++) {
    const taken = db
      .prepare("select id from organizations where owner_id = ? and slug = ?")
      .get(ownerId, slug);
    if (!taken) break;
    slug = `${baseSlug}-${n}`;
  }
  const id = newId();
  const now = nowIso();
  db.prepare(
    "insert into organizations (id, owner_id, name, slug, created_at) values (?, ?, ?, ?, ?)"
  ).run(id, ownerId, name, slug, now);
  db.prepare(
    "insert into org_members (org_id, user_id, role, joined_at) values (?, ?, 'owner', ?)"
  ).run(id, ownerId, now);
  return db.prepare("select * from organizations where id = ?").get(id) as unknown as OrgRow;
}

export function getOrg(id: string): OrgRow | null {
  const row = getDb()
    .prepare("select * from organizations where id = ?")
    .get(id) as unknown as OrgRow | undefined;
  return row ?? null;
}

export function listOrgsForUser(
  userId: string
): Array<OrgRow & { role: OrgRole }> {
  return getDb()
    .prepare(
      `select o.*, m.role as role from organizations o
       join org_members m on m.org_id = o.id
       where m.user_id = ? order by o.created_at desc`
    )
    .all(userId) as unknown as Array<OrgRow & { role: OrgRole }>;
}

export function getMembership(orgId: string, userId: string): OrgMemberRow | null {
  const row = getDb()
    .prepare("select * from org_members where org_id = ? and user_id = ?")
    .get(orgId, userId) as unknown as OrgMemberRow | undefined;
  return row ?? null;
}

export interface OrgMemberView {
  user_id: string;
  email: string | null;
  display_name: string | null;
  role: OrgRole;
  joined_at: string;
  has_identity: boolean;
}

export function listOrgMembers(orgId: string): OrgMemberView[] {
  return getDb()
    .prepare(
      `select u.id as user_id, u.email, u.display_name, m.role, m.joined_at,
              (u.identity_public_key is not null) as has_identity
       from org_members m join users u on u.id = m.user_id
       where m.org_id = ? order by m.joined_at asc`
    )
    .all(orgId) as unknown as OrgMemberView[];
}

export function addOrgMember(orgId: string, userId: string, role: OrgRole): void {
  getDb()
    .prepare(
      "insert into org_members (org_id, user_id, role, joined_at) values (?, ?, ?, ?) on conflict(org_id, user_id) do update set role = excluded.role"
    )
    .run(orgId, userId, role, nowIso());
}

export function removeOrgMember(orgId: string, userId: string): boolean {
  const res = getDb()
    .prepare("delete from org_members where org_id = ? and user_id = ?")
    .run(orgId, userId);
  return res.changes > 0;
}

/* ------------------------------ sharing ------------------------------ */

export type RepoAccess = "owner" | "share" | "org";

export interface AccessibleRepoRow extends RepoRow {
  access: RepoAccess;
  share_wrapped_key: string | null;
  sharer_id: string | null;
}

const ACCESS_SELECT = `
  select r.*, s.wrapped_key as share_wrapped_key, s.sharer_id as sharer_id,
    case
      when r.owner_id = ? then 'owner'
      when s.id is not null then 'share'
      else 'org'
    end as access
  from repositories r
  left join repo_shares s on s.repo_id = r.id and s.grantee_user_id = ?
`;

export function listAccessibleRepos(userId: string): AccessibleRepoRow[] {
  return getDb()
    .prepare(
      `${ACCESS_SELECT}
       where r.owner_id = ? or s.id is not null
          or r.org_id in (select org_id from org_members where user_id = ?)
       order by r.created_at desc`
    )
    .all(userId, userId, userId, userId) as unknown as AccessibleRepoRow[];
}

export function getAccessibleRepo(
  id: string,
  userId: string
): AccessibleRepoRow | null {
  const row = getDb()
    .prepare(
      `${ACCESS_SELECT}
       where r.id = ?
         and (r.owner_id = ? or s.id is not null
              or r.org_id in (select org_id from org_members where user_id = ?))`
    )
    .get(userId, userId, id, userId, userId) as unknown as AccessibleRepoRow | undefined;
  return row ?? null;
}

export function createShare(input: {
  repoId: string;
  granteeUserId: string;
  sharerId: string;
  wrappedKey: string;
}): ShareRow {
  const db = getDb();
  db.prepare(
    `insert into repo_shares (id, repo_id, grantee_user_id, sharer_id, wrapped_key, created_at)
     values (?, ?, ?, ?, ?, ?)
     on conflict(repo_id, grantee_user_id)
     do update set wrapped_key = excluded.wrapped_key, sharer_id = excluded.sharer_id`
  ).run(newId(), input.repoId, input.granteeUserId, input.sharerId, input.wrappedKey, nowIso());
  return db
    .prepare("select * from repo_shares where repo_id = ? and grantee_user_id = ?")
    .get(input.repoId, input.granteeUserId) as unknown as ShareRow;
}

export interface ShareView extends ShareRow {
  grantee_email: string | null;
  grantee_display_name: string | null;
}

export function listShares(repoId: string): ShareView[] {
  return getDb()
    .prepare(
      `select s.*, u.email as grantee_email, u.display_name as grantee_display_name
       from repo_shares s join users u on u.id = s.grantee_user_id
       where s.repo_id = ? order by s.created_at desc`
    )
    .all(repoId) as unknown as ShareView[];
}

export function deleteShare(id: string, repoId: string): boolean {
  const res = getDb()
    .prepare("delete from repo_shares where id = ? and repo_id = ?")
    .run(id, repoId);
  return res.changes > 0;
}
