import "server-only";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { newId, nowIso, sha256Hex } from "./crypto";
import { emitWorkspaceEvent } from "./events";

/**
 * SQLite store (built-in node:sqlite, zero dependencies).
 * Holds NO plaintext secrets: users carry only a vault salt + wrapped key;
 * variables carry only client-side ciphertext. Idempotent schema applied
 * on first use. Postgres via DATABASE_URL replaces this in the hosted
 * deployment; the query surface stays the same.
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
  file_path: string;
  name: string;
  ciphertext: string;
  updated_by: string | null;
  updated_at: string;
}

export interface BranchRow {
  id: string;
  repo_id: string;
  name: string;
  protected: number;
  base_branch: string | null;
  created_by: string | null;
  created_at: string;
}

export interface CommitChange {
  action: "add" | "update" | "delete" | "rollback";
  name: string;
  filePath: string;
  ciphertext?: string | null;
  previousCiphertext?: string | null;
}

export interface CommitRow {
  id: string;
  repo_id: string;
  short_sha: string;
  branch: string;
  environment: string;
  author_id: string;
  author_email: string | null;
  message: string;
  changes_json: string;
  created_at: string;
}

export type PullRequestStatus = "open" | "approved" | "merged" | "closed";

export interface PullRequestRow {
  id: string;
  repo_id: string;
  number: number;
  title: string;
  description: string;
  source_branch: string;
  target_branch: string;
  environment: string;
  status: PullRequestStatus;
  author_id: string;
  author_email: string | null;
  reviewer_email: string | null;
  changes_json: string;
  created_at: string;
  merged_at: string | null;
}

export interface PolicyRow {
  id: string;
  repo_id: string;
  subject_email: string;
  action: string;
  resource: string;
  effect: "allow" | "deny";
  created_by: string;
  created_at: string;
}

export interface AuditView {
  id: string;
  user_id: string;
  actor_email: string | null;
  repo_id: string | null;
  repo_slug: string | null;
  action: string;
  target_name: string | null;
  branch: string | null;
  environment: string | null;
  created_at: string;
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
  file_path text not null default '.env',
  name text not null,
  ciphertext text not null,
  updated_by text,
  updated_at text not null,
  unique(repo_id, branch, environment, file_path, name)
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
create table if not exists repo_branches (
  id text primary key,
  repo_id text not null references repositories(id) on delete cascade,
  name text not null,
  protected integer not null default 0,
  base_branch text,
  created_by text,
  created_at text not null,
  unique(repo_id, name)
);
create table if not exists repo_commits (
  id text primary key,
  repo_id text not null references repositories(id) on delete cascade,
  short_sha text not null,
  branch text not null,
  environment text not null,
  author_id text not null,
  author_email text,
  message text not null,
  changes_json text not null,
  created_at text not null
);
create index if not exists idx_commits_repo on repo_commits(repo_id, created_at desc);
create table if not exists repo_pull_requests (
  id text primary key,
  repo_id text not null references repositories(id) on delete cascade,
  number integer not null,
  title text not null,
  description text not null default '',
  source_branch text not null,
  target_branch text not null,
  environment text not null,
  status text not null default 'open',
  author_id text not null,
  author_email text,
  reviewer_email text,
  changes_json text not null,
  created_at text not null,
  merged_at text,
  unique(repo_id, number)
);
create table if not exists repo_policies (
  id text primary key,
  repo_id text not null references repositories(id) on delete cascade,
  subject_email text not null,
  action text not null,
  resource text not null,
  effect text not null,
  created_by text not null,
  created_at text not null
);
create table if not exists cli_device_codes (
  device_code_hash text primary key,
  user_code text not null unique,
  device_name text not null,
  status text not null default 'pending',
  user_id text references users(id) on delete cascade,
  expires_at text not null,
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
  ensureColumn(db, "variables", "file_path", "TEXT NOT NULL DEFAULT '.env'");
  ensureVariablesFilePathUnique(db);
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

function ensureVariablesFilePathUnique(db: Db): void {
  const row = db
    .prepare("select sql from sqlite_master where type = 'table' and name = 'variables'")
    .get() as unknown as { sql?: string } | undefined;
  const ddl = (row?.sql ?? "").toLowerCase().replace(/\s+/g, " ");
  if (!ddl || ddl.includes("unique(repo_id, branch, environment, file_path, name)")) {
    return;
  }
  db.exec(`
    begin immediate;
    create table variables_new (
      id text primary key,
      repo_id text not null references repositories(id) on delete cascade,
      branch text not null default 'main',
      environment text not null default 'development',
      file_path text not null default '.env',
      name text not null,
      ciphertext text not null,
      updated_by text,
      updated_at text not null,
      unique(repo_id, branch, environment, file_path, name)
    );
    insert or replace into variables_new (
      id, repo_id, branch, environment, file_path, name, ciphertext, updated_by, updated_at
    )
    select
      id,
      repo_id,
      branch,
      environment,
      coalesce(nullif(trim(file_path), ''), '.env'),
      name,
      ciphertext,
      updated_by,
      updated_at
    from variables;
    drop table variables;
    alter table variables_new rename to variables;
    commit;
  `);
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

export function updateUserDisplayName(
  userId: string,
  displayName: string | null
): UserRow | null {
  getDb()
    .prepare("update users set display_name = ?, updated_at = ? where id = ?")
    .run(displayName, nowIso(), userId);
  return getUserById(userId);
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

export interface SessionInfo {
  id: string;
  expiresAt: string;
  current: boolean;
}

export function listUserSessions(
  userId: string,
  currentTokenHash: string | null
): SessionInfo[] {
  const db = getDb();
  const now = nowIso();
  db.prepare("delete from sessions where user_id = ? and expires_at <= ?").run(
    userId,
    now
  );
  const rows = db
    .prepare(
      "select token_hash, expires_at from sessions where user_id = ? and expires_at > ? order by expires_at desc"
    )
    .all(userId, now) as unknown as Array<{
    token_hash: string;
    expires_at: string;
  }>;
  return rows.map((r) => ({
    id: r.token_hash.slice(0, 12),
    expiresAt: r.expires_at,
    current: Boolean(currentTokenHash && r.token_hash === currentTokenHash),
  }));
}

export function revokeUserSessionByPrefix(
  userId: string,
  prefix: string
): boolean {
  if (!/^[a-f0-9]{12}$/.test(prefix)) return false;
  const res = getDb()
    .prepare(
      "delete from sessions where user_id = ? and token_hash like ? || '%'"
    )
    .run(userId, prefix);
  return res.changes > 0;
}

export function revokeOtherUserSessions(
  userId: string,
  currentTokenHash: string
): number {
  const res = getDb()
    .prepare("delete from sessions where user_id = ? and token_hash != ?")
    .run(userId, currentTokenHash);
  return Number(res.changes ?? 0);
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
  const now = nowIso();
  db.prepare(
    "insert into repositories (id, owner_id, name, slug, wrapped_key, org_id, created_at) values (?, ?, ?, ?, ?, ?, ?)"
  ).run(id, input.ownerId, input.name, slug, input.wrappedKey, input.orgId ?? null, now);
  db.prepare(
    "insert or ignore into repo_branches (id, repo_id, name, protected, base_branch, created_by, created_at) values (?, ?, 'main', 0, null, ?, ?)"
  ).run(newId(), id, input.ownerId, now);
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
      "select * from variables where repo_id = ? and branch = ? and environment = ? order by file_path asc, name asc"
    )
    .all(repoId, branch, environment) as unknown as VariableRow[];
}

export function getVariable(
  repoId: string,
  branch: string,
  environment: string,
  name: string,
  filePath = ".env"
): VariableRow | null {
  const fp = filePath && filePath.trim() ? filePath.trim() : ".env";
  const row = getDb()
    .prepare(
      "select * from variables where repo_id = ? and branch = ? and environment = ? and file_path = ? and name = ?"
    )
    .get(repoId, branch, environment, fp, name) as unknown as VariableRow | undefined;
  return row ?? null;
}

export function upsertVariable(input: {
  repoId: string;
  branch: string;
  environment: string;
  filePath?: string;
  name: string;
  ciphertext: string;
  userId: string;
}): VariableRow {
  const db = getDb();
  const now = nowIso();
  const filePath = input.filePath && input.filePath.trim() ? input.filePath.trim() : ".env";
  db.prepare(
    `insert into variables (id, repo_id, branch, environment, file_path, name, ciphertext, updated_by, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?)
     on conflict(repo_id, branch, environment, file_path, name)
     do update set ciphertext = excluded.ciphertext, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
  ).run(
    newId(),
    input.repoId,
    input.branch,
    input.environment,
    filePath,
    input.name,
    input.ciphertext,
    input.userId,
    now
  );
  return db
    .prepare(
      "select * from variables where repo_id = ? and branch = ? and environment = ? and file_path = ? and name = ?"
    )
    .get(input.repoId, input.branch, input.environment, filePath, input.name) as unknown as VariableRow;
}

export function deleteVariable(input: {
  repoId: string;
  branch: string;
  environment: string;
  filePath?: string;
  name: string;
}): boolean {
  const fp = input.filePath && input.filePath.trim() ? input.filePath.trim() : ".env";
  const res = getDb()
    .prepare(
      "delete from variables where repo_id = ? and branch = ? and environment = ? and file_path = ? and name = ?"
    )
    .run(input.repoId, input.branch, input.environment, fp, input.name);
  return res.changes > 0;
}

/* ------------------------------ branches ----------------------------- */

