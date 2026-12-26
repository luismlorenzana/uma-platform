#!/usr/bin/env bash
set -euo pipefail

# Puts the built game (apps/web/dist) on its site, then checks that it answers:
#   bash infra/deploy-web.sh preview <pull request> [commit]    an address of its own, gone after a week
#   bash infra/deploy-web.sh staging <commit>                   the staging address, on the dev API and the dev pack
#   LAUNCH=yes bash infra/deploy-web.sh live <commit>           the game people play: the launch workflow's alone
# The last line it prints is the address.

# shellcheck source=names.sh
source "$(dirname "${BASH_SOURCE[0]}")/names.sh"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FIREBASE="firebase-tools@15.22.4"
WHERE="${1:?preview, staging or live}"
BUILD_ID="${2:-}"
case "${WHERE}" in
  preview)
    [[ "${2:-}" =~ ^[0-9]+$ ]] || { echo "A preview is a pull request's: give its number, not '${2:-}'" >&2; exit 1; }
    CHANNEL="pr-$2"; LASTS=7d; SERVICE="$(service_of dev)"; BUILD_ID="" ;;
  staging) CHANNEL="staging"; LASTS=30d; SERVICE="$(service_of dev)" ;;
  live) only_launch; CHANNEL="live"; SERVICE="$(service_of prod)" ;;
  *) echo "It goes to preview, staging or live, not '${WHERE}'" >&2; exit 1 ;;
esac
[[ -f "${ROOT}/apps/web/dist/index.html" ]] || { echo "There's no build in apps/web/dist: pnpm build" >&2; exit 1; }

# The same site and headers everywhere, with /api on this channel's own service.
CONFIG="${ROOT}/.firebase.${WHERE}.json"
trap 'rm -f "${CONFIG}"' EXIT
node -e '
  const { readFileSync, writeFileSync } = require("node:fs"), [from, to, site, serviceId] = process.argv.slice(1), config = JSON.parse(readFileSync(from, "utf8"))
  if (config.hosting?.site !== site) throw new Error(`firebase.json is for ${config.hosting?.site}, and this game is ${site}`)
  const api = config.hosting.rewrites?.filter((r) => r.run) ?? []
  if (!api.length || config.hosting.public !== "apps/web/dist") throw new Error("firebase.json still serves the placeholder. Take the skeleton’s")
  for (const rewrite of api) rewrite.run.serviceId = serviceId
  writeFileSync(to, JSON.stringify(config))
' "${ROOT}/firebase.json" "${CONFIG}" "${SITE}" "${SERVICE}"

firebase() { (cd "${ROOT}" && pnpm dlx "${FIREBASE}" "$@" --project="${PROJECT_ID}" --config="${CONFIG}" --non-interactive); }
if [[ "${WHERE}" == live ]]; then
  firebase deploy --only "hosting:${SITE}" >&2
  URL="https://${SITE}.web.app"
else
  URL="$(firebase hosting:channel:deploy "${CHANNEL}" --only "${SITE}" --expires "${LASTS}" --json \
    | node -e 'let all = ""; process.stdin.on("data", (d) => { all += d }).on("end", () => { const { status, result, error } = JSON.parse(all.slice(all.indexOf("{"))); const url = Object.values(result ?? {})[0]?.url; if (status !== "success" || !url) { console.error(error ?? all); process.exit(1) } console.log(url) })')"
fi

ask() { curl --silent --show-error --retry 10 --retry-delay 3 "$@"; }
ask --fail "${URL}/" | grep -q "<title>${TITLE}</title>" || { echo "${URL} isn't ${TITLE}" >&2; exit 1; }
ask --head "${URL}/" | grep -qi '^cache-control: no-cache' || { echo "${URL} would be kept by the browser, so a new version would never come" >&2; exit 1; }
# A preview's API is staging's, and may not be there yet. Everywhere else it's this very build, and shut to strangers.
if [[ -n "${BUILD_ID}" ]]; then
  HEALTH="$(ask --fail "${URL}/api/health")"
  [[ "${HEALTH}" == *"\"game\":\"${GAME}\""* && "${HEALTH}" == *"\"build\":\"${BUILD_ID}\""* ]] || { echo "Another build answers behind ${URL}: ${HEALTH}" >&2; exit 1; }
  [[ "$(ask --output /dev/null --write-out '%{http_code}' "${URL}/api/save")" == 401 ]] || { echo "${URL}/api/save is open to anyone" >&2; exit 1; }
fi
echo "• ${TITLE} is on ${WHERE}" >&2
echo "${URL}"
