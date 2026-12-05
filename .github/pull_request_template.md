## What

<!-- One or two sentences: the user-visible change. -->

## Why

<!-- The problem it solves. Link the issue when one exists: Closes # -->

## Security impact

<!-- Does this touch encryption, auth, permissions, or secret handling?
     State the impact plainly. "None" is a valid answer. -->

## Screenshots

<!-- For UI changes: desktop and mobile widths. Never include real secrets
     or private data in screenshots. -->

## Checklist

- [ ] `npm run lint` passes
- [ ] `npx tsc --noEmit` passes
- [ ] `npm run build` passes
- [ ] `npm audit` shows no vulnerabilities I introduced
- [ ] `python3 scripts/version_bump.py --check` passes
- [ ] No secrets, `.env` values, or private keys in this PR
- [ ] Commits are granular (one coherent change per commit)