export interface BranchView extends BranchRow {
  counts: {
    development: number;
    staging: number;
    production: number;
  };
}

export function ensureMainBranch(repoId: string): void {
  const db = getDb();
  const exists = db
    .prepare("select id from repo_branches where repo_id = ? and name = 'main'")
    .get(repoId);
  if (!exists) {
    db.prepare(
      "insert or ignore into repo_branches (id, repo_id, name, protected, base_branch, created_by, created_at) values (?, ?, 'main', 0, null, null, ?)"
    ).run(newId(), repoId, nowIso());
  }
}

export function getBranch(repoId: string, name: string): BranchRow | null {
  ensureMainBranch(repoId);
  const row = getDb()
    .prepare("select * from repo_branches where repo_id = ? and name = ?")
    .get(repoId, name) as unknown as BranchRow | undefined;
  return row ?? null;
}

export function listBranches(repoId: string): BranchView[] {
  const db = getDb();
  ensureMainBranch(repoId);
  const branches = db
    .prepare(
      "select * from repo_branches where repo_id = ? order by (case when name = 'main' then 0 else 1 end), created_at asc"
    )
    .all(repoId) as unknown as BranchRow[];

  const countRows = db
    .prepare(
      "select branch, environment, count(*) as cnt from variables where repo_id = ? group by branch, environment"
    )
    .all(repoId) as unknown as Array<{
    branch: string;
    environment: string;
    cnt: number;
  }>;

  const map = new Map<string, { development: number; staging: number; production: number }>();
  for (const row of countRows) {
    const entry = map.get(row.branch) ?? {
      development: 0,
      staging: 0,
      production: 0,
    };
    if (row.environment === "development") entry.development = Number(row.cnt);
    if (row.environment === "staging") entry.staging = Number(row.cnt);
    if (row.environment === "production") entry.production = Number(row.cnt);
    map.set(row.branch, entry);
  }

  // Also include any branch names present in variables table even if not explicitly created.
  const seen = new Set(branches.map((b) => b.name));
  for (const [bName] of map) {
    if (!seen.has(bName)) {
      const id = newId();
      const now = nowIso();
      db.prepare(
        "insert or ignore into repo_branches (id, repo_id, name, protected, base_branch, created_by, created_at) values (?, ?, ?, 0, 'main', null, ?)"
      ).run(id, repoId, bName, now);
      branches.push({
        id,
        repo_id: repoId,
        name: bName,
        protected: 0,
        base_branch: "main",
        created_by: null,
        created_at: now,
      });
    }
  }

  return branches.map((b) => ({
    ...b,
    counts: map.get(b.name) ?? { development: 0, staging: 0, production: 0 },
  }));
}

