#!/usr/bin/env python3
"""Renv's versioning engine.

Every commit bumps the version by exactly one step:

    0.0.0 -> 0.0.1
    0.0.9 -> 0.1.0
    0.99.9 -> 1.0.0

Merge commits never bump. Set RENV_NO_BUMP=1 to skip a throwaway commit.

The committed pre-commit hook runs this script, mirrors the new version into
package.json and package-lock.json, and stages those files inside the same
commit. `--check` verifies that every mirror agrees with VERSION (CI runs it).
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VERSION_FILE = ROOT / "VERSION"

VERSION_RE = re.compile(r"^(\d+)\.(\d+)\.(\d+)$")
PATCH_CEILING = 9
MINOR_CEILING = 99


class VersionError(ValueError):
    """Raised when VERSION does not hold a valid semantic version."""


def parse_version(version: str) -> tuple[int, int, int]:
    """Parse ``major.minor.patch`` or raise a clear error."""
    match = VERSION_RE.fullmatch(version.strip())
    if not match:
        raise VersionError(f"invalid version {version!r}; expected major.minor.patch")
    return tuple(int(part) for part in match.groups())


def bump_version(version: str) -> str:
    """Return the next version, carrying patch at 9 and minor at 99."""
    major, minor, patch = parse_version(version)
    patch += 1
    if patch > PATCH_CEILING:
        patch = 0
        minor += 1
    if minor > MINOR_CEILING:
        minor = 0
        major += 1
    return f"{major}.{minor}.{patch}"


def read_version(root: Path = ROOT) -> str:
    path = root / "VERSION"
    if not path.exists():
        raise VersionError(f"{path} is missing")
    return path.read_text(encoding="utf-8").strip()


def write_version(root: Path, version: str) -> None:
    (root / "VERSION").write_text(f"{version}\n", encoding="utf-8")


def _dump_json(path: Path, payload: dict) -> None:
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def sync_mirrors(root: Path, version: str) -> list[Path]:
    """Mirror ``version`` into every file that records it."""
    changed: list[Path] = []

    package_json = root / "package.json"
    if package_json.exists():
        payload = json.loads(package_json.read_text(encoding="utf-8"))
        if payload.get("version") != version:
            payload["version"] = version
            _dump_json(package_json, payload)
            changed.append(package_json)

    package_lock = root / "package-lock.json"
    if package_lock.exists():
        payload = json.loads(package_lock.read_text(encoding="utf-8"))
        touched = False
        if payload.get("version") != version:
            payload["version"] = version
            touched = True
        packages = payload.get("packages")
        if isinstance(packages, dict):
            root_package = packages.get("")
            if isinstance(root_package, dict) and root_package.get("version") != version:
                root_package["version"] = version
                touched = True
        if touched:
            _dump_json(package_lock, payload)
            changed.append(package_lock)

    return changed


def mismatches(root: Path = ROOT) -> list[str]:
    """Return human-readable differences between VERSION and its mirrors."""
    try:
        version = read_version(root)
        parse_version(version)
    except VersionError as exc:
        return [str(exc)]

    problems: list[str] = []

    package_json = root / "package.json"
    if package_json.exists():
        found = json.loads(package_json.read_text(encoding="utf-8")).get("version")
        if found != version:
            problems.append(f"package.json has {found!r}, VERSION has {version!r}")

    package_lock = root / "package-lock.json"
    if package_lock.exists():
        payload = json.loads(package_lock.read_text(encoding="utf-8"))
        if payload.get("version") != version:
            problems.append(
                f"package-lock.json has {payload.get('version')!r}, VERSION has {version!r}"
            )
        packages = payload.get("packages")
        if isinstance(packages, dict):
            root_package = packages.get("")
            if isinstance(root_package, dict) and root_package.get("version") != version:
                problems.append(
                    "package-lock.json packages[''] has "
                    f"{root_package.get('version')!r}, VERSION has {version!r}"
                )

    return problems


def stage(root: Path, paths: list[Path]) -> None:
    if not paths:
        return
    import subprocess

    relative = [str(path.relative_to(root)) for path in paths]
    subprocess.run(["git", "add", "--", *relative], cwd=root, check=True)


def main(argv: list[str] | None = None) -> int:
    args = argv if argv is not None else sys.argv[1:]

    if "--check" in args:
        problems = mismatches()
        if problems:
            print("version mirrors are out of sync:", file=sys.stderr)
            for problem in problems:
                print(f"  - {problem}", file=sys.stderr)
            return 1
        print(f"version {read_version()} is in sync")
        return 0

    if os.environ.get("RENV_NO_BUMP") == "1":
        print("version bump skipped (RENV_NO_BUMP=1)")
        return 0

    if (ROOT / ".git" / "MERGE_HEAD").exists() and "--force" not in args:
        print("version bump skipped (merge commit)")
        return 0

    current = read_version()
    nxt = bump_version(current)
    write_version(ROOT, nxt)
    changed = sync_mirrors(ROOT, nxt)
    stage(ROOT, [VERSION_FILE, *changed])
    print(f"version {current} -> {nxt}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
