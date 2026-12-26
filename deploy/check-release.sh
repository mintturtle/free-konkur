#!/usr/bin/env bash
set -euo pipefail
{
  printf 'check %s %s\n' "$GITHUB_SHA" "$(sha256sum "$1" | cut -d' ' -f1)"
  cat "$1"
} | python3 -B -c 'from pathlib import Path; import sys; from deploy.receive import receive; receive(Path.cwd(), sys.stdin.buffer)'