export function createBranch(input: {
  repoId: string;
  name: string;
  baseBranch?: string | null;
  protectedFlag?: boolean;
  createdBy: string;
}): BranchRow {
  const db = getDb();
  ensureMainBranch(input.repoId);
  const id = newId();
  const now = nowIso();
  db.prepare(
    "insert into repo_branches (id, repo_id, name, protected, base_branch, created_by, created_at) values (?, ?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    input.repoId,
    input.name,
    input.protectedFlag ? 1 : 0,
    input.baseBranch ?? "main",
    input.createdBy,
    now
  );
  return db
    .prepare("select * from repo_branches where id = ?")
    .get(id) as unknown as BranchRow;
}

export function setBranchProtection(
  repoId: string,
  name: string,
  protectedFlag: boolean
): boolean {
  ensureMainBranch(repoId);
  const res = getDb()
    .prepare("update repo_branches set protected = ? where repo_id = ? and name = ?")
    .run(protectedFlag ? 1 : 0, repoId, name);
  return res.changes > 0;
}

export function deleteBranch(repoId: string, name: string): boolean {
  if (name === "main") return false;
  const res = getDb()
    .prepare("delete from repo_branches where repo_id = ? and name = ?")
    .run(repoId, name);
  return res.changes > 0;
}

/* ------------------------------ commits ------------------------------ */

