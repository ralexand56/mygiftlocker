#!/usr/bin/env bash
# Copies the app's shopping tags (apps/mobile/.env.local) to the EAS "production" environment, so cloud builds
# (eas build) and updates (eas update --environment production) use them. Run again after .env.local changes.
# Values are never printed. amplify_outputs.json isn't a variable (EAS caps files at 4 KB): .easignore lets
# eas build upload the Mac's copy with the code.
set -euo pipefail
APP="$(cd "$(dirname "$0")/.." && pwd)/apps/mobile"
cd "$APP"
EAS="npx -y eas-cli@latest"
for NAME in EXPO_PUBLIC_AMAZON_TAG EXPO_PUBLIC_SOVRN_KEY; do
  VALUE="$(grep -E "^${NAME}=" .env.local 2>/dev/null | head -1 | cut -d= -f2- || true)"
  if [[ -z "$VALUE" ]]; then echo "$NAME: not in .env.local, skipped"; continue; fi
  # EXPO_PUBLIC_ values are built into the app, so they're not secret; "sensitive" just keeps them off logs.
  $EAS env:create --name "$NAME" --value "$VALUE" --environment production \
    --visibility sensitive --force --non-interactive >/dev/null
  echo "$NAME: uploaded"
done
