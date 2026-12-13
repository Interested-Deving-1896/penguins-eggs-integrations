#!/usr/bin/env bash
# Safe-by-default Git repository mirror to IPFS.
# Usage: ipfs-mirror.sh [--publish] [--pin] [repo-url]
# Without --publish this performs validation and a local Git mirror only.
set -euo pipefail

DEFAULT_REPO="https://github.com/Interested-Deving-1896/penguins-eggs.git"
PUBLISH=0
PIN=0
REPO_URL="$DEFAULT_REPO"
REPO_SET=0
for arg in "$@"; do
  case "$arg" in
    --publish) PUBLISH=1 ;;
    --pin) PIN=1 ;;
    --*) echo "Unknown option: $arg" >&2; exit 2 ;;
    *) if [ "$REPO_SET" -eq 1 ]; then echo "Only one repository URL may be supplied" >&2; exit 2; fi; REPO_URL="$arg"; REPO_SET=1 ;;
  esac
done
if [ "$PIN" -eq 1 ] && [ "$PUBLISH" -ne 1 ]; then
  echo "--pin requires explicit --publish" >&2; exit 2
fi
if ! command -v git >/dev/null 2>&1; then echo "Error: git not found" >&2; exit 1; fi
if ! [[ "$REPO_URL" =~ ^https://[A-Za-z0-9._:-]+(/[A-Za-z0-9._~/-]*)?([.]git)?$ ]]; then
  echo "Error: repository URL must be a simple HTTPS URL without credentials, query, or fragment" >&2; exit 2
fi
REPO_NAME="$(basename "$REPO_URL" .git)"
if ! [[ "$REPO_NAME" =~ ^[A-Za-z0-9._-]+$ ]]; then echo "Error: invalid repository name" >&2; exit 2; fi
WORK_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/ipfs-mirror.XXXXXX")"
trap 'rm -rf "$WORK_ROOT"' EXIT
MIRROR_DIR="$WORK_ROOT/repository.git"

echo "Creating local mirror of $REPO_URL"
git clone --mirror -- "$REPO_URL" "$MIRROR_DIR"
if [ "$PUBLISH" -ne 1 ]; then
  echo "Dry run complete. No IPFS daemon contacted and no content published."
  exit 0
fi
if ! command -v ipfs >/dev/null 2>&1; then echo "Error: ipfs not found" >&2; exit 1; fi
if ! ipfs id >/dev/null 2>&1; then echo "Error: IPFS daemon not running" >&2; exit 1; fi
PIN_FLAG="--pin=false"
if [ "$PIN" -eq 1 ]; then PIN_FLAG="--pin=true"; fi
CID="$(ipfs add -r -Q "$PIN_FLAG" "$MIRROR_DIR")"
if [ -z "$CID" ]; then echo "Error: IPFS returned an empty CID" >&2; exit 1; fi
printf 'Published repository: %s\nCID: %s\nGateway: https://ipfs.io/ipfs/%s\n' "$REPO_URL" "$CID" "$CID"
