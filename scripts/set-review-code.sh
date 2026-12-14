#!/usr/bin/env bash
# Creates (once) and sets the sign-in code of the app-store review account.
# Reviewers sign in with play-review@mygiftlockers.com + a 6-digit code; the app sends
# "Mgl-review-<code>" as the Cognito password (see apps/mobile/src/lib/auth.ts).
# Run it yourself in Terminal; it asks for the code without showing it. Never commit the code.
set -euo pipefail
POOL=us-east-1_XwuAv1Pia
EMAIL=play-review@mygiftlockers.com
read -rsp "6-digit review code: " CODE; echo
[[ "$CODE" =~ ^[0-9]{6}$ ]] || { echo "The code must be exactly 6 digits."; exit 1; }
if ! aws cognito-idp admin-get-user --user-pool-id "$POOL" --username "$EMAIL" >/dev/null 2>&1; then
  aws cognito-idp admin-create-user --user-pool-id "$POOL" --username "$EMAIL" \
    --user-attributes Name=email,Value="$EMAIL" Name=email_verified,Value=true Name=name,Value="App Review" \
    --message-action SUPPRESS >/dev/null
  echo "Created $EMAIL"
fi
aws cognito-idp admin-set-user-password --user-pool-id "$POOL" --username "$EMAIL" --password "Mgl-review-$CODE" --permanent
echo "Review code set for $EMAIL"
