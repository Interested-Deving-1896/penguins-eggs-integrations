#!/usr/bin/env bash
# Small fixture-based self-test for check-readme-render.sh.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CHECKER="${SCRIPT_DIR}/check-readme-render.sh"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

if [[ ! -x "$CHECKER" ]]; then
  echo "README renderer self-test: checker is missing or not executable" >&2
  exit 1
fi

valid="${TMP_DIR}/valid.md"
cat > "$valid" <<'README'
# Fixture README

[![Built with Ona](https://ona.com/build-with-ona.svg)](https://app.ona.com)

A short paragraph.

| Name | State |
|---|---|
| fixture | valid |

```text
literal <tag> and [brackets]
```
README

output="$(bash "$CHECKER" "$valid" 2>&1)" || {
  echo "$output" >&2
  echo "README renderer self-test: valid fixture was rejected" >&2
  exit 1
}

invalid="${TMP_DIR}/invalid.md"
cat > "$invalid" <<'README'
A fixture without a heading.

```text
unclosed fence
README

set +e
output="$(bash "$CHECKER" "$invalid" 2>&1)"
status=$?
set -e

if [[ "$status" -ne 1 ]] || [[ "$output" != *"missing H1 heading"* ]] || [[ "$output" != *"unclosed fenced code block"* ]]; then
  echo "$output" >&2
  echo "README renderer self-test: invalid fixture was not diagnosed as expected" >&2
  exit 1
fi

echo "README renderer self-test: valid and invalid fixtures passed"
