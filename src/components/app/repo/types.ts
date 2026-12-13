export type EnvName = "development" | "staging" | "production";
export type Access = "owner" | "share" | "org";

export const ENVS: EnvName[] = ["development", "staging", "production"];

export interface Repo {
  id: string;
  name: string;
  slug: string;
  wrapped_key: string;
  org_id: string | null;
  created_at: string;
}

export interface VariableRow {
  id: string;
  name: string;
  file_path?: string;
  ciphertext: string;
  updated_at: string;
}

export interface BranchView {
  id: string;
  name: string;
  protected: number;
  base_branch: string | null;
  created_at: string;
  counts: {
    development: number;
    staging: number;
    production: number;
  };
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
  short_sha: string;
  branch: string;
  environment: string;
  author_email: string | null;
  message: string;
  changes_json: string;
  created_at: string;
}

export interface PullRequestRow {
  id: string;
  number: number;
  title: string;
  description: string;
  source_branch: string;
  target_branch: string;
  environment: string;
  status: "open" | "approved" | "merged" | "closed";
  author_email: string | null;
  reviewer_email: string | null;
  changes_json: string;
  created_at: string;
  merged_at: string | null;
}

export interface PolicyRow {
  id: string;
  subject_email: string;
  action: string;
  resource: string;
  effect: "allow" | "deny";
  created_at: string;
}

export interface ShareView {
  id: string;
  grantee_user_id: string;
  grantee_email: string | null;
  grantee_display_name: string | null;
  created_at: string;
}

export interface AuditEvent {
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
