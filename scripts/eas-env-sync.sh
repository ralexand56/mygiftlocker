#!/usr/bin/env bash
# Copies the app's build settings to the EAS "production" environment, so cloud builds (eas build) and
# over-the-air updates (eas update --environment production) use the live backend and the shopping tags.
# Run again after amplify_outputs.json or apps/mobile/.env.local changes. Values are never printed.
set -euo pipefail
APP="$(cd "$(dirname "$0")/.." && pwd)/apps/mobile"
cd "$APP"
OUT="amplify_outputs.json"
if [[ ! -s "$OUT" ]] || [[ "$(tr -d '[:space:]' < "$OUT")" == "{}" ]]; then
  echo "apps/mobile/amplify_outputs.json is missing or demo-only ({}). See CLAUDE.md for how to create it."; exit 1
fi
EAS="npx -y eas-cli@latest"
$EAS env:create --name AMPLIFY_OUTPUTS --type file --value "$OUT" --environment production \
  --visibility sensitive --force --non-interactive >/dev/null
echo "AMPLIFY_OUTPUTS: uploaded"
for NAME in EXPO_PUBLIC_AMAZON_TAG EXPO_PUBLIC_SOVRN_KEY; do
  VALUE="$(grep -E "^${NAME}=" .env.local 2>/dev/null | head -1 | cut -d= -f2- || true)"
  if [[ -z "$VALUE" ]]; then echo "$NAME: not in .env.local, skipped"; continue; fi
  # EXPO_PUBLIC_ values are built into the app, so they're not secret; "sensitive" just keeps them off logs.
  $EAS env:create --name "$NAME" --value "$VALUE" --environment production \
    --visibility sensitive --force --non-interactive >/dev/null
  echo "$NAME: uploaded"
done
