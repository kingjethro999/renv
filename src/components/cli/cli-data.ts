export type CliCategory =
  | "Auth"
  | "Workspace"
  | "Sync"
  | "History"
  | "Branches & Envs"
  | "Runtime";

export interface CliFlagSpec {
  flag: string;
  defaultVal: string;
  description: string;
}

export interface CliCommandSpec {
  id: string;
  name: string;
  category: CliCategory;
  summary: string;
  usage: string;
  flags: CliFlagSpec[];
  example: string;
  sampleOutput: string[];
  securityNote: string;
}

export interface PlatformTarget {
  os: string;
  arch: string;
  binary: string;
  checksum: string;
  build: string;
}

export interface EnvVarSpec {
  name: string;
  defaultVal: string;
  description: string;
}

export const CLI_CATEGORIES: CliCategory[] = [
  "Auth",
  "Workspace",
  "Sync",
  "History",
  "Branches & Envs",
  "Runtime",
];

export const CLI_COMMANDS: CliCommandSpec[] = [
  {
    id: "login",
    name: "renv login",
    category: "Auth",
    summary:
      "Authenticate this machine via browser device authorization or an API session token.",
    usage: "renv login [--server URL] [--token TOKEN] [--no-browser]",
    flags: [
      {
        flag: "--server",
        defaultVal: "https://renv.dev",
        description: "Target Renv server base URL",
      },
      {
        flag: "--token",
        defaultVal: "none",
        description: "Enroll directly using a headless API Bearer token",
      },
      {
        flag: "--no-browser",
        defaultVal: "false",
        description: "Print the verification URL without spawning a browser",
      },
    ],
    example: "renv login --no-browser",
    sampleOutput: [
      "Verification code: RENV-492A",
      "Open in your browser to approve: https://renv.dev/app/cli-auth?code=RENV-492A",
      "Waiting for approval...",
      "Signed in as maya@acme.com (https://renv.dev)",
    ],
    securityNote:
      "Credentials save only an opaque session token (mode 0600) whose SHA-256 hash is stored server-side. Vault passphrases are never persisted.",
  },
  {
    id: "logout",
    name: "renv logout",
    category: "Auth",
    summary:
      "Revoke the active CLI session token on the server and delete local device credentials.",
    usage: "renv logout",
    flags: [],
    example: "renv logout",
    sampleOutput: ["Removed local device credentials."],
    securityNote:
      "Clears credentials from ~/.config/renv/credentials.json (or $RENV_CREDENTIALS_PATH) immediately.",
  },
  {
    id: "whoami",
    name: "renv whoami",
    category: "Auth",
    summary:
      "Inspect signed-in identity, vault setup status, P-256 ECDH key state, repository count, and active workspace binding.",
    usage: "renv whoami [--server URL]",
    flags: [
      {
        flag: "--server",
        defaultVal: "from credentials",
        description: "Override server base URL",
      },
    ],
    example: "renv whoami",
    sampleOutput: [
      "User:         maya@acme.com",
      "Server:       https://renv.dev",
      "Vault:        configured (unlocks locally with passphrase)",
      "Identity key: ECDH P-256 active",
      "Repositories: 3 accessible",
      "Workspace:    acme/backend (main / development)",
    ],
    securityNote:
      "Reports key metadata only. Never prints unwrapped key material or plaintext secrets.",
  },
  {
    id: "init",
    name: "renv init",
    category: "Workspace",
    summary:
      "Scan the current directory for config candidates, select files to track, create or pick a repository, and write .renv/config.json.",
    usage:
      "renv init [--repo SLUG] [--branch main] [--env development] [--yes] [--server URL]",
    flags: [
      {
        flag: "--repo",
        defaultVal: "prompted",
        description: "Repository name or slug to bind or create",
      },
      {
        flag: "--branch",
        defaultVal: "main",
        description: "Initial branch name",
      },
      {
        flag: "--env",
        defaultVal: "development",
        description: "Initial target environment",
      },
      {
        flag: "--yes",
        defaultVal: "false",
        description: "Accept detected non-sensitive files without prompting",
      },
      {
        flag: "--server",
        defaultVal: "from credentials",
        description: "Override server base URL",
      },
    ],
    example: "renv init --repo acme/backend --branch main --env development",
    sampleOutput: [
      "Detected configuration candidates:",
      "  [1] .env                         (dotenv)",
      "  [2] docker-compose.yml           (compose)",
      "  [3] certs/dev.key                (SENSITIVE key)",
      "Bound workspace to acme/backend (main / development)",
      "Tracked files: .env, docker-compose.yml",
    ],
    securityNote:
      "Sensitive files (*.pem, *.key) are flagged explicitly and skipped by --yes unless chosen interactively. Nothing uploads during init.",
  },
  {
    id: "clone",
    name: "renv clone",
    category: "Workspace",
    summary:
      "Bind an existing encrypted repository into the current workspace without writing plaintext secrets yet.",
    usage:
      "renv clone <repository-slug-or-id> [--branch main] [--env development] [--server URL]",
    flags: [
      {
        flag: "--branch",
        defaultVal: "main",
        description: "Branch to bind in .renv/config.json",
      },
      {
        flag: "--env",
        defaultVal: "development",
        description: "Target environment to bind",
      },
      {
        flag: "--server",
        defaultVal: "from credentials",
        description: "Override server base URL",
      },
    ],
    example: "renv clone acme/backend --env staging",
    sampleOutput: [
      "Bound workspace to acme/backend (main / staging). Run 'renv pull' or 'renv run' to load secrets.",
    ],
    securityNote:
      "Only metadata enters .renv/config.json, making the workspace binding safe to review in Git.",
  },
  {
    id: "pull",
    name: "renv pull",
    category: "Sync",
    summary:
      "Fetch ciphertext rows for the bound branch and environment, decrypt on device, and write tracked config files atomically (mode 0600).",
    usage: "renv pull [--branch NAME] [--env ENV] [--server URL]",
    flags: [
      {
        flag: "--branch",
        defaultVal: "from .renv",
        description: "Temporarily override workspace branch",
      },
      {
        flag: "--env",
        defaultVal: "from .renv",
        description: "Temporarily override target environment",
      },
      {
        flag: "--server",
        defaultVal: "from .renv",
        description: "Override server base URL",
      },
    ],
    example: "renv pull",
    sampleOutput: [
      "Wrote .env (12 variables, mode 0600)",
      "acme/backend · main · development: 12 variables decrypted on this device",
    ],
    securityNote:
      "AES-256-GCM AAD binds every ciphertext to (repoId, branch, environment, variableName), blocking cross-environment tampering.",
  },
  {
    id: "diff",
    name: "renv diff",
    category: "Sync",
    summary:
      "Compare local tracked files against remote ciphertext state using variable names and change markers only.",
    usage: "renv diff [--branch NAME] [--env ENV] [--server URL]",
    flags: [
      {
        flag: "--branch",
        defaultVal: "from .renv",
        description: "Target branch to compare",
      },
      {
        flag: "--env",
        defaultVal: "from .renv",
        description: "Target environment to compare",
      },
      {
        flag: "--server",
        defaultVal: "from .renv",
        description: "Override server base URL",
      },
    ],
    example: "renv diff --env staging",
    sampleOutput: [
      "~ DATABASE_URL                 (.env, modified locally; values hidden)",
      "+ STRIPE_WEBHOOK_SECRET        (.env, local only)",
      "- LEGACY_FLAG                  (remote only, missing locally)",
    ],
    securityNote:
      "Values are decrypted strictly in RAM for equality comparison and never printed to stdout or transcripts.",
  },
  {
    id: "push",
    name: "renv push",
    category: "Sync",
    summary:
      "Encrypt added or modified variables locally with AES-256-GCM and push a commit (or open a pull request on protected branches).",
    usage:
      "renv push [-m MSG] [--pr] [--title TITLE] [--branch NAME] [--env ENV] [--yes] [--server URL]",
    flags: [
      {
        flag: "-m",
        defaultVal: "prompted",
        description: "Commit message recorded in repository history",
      },
      {
        flag: "--pr",
        defaultVal: "false",
        description: "Open a pull request instead of direct commit",
      },
      {
        flag: "--title",
        defaultVal: "from -m",
        description: "Custom pull request title when --pr is used",
      },
      {
        flag: "--branch",
        defaultVal: "from .renv",
        description: "Target branch",
      },
      {
        flag: "--env",
        defaultVal: "from .renv",
        description: "Target environment",
      },
      {
        flag: "--yes",
        defaultVal: "false",
        description: "Skip confirmation prompt before encrypting and uploading",
      },
      {
        flag: "--server",
        defaultVal: "from .renv",
        description: "Override server base URL",
      },
    ],
    example: 'renv push -m "rotate webhook secret"',
    sampleOutput: [
      "Changes to encrypt and upload (main / staging):",
      "  ~ STRIPE_WEBHOOK_SECRET (.env)",
      "Encrypted and pushed 1 change(s) to acme/backend (main / staging).",
    ],
    securityNote:
      "If the server returns HTTP 409 because a branch is protected, push falls back automatically to opening a pull request.",
  },
  {
    id: "log",
    name: "renv log",
    category: "History",
    summary:
      "Display the append-only commit timeline for the bound repository with short SHA, branch/environment, author, and message.",
    usage: "renv log [--branch NAME] [--server URL]",
    flags: [
      {
        flag: "--branch",
        defaultVal: "all branches",
        description: "Filter commits by branch name",
      },
      {
        flag: "--server",
        defaultVal: "from .renv",
        description: "Override server base URL",
      },
    ],
    example: "renv log --branch main",
    sampleOutput: [
      "0eaac3b  main/staging      maya@acme.com   rotate webhook secret",
      "2bd7174  main/development  kai@acme.com    add postgres pool url",
      "cf23a83  main/development  maya@acme.com   initial secrets",
    ],
    securityNote:
      "Commits preserve encrypted previousCiphertext pointers so audit history never leaks values.",
  },
  {
    id: "rollback",
    name: "renv rollback",
    category: "History",
    summary:
      "Undo a prior commit by publishing a new append-only restoring commit without rewriting history.",
    usage: "renv rollback <commit-sha-or-id> [--server URL]",
    flags: [
      {
        flag: "--server",
        defaultVal: "from .renv",
        description: "Override server base URL",
      },
    ],
    example: "renv rollback 0eaac3b",
    sampleOutput: [
      "Published rollback commit fcbd52f (Rollback 0eaac3b: rotate webhook secret)",
    ],
    securityNote:
      "History stays strictly append-only; protected branches still enforce owner or approval rules.",
  },
  {
    id: "branch",
    name: "renv branch",
    category: "Branches & Envs",
    summary:
      "List branches with per-environment variable counts, snapshot-copy new branches with fresh AAD re-encryption, toggle protection, switch workspace branch, or delete branches.",
    usage:
      "renv branch list|create|switch|protect|unprotect|delete [name] [--from main] [--no-copy] [--protect] [--server URL]",
    flags: [
      {
        flag: "--from",
        defaultVal: "main",
        description: "Base branch to snapshot when creating a branch",
      },
      {
        flag: "--no-copy",
        defaultVal: "false",
        description: "Create an empty branch without copying variables",
      },
      {
        flag: "--protect",
        defaultVal: "false",
        description: "Require pull requests on the newly created branch",
      },
      {
        flag: "--server",
        defaultVal: "from .renv",
        description: "Override server base URL",
      },
    ],
    example: "renv branch create feature/checkout --from main",
    sampleOutput: [
      "Created branch feature/checkout from main (14 variables copied)",
      "* main                   (protected)  dev:12 stg:12 prod:14",
      "  feature/checkout       (direct)     dev:14 stg:0  prod:0",
    ],
    securityNote:
      "Snapshot copies re-encrypt each value client-side under the destination branch AAD before upload.",
  },
  {
    id: "env",
    name: "renv env",
    category: "Branches & Envs",
    summary:
      "List the three isolation stages (development, staging, production) or switch the target environment in .renv/config.json.",
    usage:
      "renv env list|switch <development|staging|production> [--server URL]",
    flags: [
      {
        flag: "--server",
        defaultVal: "from .renv",
        description: "Override server base URL",
      },
    ],
    example: "renv env switch staging",
    sampleOutput: ["Switched workspace environment to staging"],
    securityNote:
      "Switching environments updates local target pointers only; secrets stay separate per environment key context.",
  },
  {
    id: "run",
    name: "renv run",
    category: "Runtime",
    summary:
      "Decrypt authorized variables in RAM and inject them straight into a child process environment without creating .env files on disk.",
    usage: "renv run [--branch NAME] [--env ENV] [--server URL] -- <command...>",
    flags: [
      {
        flag: "--branch",
        defaultVal: "from .renv",
        description: "Inject variables from a specific branch",
      },
      {
        flag: "--env",
        defaultVal: "from .renv",
        description: "Inject variables from a specific environment",
      },
      {
        flag: "--server",
        defaultVal: "from .renv",
        description: "Override server base URL",
      },
    ],
    example: "renv run -- npm run dev",
    sampleOutput: [
      "Ready on http://localhost:3000 (injected 12 variables into process memory; 0 plaintext files written)",
    ],
    securityNote:
      "Forwards SIGINT/SIGTERM and child exit codes cleanly while leaving the working tree untouched.",
  },
];

