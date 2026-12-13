# Contributing to Renv

Renv is built in small, reviewable commits. Read this before opening a pull
request.

## Development setup

Requirements: Node.js 24+, npm 11+, Python 3.10+, Docker, Git.

```sh
git clone https://github.com/kingjethro999/renv.git
cd renv
npm install
cp .env.example .env.local
docker compose up -d
./scripts/setup-hooks.sh
npm run dev
```

The app runs at <http://localhost:3000>. Firebase auth needs the
`NEXT_PUBLIC_FIREBASE_*` values in `.env.local`; without them the auth screens
render but sign-in is disabled with a clear message.

## Before you start

1. Fetch and review the current state. Do not build on a stale tree.
2. Read `PRODUCT.md`, `CLAUDE.md`, and the relevant guide in `docs/`.
3. For UI work, read `DESIGN.md` and the Next.js agent rules in `AGENTS.md`.
4. Check open issues and pull requests before duplicating work.

## Commits

Every coherent change gets its own commit. A feature is not one commit when it
contains a fix, a refactor, and a test, those are three separate commits. History must
be readable and revertible hunk by hunk.

Format:

```text
<type>(<scope>): <imperative summary>
```

Types: `feat`, `fix`, `refactor`, `style`, `perf`, `docs`, `test`, `ci`, `chore`.
Scopes: `ui`, `anim`, `auth`, `landing`, `cli`, `core`, `api`, `db`, `docs`,
`repo`, `hook`, `deps`, `security`.

Rules:

- Keep each commit buildable. Run `npm run lint` and `npx tsc --noEmit` before
  pushing.
- Never commit secrets, `.env` files, service-account JSON, or private keys.
- Do not bundle unrelated changes.
- Never rewrite pushed history or force-push `main`.

## Versioning

Every commit bumps `VERSION` by one step via the committed hook:

- `0.0.0 -> 0.0.1`
- `0.0.9 -> 0.1.0`
- `0.99.9 -> 1.0.0`

Do not hand-edit `VERSION` to jump to a release number. Merge commits do not
bump. `RENV_NO_BUMP=1` is only for throwaway local commits.

## Checks

```sh
python3 -m unittest scripts/test_version_bump.py
python3 scripts/version_bump.py --check
npm run lint
npx tsc --noEmit
npm run build
```

CI runs the same checks plus CodeQL, dependency review, and `npm audit`.

## Pull requests

- Describe the user-visible change and the security impact.
- Link the issue when one exists.
- Include screenshots for UI changes at desktop and mobile widths.
- Call out anything that touches encryption, authentication, or permissions.
- Expect review from the maintainer before merge.

## Security

Do not open public issues for vulnerabilities. Follow [SECURITY.md](SECURITY.md).

## License

By contributing you agree that your contribution is licensed under the MIT
License in [LICENSE](LICENSE).
