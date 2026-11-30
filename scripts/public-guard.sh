#!/usr/bin/env bash
# Public-repo guard: fail if hosted/paid server code, billing, migrations,
# .env files, wrangler config, or similar hosted paths land in this PUBLIC repo.
#
# Usage: scripts/public-guard.sh [<base-ref>]
#   no arg    : check the current tree (git ls-files + file contents)
#   base-ref  : also check every path ADDED/CHANGED in base-ref..HEAD
#               (catches a file added and later deleted inside a PR).
#               .env.example is allowed only if that path already exists on base-ref.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

BASE="${1:-}"

# Paths that belong only in the private hosted repo (ERE, matched with bash =~).
FORBIDDEN_PATTERNS=(
  '(^|/)src/hosted/'
  '(^|/)hosted/'
  '(^|/)src/billing/'
  '(^|/)billing/'
  '(^|/)migrations(-mysql)?/'
  '(^|/)wrangler\.[^/]+$'
  '(^|/)app\.cjs$'
  '(^|/)Dockerfile\.hosted$'
  '(^|/)site/'
  '(^|/)docs/hosted-'
  '(^|/)docs/hosting\.md$'
  '(^|/)docs/OWNER-CHECKLIST\.md$'
  '(^|/)docs/.*(runbook|deploy|cpanel|owner)[^/]*$'
  '(^|/)LAUNCHGUIDE\.md$'
  '(^|/)scripts/(build-cpanel-bundle|paypal-create-plans)'
  '(^|/)test/hosted-'
  '(^|/)\.dev\.vars(\..*)?$'
  '(^|/)src/.*(billing|tiers|metering|store|oauth|admin-cli|paypal|stripe|whop)[^/]*\.(ts|js|mjs|cjs)$'
  '\.(pem|key|p12|sqlite|sqlite3|db|sql)$'
)

# Content markers of hosted/paid logic or infrastructure.
MARKERS=(
  'registerHostedTools' 'createApp\(' 'PAID_TIERS' 'TIER_ORDER' 'monthlyCalls' 'incrementUsage' 'accountUsage'
  'agencyOnly' 'whiteLabelReports' 'renderReportPdf' 'runAeoCheck' 'runLlmsCheck' 'GoogleClient'
  'PAYPAL_CLIENT_SECRET' 'PAYPAL_WEBHOOK_ID' 'STRIPE_SECRET_KEY' 'WHOP_API_KEY' 'WHOP_WEBHOOK_SECRET'
  'GOOGLE_CLIENT_SECRET' 'TOKEN_ENCRYPTION_KEY' 'ADMIN_TOKEN' 'MYSQL_PASSWORD' 'SIGNUP_PER_IP_PER_HOUR'
  'NOWPAYMENTS_' 'TURNSTILE_SECRET' 'HCAPTCHA_SECRET'
  '85\.187\.128\.22' 'supercp\.com' 'host\.com\.pk' 'public_html' 'Setup Node\.js App' 'paypal\.me/'
)
# Files allowed to mention markers (this guard itself and its config/workflow).
MARKER_EXEMPT='^(scripts/public-guard\.sh|scripts/check-pack-allowlist\.mjs|\.gitleaks\.toml|\.github/workflows/public-guard\.yml|\.github/pack-allowlist\.txt)$'

env_example_allowed() {
  local p="$1"
  # Allowed only when a comparison base was given and already contains the file.
  if [ -n "$BASE" ] && git cat-file -e "$BASE:$p" 2>/dev/null; then
    return 0
  fi
  return 1
}

path_forbidden() {
  local p="$1"
  if [[ "$p" == ".env.example" || "$p" == */.env.example ]]; then
    if env_example_allowed "$p"; then
      return 1
    fi
    return 0
  fi
  if [[ "$p" =~ (^|/)\.env($|\..*)$ ]]; then
    return 0
  fi
  local pat
  for pat in "${FORBIDDEN_PATTERNS[@]}"; do
    if [[ "$p" =~ $pat ]]; then
      return 0
    fi
  done
  return 1
}

fail=0
check_paths() { # stdin: paths
  while IFS= read -r p; do
    [ -z "$p" ] && continue
    if path_forbidden "$p"; then
      echo "::error file=$p::forbidden path for the public repo (hosted/paid/ops): $p"
      fail=1
    fi
  done
}

echo "== tree paths"
check_paths < <(git ls-files)

if [ -n "$BASE" ]; then
  echo "== history paths in $BASE..HEAD"
  check_paths < <(git log --format= --name-only --diff-filter=ACMR "$BASE..HEAD" | sort -u)
fi

echo "== content markers"
pattern=$(IFS='|'; echo "${MARKERS[*]}")
while IFS= read -r f; do
  [[ "$f" =~ $MARKER_EXEMPT ]] && continue
  [ -f "$f" ] || continue
  if hits=$(grep -nE "$pattern" -- "$f" 2>/dev/null); then
    while IFS= read -r h; do
      ln=${h%%:*}
      m=$(printf '%s' "$h" | grep -oE "$pattern" | head -1)
      echo "::error file=$f,line=$ln::hosted/paid/infra marker '$m' in public repo"
      fail=1
    done <<< "$hits"
  fi
done < <(git ls-files | grep -vE '^package-lock\.json$')

if [ "$fail" -ne 0 ]; then
  echo "public-guard: FAILED. Hosted/paid code, billing, migrations, secrets, wrangler and infra details belong in the private hosted repo."
  exit 1
fi
echo "public-guard: OK"
