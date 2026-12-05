#!/bin/sh
# Activate the committed git hooks for this clone.
set -eu

root=$(git rev-parse --show-toplevel)
chmod +x "$root/.githooks/pre-commit"
git -C "$root" config core.hooksPath .githooks
echo "hooks enabled: core.hooksPath=.githooks"
