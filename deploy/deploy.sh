#!/usr/bin/env bash
#
# Deploys one commit of this site, and puts the last one back if the new one
# does not build, or does not come up healthy (RULES Q6).
#
#   deploy/deploy.sh <commit>
#
# Run on the server by .github/workflows/deploy.yml, after the checks have
# passed. The same script is in vokve-crm and vokve-frontend; APP, URL and the
# folder come from the workflow.
#
# -E: a failure inside `build` must reach the rollback, not just end the script.
set -Eeuo pipefail

TARGET="${1:?usage: deploy/deploy.sh <commit>}"
APP="${APP_NAME:?APP_NAME is the pm2 process}"
HEALTH="${HEALTH_URL:?HEALTH_URL is a page that answers 200}"
TRIES="${HEALTH_TRIES:-20}"

cd "${VOKVE_DIR:-$(dirname "$0")/..}"
PREVIOUS="$(git rev-parse HEAD)"

say() { echo "[deploy] $*"; }

build() {
  git reset --hard "$1"
  npm ci
  npm run build
}

# Any page or redirect counts; a server error or no answer does not. Asked as
# nginx asks, or the panel sends a plain request on to https — and one refused
# for its host name is still a site that is up.
answers() {
  local code
  code="$(curl --silent --max-time 10 --output /dev/null --write-out '%{http_code}' --header 'x-forwarded-proto: https' "$HEALTH" || true)"
  [ "${code:-0}" -ge 200 ] && [ "$code" -lt 500 ]
}

# Three good answers in a row: one that starts, answers once and crashes on
# its first real page is not healthy.
healthy() {
  local good=0
  for _ in $(seq 1 "$TRIES"); do
    if answers; then
      good=$((good + 1))
      if [ "$good" -ge 3 ]; then return 0; fi
    else
      good=0
    fi
    sleep 2
  done
  return 1
}

# The build that was live, kept whole: putting it back is a rename, not
# another few minutes of building while the site is down.
keep_last() {
  rm -rf .next.last
  if [ -d .next ]; then
    mkdir .next.last
    # Without the build cache: hundreds of megabytes that no page is served from.
    find .next -mindepth 1 -maxdepth 1 ! -name cache -exec cp -a {} .next.last/ \;
  fi
}

roll_back() {
  trap - ERR
  say "putting back $PREVIOUS"
  git reset --hard "$PREVIOUS"
  npm ci
  if [ -d .next.last ]; then
    rm -rf .next
    mv .next.last .next
  else
    npm run build
  fi
  pm2 reload "$APP" --update-env
  if healthy; then
    say "rolled back: $PREVIOUS is live again, $TARGET is not"
  else
    say "THE ROLLBACK IS NOT HEALTHY EITHER — look at it now: pm2 logs $APP"
  fi
  exit 1
}

# In a function, so bash has read all of it before `git reset` can change
# this file under it.
main() {
  trap 'say "failed at line $LINENO"; roll_back' ERR
  say "deploying $TARGET over $PREVIOUS"
  keep_last
  build "$TARGET"
  pm2 reload "$APP" --update-env
  if ! healthy; then
    say "$TARGET did not come up healthy"
    roll_back
  fi
  rm -rf .next.last
  say "$TARGET is live"
  exit 0
}
main
