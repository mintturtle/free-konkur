#!/usr/bin/env bash
# Installed by the operator, outside the application checkout.
set -euo pipefail
cd /opt/free-konkur
IFS= read -rt 10 expected
[[ "$expected" =~ ^[0-9a-f]{40}$ ]] || exit 1
production=$(git -C repo ls-remote --exit-code origin refs/heads/production | cut -f1)
if [[ "$production" != "$expected" ]]; then
  echo "Requested commit does not match production." >&2
  exit 1
fi

echo "Starting deployment of $expected"
systemctl start free-konkur-deploy.service
[[ $(cat deployed-revision) == "$expected" ]]
for service in api web; do
  container="free-konkur-$service-1"
  [[ $(docker inspect -f '{{.State.Running}} {{.Config.Image}}' "$container") == "true free-konkur:$expected" ]]
done
curl -fsS --max-time 10 http://127.0.0.1:13000/ >/dev/null
curl -fsS --max-time 10 'http://127.0.0.1:13000/v1/questions?year=1405' |
  python3 -c 'import json, sys; sys.exit(not json.load(sys.stdin)["total"] > 0)'
echo "Verified web and API at $expected"
