#!/usr/bin/env bash
set -euo pipefail

cd /opt/free-konkur
revision=${1:?missing revision}
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
previous=$(cat deployed-revision 2>/dev/null || true)
release="releases/$revision"

export FREEKONKUR_IMAGE="free-konkur:$revision"
if ! docker image inspect "$FREEKONKUR_IMAGE" >/dev/null 2>&1; then
  docker build --file "$release/deploy/Dockerfile.runtime" --tag "$FREEKONKUR_IMAGE" "$release"
fi

compose() {
  docker compose --project-name free-konkur --env-file /opt/free-konkur/production.env \
    --file "$1/compose.production.yaml" "${@:2}"
}

compose "$release" up -d --wait --wait-timeout 90 db
compose "$release" run --rm --no-deps seed

healthy() {
  local attempt service
  for service in api web; do
    [[ $(docker inspect -f '{{.State.Running}} {{.Config.Image}}' "free-konkur-$service-1") == "true $FREEKONKUR_IMAGE" ]] || return 1
  done
  for attempt in {1..30}; do
    if curl -fsS --max-time 3 http://127.0.0.1:13000/ >/dev/null &&
      curl -fsS --max-time 3 'http://127.0.0.1:13000/v1/questions?year=1405' |
        python3 -c 'import json, sys; sys.exit(not json.load(sys.stdin)["total"] > 0)'; then
      return 0
    fi
    sleep 2
  done
  return 1
}

if ! compose "$release" up -d --no-deps api web || ! healthy; then
  if [[ -n "$previous" ]]; then
    export FREEKONKUR_IMAGE="free-konkur:$previous"
    compose "releases/$previous" up -d --no-deps api web
    healthy || echo "Rollback health check failed" >&2
  fi
  exit 1
fi

printf '%s\n' "$revision" > deployed-revision.tmp
mv deployed-revision.tmp deployed-revision

# Preserve the preceding image and source for rollback.
for old_release in releases/*; do
  old_revision=${old_release##*/}
  if [[ "$old_revision" =~ ^[0-9a-f]{40}$ && "$old_revision" != "$revision" && "$old_revision" != "$previous" ]]; then
    docker image rm "free-konkur:$old_revision" || true
    rm -rf -- "$old_release"
  fi
done