export function createCommit(input: {
  repoId: string;
  branch: string;
  environment: string;
  authorId: string;
  authorEmail: string | null;
  message: string;
  changes: CommitChange[];
}): CommitRow {
  const db = getDb();
  const id = newId();
  const now = nowIso();
  const shortSha = sha256Hex(`${id}:${now}:${input.message}`).slice(0, 7);
  db.prepare(
    `insert into repo_commits (id, repo_id, short_sha, branch, environment, author_id, author_email, message, changes_json, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.repoId,
    shortSha,
    input.branch,
    input.environment,
    input.authorId,
    input.authorEmail,
    input.message,
    JSON.stringify(input.changes),
    now
  );
  return db
    .prepare("select * from repo_commits where id = ?")
    .get(id) as unknown as CommitRow;
}

export function listCommits(
  repoId: string,
  branch?: string | null,
  limit = 50
): CommitRow[] {
  const db = getDb();
  if (branch) {
    return db
      .prepare(
        "select * from repo_commits where repo_id = ? and branch = ? order by created_at desc limit ?"
      )
      .all(repoId, branch, limit) as unknown as CommitRow[];
  }
  return db
    .prepare(
      "select * from repo_commits where repo_id = ? order by created_at desc limit ?"
    )
    .all(repoId, limit) as unknown as CommitRow[];
}

export function getCommit(repoId: string, commitId: string): CommitRow | null {
  const row = getDb()
    .prepare("select * from repo_commits where repo_id = ? and id = ?")
    .get(repoId, commitId) as unknown as CommitRow | undefined;
  return row ?? null;
}

/* --------------------------- pull requests --------------------------- */

export function listPullRequests(repoId: string): PullRequestRow[] {
  return getDb()
    .prepare(
      "select * from repo_pull_requests where repo_id = ? order by number desc"
    )
    .all(repoId) as unknown as PullRequestRow[];
}

export function getPullRequest(
  repoId: string,
  prId: string
): PullRequestRow | null {
  const row = getDb()
    .prepare("select * from repo_pull_requests where repo_id = ? and id = ?")
    .get(repoId, prId) as unknown as PullRequestRow | undefined;
  return row ?? null;
}

export function createPullRequest(input: {
  repoId: string;
  title: string;
  description: string;
  sourceBranch: string;
  targetBranch: string;
  environment: string;
  authorId: string;
  authorEmail: string | null;
  changes: CommitChange[];
}): PullRequestRow {
  const db = getDb();
  const maxRow = db
    .prepare(
      "select coalesce(max(number), 0) as max_num from repo_pull_requests where repo_id = ?"
    )
    .get(input.repoId) as unknown as { max_num: number };
  const number = Number(maxRow?.max_num ?? 0) + 1;
  const id = newId();
  const now = nowIso();
  db.prepare(
    `insert into repo_pull_requests
     (id, repo_id, number, title, description, source_branch, target_branch, environment, status, author_id, author_email, changes_json, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)`
  ).run(
    id,
    input.repoId,
    number,
    input.title,
    input.description,
    input.sourceBranch,
    input.targetBranch,
    input.environment,
    input.authorId,
    input.authorEmail,
    JSON.stringify(input.changes),
    now
  );
  return db
    .prepare("select * from repo_pull_requests where id = ?")
    .get(id) as unknown as PullRequestRow;
}

export function updatePullRequestStatus(
  repoId: string,
  prId: string,
  status: PullRequestStatus,
  reviewerEmail?: string | null
): PullRequestRow | null {
  const db = getDb();
  const mergedAt = status === "merged" ? nowIso() : null;
  db.prepare(
    `update repo_pull_requests
     set status = ?,
         reviewer_email = coalesce(?, reviewer_email),
         merged_at = coalesce(?, merged_at)
     where repo_id = ? and id = ?`
  ).run(status, reviewerEmail ?? null, mergedAt, repoId, prId);
  return getPullRequest(repoId, prId);
}

/* ----------------------------- IAM policies -------------------------- */

export function listPolicies(repoId: string): PolicyRow[] {
  return getDb()
    .prepare(
      "select * from repo_policies where repo_id = ? order by created_at desc"
    )
    .all(repoId) as unknown as PolicyRow[];
}

export function createPolicy(input: {
  repoId: string;
  subjectEmail: string;
  action: string;
  resource: string;
  effect: "allow" | "deny";
  createdBy: string;
}): PolicyRow {
  const db = getDb();
  const id = newId();
  db.prepare(
    `insert into repo_policies (id, repo_id, subject_email, action, resource, effect, created_by, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.repoId,
    input.subjectEmail.toLowerCase(),
    input.action,
    input.resource,
    input.effect,
    input.createdBy,
    nowIso()
  );
  return db
    .prepare("select * from repo_policies where id = ?")
    .get(id) as unknown as PolicyRow;
}

export function deletePolicy(repoId: string, policyId: string): boolean {
  const res = getDb()
    .prepare("delete from repo_policies where repo_id = ? and id = ?")
    .run(repoId, policyId);
  return res.changes > 0;
}

function globMatch(pattern: string, value: string): boolean {
  if (pattern === "*") return true;
  if (pattern.endsWith("/*")) {
    const prefix = pattern.slice(0, -1);
    return value.startsWith(prefix) || value === pattern.slice(0, -2);
  }
  return pattern === value;
}

export function evaluatePolicyDeny(
  repoId: string,
  userEmail: string | null,
  action: string,
  resource: string
): boolean {
  const policies = listPolicies(repoId);
  const email = (userEmail ?? "").toLowerCase();
  for (const p of policies) {
    if (p.effect !== "deny") continue;
    const subjectMatches =
      p.subject_email === "*" || (email.length > 0 && p.subject_email === email);
    const actionMatches = p.action === "*" || p.action === action;
    const resourceMatches = globMatch(p.resource, resource);
    if (subjectMatches && actionMatches && resourceMatches) {
      return true;
    }
  }
  return false;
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
  emitWorkspaceEvent({
    type: input.action,
    repoId: input.repoId,
    userId: input.userId,
  });
}

export function listRepoAudit(repoId: string, limit = 80): AuditView[] {
  return getDb()
    .prepare(
      `select a.*, u.email as actor_email, r.slug as repo_slug
       from audit_log a
       left join users u on u.id = a.user_id
       left join repositories r on r.id = a.repo_id
       where a.repo_id = ?
       order by a.created_at desc
       limit ?`
    )
    .all(repoId, limit) as unknown as AuditView[];
}

export function listUserAudit(userId: string, limit = 120): AuditView[] {
  return getDb()
    .prepare(
      `select a.*, u.email as actor_email, r.slug as repo_slug
       from audit_log a
       left join users u on u.id = a.user_id
       left join repositories r on r.id = a.repo_id
       where a.user_id = ?
          or a.repo_id in (
            select id from repositories where owner_id = ?
            union
            select repo_id from repo_shares where grantee_user_id = ?
          )
       order by a.created_at desc
       limit ?`
    )
    .all(userId, userId, userId, limit) as unknown as AuditView[];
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

/* ------------------------- CLI device auth --------------------------- */

export interface DeviceCodeRow {
  device_code_hash: string;
  user_code: string;
  device_name: string;
  status: string;
  user_id: string | null;
  expires_at: string;
  created_at: string;
}

export function createDeviceCode(input: {
  deviceCodeHash: string;
  userCode: string;
  deviceName: string;
  expiresAt: string;
}): void {
  const db = getDb();
  const now = nowIso();
  db.prepare("delete from cli_device_codes where expires_at <= ?").run(now);
  db.prepare(
    `insert into cli_device_codes (device_code_hash, user_code, device_name, status, user_id, expires_at, created_at)
     values (?, ?, ?, 'pending', null, ?, ?)`
  ).run(input.deviceCodeHash, input.userCode, input.deviceName, input.expiresAt, now);
}

export function getDeviceCodeByUserCode(userCode: string): DeviceCodeRow | null {
  const row = getDb()
    .prepare("select * from cli_device_codes where upper(user_code) = upper(?)")
    .get(userCode) as unknown as DeviceCodeRow | undefined;
  return row ?? null;
}

export function approveDeviceCode(userCode: string, userId: string): boolean {
  const res = getDb()
    .prepare(
      `update cli_device_codes
       set status = 'approved', user_id = ?
       where upper(user_code) = upper(?) and status = 'pending' and expires_at > ?`
    )
    .run(userId, userCode, nowIso());
  return res.changes > 0;
}

export function denyDeviceCode(userCode: string): boolean {
  const res = getDb()
    .prepare(
      `update cli_device_codes
       set status = 'denied'
       where upper(user_code) = upper(?) and status = 'pending' and expires_at > ?`
    )
    .run(userCode, nowIso());
  return res.changes > 0;
}

export function consumeApprovedDeviceCode(deviceCodeHash: string): {
  status: "pending" | "approved" | "denied" | "expired";
  userId?: string;
} {
  const db = getDb();
  const row = db
    .prepare("select * from cli_device_codes where device_code_hash = ?")
    .get(deviceCodeHash) as unknown as DeviceCodeRow | undefined;
  if (!row || row.expires_at <= nowIso()) {
    return { status: "expired" };
  }
  if (row.status === "denied") return { status: "denied" };
  if (row.status === "consumed") return { status: "expired" };
  if (row.status === "approved" && row.user_id) {
    const res = db
      .prepare(
        "update cli_device_codes set status = 'consumed' where device_code_hash = ? and status = 'approved'"
      )
      .run(deviceCodeHash);
    if (res.changes > 0) {
      return { status: "approved", userId: row.user_id };
    }
    return { status: "expired" };
  }
  return { status: "pending" };
}