export const PLATFORM_TARGETS: PlatformTarget[] = [
  {
    os: "Linux",
    arch: "amd64 (x86_64)",
    binary: "renv-linux-amd64",
    checksum: "renv-linux-amd64.sha256",
    build: "Static · CGO_ENABLED=0",
  },
  {
    os: "Linux",
    arch: "arm64 (aarch64)",
    binary: "renv-linux-arm64",
    checksum: "renv-linux-arm64.sha256",
    build: "Static · CGO_ENABLED=0",
  },
  {
    os: "macOS",
    arch: "amd64 (Intel)",
    binary: "renv-darwin-amd64",
    checksum: "renv-darwin-amd64.sha256",
    build: "Static · CGO_ENABLED=0",
  },
  {
    os: "macOS",
    arch: "arm64 (Apple Silicon)",
    binary: "renv-darwin-arm64",
    checksum: "renv-darwin-arm64.sha256",
    build: "Static · CGO_ENABLED=0",
  },
  {
    os: "Windows",
    arch: "amd64",
    binary: "renv-windows-amd64.exe",
    checksum: "renv-windows-amd64.exe.sha256",
    build: "Static · CGO_ENABLED=0",
  },
  {
    os: "Windows",
    arch: "arm64",
    binary: "renv-windows-arm64.exe",
    checksum: "renv-windows-arm64.exe.sha256",
    build: "Static · CGO_ENABLED=0",
  },
];

export const CLI_ENV_VARS: EnvVarSpec[] = [
  {
    name: "RENV_SERVER",
    defaultVal: "https://renv.dev",
    description:
      "Overrides the default server URL during login, CI runs, or self-hosted testing.",
  },
  {
    name: "RENV_TOKEN",
    defaultVal: "unset",
    description:
      "Authenticates CLI requests without reading credentials.json, designed for headless CI.",
  },
  {
    name: "RENV_PASSPHRASE",
    defaultVal: "TTY prompt",
    description:
      "Supplies the vault unlock passphrase non-interactively instead of reading from stty hidden input.",
  },
  {
    name: "RENV_CREDENTIALS_PATH",
    defaultVal: "~/.config/renv/credentials.json",
    description:
      "Overrides where device credentials are saved and read on disk (file mode 0600).",
  },
  {
    name: "RENV_VERSION",
    defaultVal: "latest release",
    description:
      "Pins a specific release tag (for example v0.17.0) when running install.sh or install.ps1.",
  },
  {
    name: "RENV_INSTALL_DIR",
    defaultVal: "~/.local/bin",
    description:
      "Custom target bin directory respected by install.sh and install.ps1.",
  },
];
