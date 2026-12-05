#!/bin/sh
# Renv CLI installer for macOS and Linux.
#
#   curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh
#
# Downloads the latest renv binary from GitHub Releases, verifies the
# published checksum when present, and installs it to ~/.local/bin
# (override with RENV_INSTALL_DIR).
set -eu

REPO="kingjethro999/renv"
INSTALL_DIR="${RENV_INSTALL_DIR:-$HOME/.local/bin}"

fail() {
  echo "renv install: $1" >&2
  exit 1
}

command -v curl >/dev/null 2>&1 || fail "curl is required. Install curl and try again."

os_raw=$(uname -s)
arch_raw=$(uname -m)

case "$os_raw" in
  Linux) os="linux" ;;
  Darwin) os="darwin" ;;
  *) fail "unsupported operating system: $os_raw (use install.ps1 on Windows)" ;;
esac

case "$arch_raw" in
  x86_64 | amd64) arch="amd64" ;;
  arm64 | aarch64) arch="arm64" ;;
  *) fail "unsupported architecture: $arch_raw" ;;
esac

asset="renv-${os}-${arch}"
url="https://github.com/${REPO}/releases/latest/download/${asset}"

tmp_dir=$(mktemp -d)
trap 'rm -rf "$tmp_dir"' EXIT INT TERM

echo "Downloading $asset from github.com/$REPO ..."
if ! curl -fsSL "$url" -o "$tmp_dir/$asset"; then
  fail "could not download $asset. No release binary may be published yet — see https://github.com/${REPO}/releases or build from source."
fi

if curl -fsSL "$url.sha256" -o "$tmp_dir/$asset.sha256" 2>/dev/null; then
  expected=$(awk '{print $1}' "$tmp_dir/$asset.sha256")
  if command -v sha256sum >/dev/null 2>&1; then
    actual=$(sha256sum "$tmp_dir/$asset" | awk '{print $1}')
  else
    actual=$(shasum -a 256 "$tmp_dir/$asset" | awk '{print $1}')
  fi
  [ "$expected" = "$actual" ] || fail "checksum mismatch (expected $expected, got $actual). Aborting."
  echo "Checksum verified."
fi

mkdir -p "$INSTALL_DIR"
mv "$tmp_dir/$asset" "$INSTALL_DIR/renv"
chmod +x "$INSTALL_DIR/renv"

case ":$PATH:" in
  *":$INSTALL_DIR:"*) ;;
  *)
    echo ""
    echo "$INSTALL_DIR is not on your PATH. Add it:"
    case "${SHELL:-}" in
      *zsh*) echo '  echo '\''export PATH="$HOME/.local/bin:$PATH"'\'' >> ~/.zshrc && source ~/.zshrc' ;;
      *fish*) echo '  fish_add_path ~/.local/bin' ;;
      *) echo '  echo '\''export PATH="$HOME/.local/bin:$PATH"'\'' >> ~/.bashrc && source ~/.bashrc' ;;
    esac
    ;;
esac

"$INSTALL_DIR/renv" --version >/dev/null 2>&1 && echo "" && echo "renv installed to $INSTALL_DIR/renv" || echo "renv installed to $INSTALL_DIR/renv"
echo "Run 'renv login' to authenticate this device."
