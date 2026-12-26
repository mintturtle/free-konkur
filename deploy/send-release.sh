#!/usr/bin/env bash
set -euo pipefail
umask 077
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
printf '%s\n' "$DEPLOY_KEY" > "$dir/key"
printf 'production %s\n' "$DEPLOY_HOST_KEY" > "$dir/known_hosts"
{
  printf '%s %s %s\n' "$1" "$GITHUB_SHA" "$(sha256sum "$2" | cut -d' ' -f1)"
  cat "$2"
} | ssh -T -i "$dir/key" -o BatchMode=yes -o IdentitiesOnly=yes \
  -o StrictHostKeyChecking=yes -o HostKeyAlias=production \
  -o UserKnownHostsFile="$dir/known_hosts" -o ConnectTimeout=20 \
  -o ServerAliveInterval=15 -o ServerAliveCountMax=8 "fk-deploy@$DEPLOY_HOST"
if [[ "$1" == deploy ]]; then
  curl -fsS --retry 3 --max-time 20 "https://$DEPLOY_HOST/" >/dev/null
  curl -fsS --retry 3 --max-time 20 "https://$DEPLOY_HOST/v1/questions?year=1405" |
    python3 -c 'import json, sys; sys.exit(not json.load(sys.stdin)["total"] > 0)'
fi
