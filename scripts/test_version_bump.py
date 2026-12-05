#!/usr/bin/env python3
"""Tests for the versioning engine. Run with: python3 -m unittest scripts/test_version_bump.py"""

from __future__ import annotations

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("version_bump.py")
spec = importlib.util.spec_from_file_location("version_bump", SCRIPT)
version_bump = importlib.util.module_from_spec(spec)
assert spec and spec.loader
spec.loader.exec_module(version_bump)


class BumpVersionTests(unittest.TestCase):
    def test_increments_patch(self):
        self.assertEqual(version_bump.bump_version("0.0.0"), "0.0.1")
        self.assertEqual(version_bump.bump_version("1.4.2"), "1.4.3")

    def test_carries_patch_into_minor_at_nine(self):
        self.assertEqual(version_bump.bump_version("0.0.9"), "0.1.0")
        self.assertEqual(version_bump.bump_version("2.7.9"), "2.8.0")

    def test_carries_minor_into_major_at_ninety_nine(self):
        self.assertEqual(version_bump.bump_version("0.99.9"), "1.0.0")
        self.assertEqual(version_bump.bump_version("3.99.9"), "4.0.0")

    def test_ten_commits_move_zero_zero_zero_to_zero_one_zero(self):
        version = "0.0.0"
        for _ in range(10):
            version = version_bump.bump_version(version)
        self.assertEqual(version, "0.1.0")

    def test_rejects_malformed_versions(self):
        for bad in ("1.0", "1.0.0.0", "v1.0.0", "", "1.0.x"):
            with self.subTest(bad=bad):
                with self.assertRaises(version_bump.VersionError):
                    version_bump.parse_version(bad)


class SyncTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        (self.root / "VERSION").write_text("0.0.0\n", encoding="utf-8")
        (self.root / "package.json").write_text(
            json.dumps({"name": "renv", "version": "0.0.0"}, indent=2) + "\n",
            encoding="utf-8",
        )
        (self.root / "package-lock.json").write_text(
            json.dumps(
                {"name": "renv", "version": "0.0.0", "packages": {"": {"version": "0.0.0"}}},
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )

    def tearDown(self):
        self.tmp.cleanup()

    def test_sync_mirrors_every_record(self):
        changed = version_bump.sync_mirrors(self.root, "0.1.0")
        self.assertEqual(len(changed), 2)
        self.assertEqual(json.loads((self.root / "package.json").read_text())["version"], "0.1.0")
        lock = json.loads((self.root / "package-lock.json").read_text())
        self.assertEqual(lock["version"], "0.1.0")
        self.assertEqual(lock["packages"][""]["version"], "0.1.0")

    def test_mismatches_are_reported(self):
        problems = version_bump.mismatches(self.root)
        self.assertEqual(problems, [])

        (self.root / "package.json").write_text(
            json.dumps({"version": "9.9.9"}) + "\n", encoding="utf-8"
        )
        problems = version_bump.mismatches(self.root)
        self.assertTrue(any("package.json" in problem for problem in problems))


if __name__ == "__main__":
    unittest.main()
