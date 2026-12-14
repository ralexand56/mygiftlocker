#!/usr/bin/env bash
# Builds the signed Android App Bundle (.aab) for Google Play. Run by the owner in Terminal (it reads the
# upload key password from the macOS Keychain, so it never appears on screen or in a file).
# Bump expo.android.versionCode in apps/mobile/app.json before every upload.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/apps/mobile"
KEY="$HOME/.mgl-keys/mygiftlockers-upload.jks"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"

[[ -f "$KEY" ]] || { echo "No upload key at $KEY. Run scripts/make-upload-key.sh first."; exit 1; }
OUT="$APP/amplify_outputs.json"
if [[ ! -s "$OUT" ]] || [[ "$(tr -d '[:space:]' < "$OUT")" == "{}" ]]; then
  echo "apps/mobile/amplify_outputs.json is missing or demo-only ({}); the release would run on demo data."; exit 1
fi

PW="$(security find-generic-password -a "$USER" -s mgl-android-upload -w)" || { echo "Couldn't read the password from Keychain."; exit 1; }
export ORG_GRADLE_PROJECT_MGL_UPLOAD_STORE_FILE="$KEY"
export ORG_GRADLE_PROJECT_MGL_UPLOAD_KEY_ALIAS="upload"
export ORG_GRADLE_PROJECT_MGL_UPLOAD_STORE_PASSWORD="$PW"
unset PW

cd "$APP"
npx expo prebuild --platform android --clean --no-install
cd android
# lintVital* (release lint) can take 30+ minutes on a 16 GB Mac; we skip it.
./gradlew --quiet bundleRelease -x lintVitalAnalyzeRelease -x lintVitalReportRelease -x lintVitalRelease
AAB="$APP/android/app/build/outputs/bundle/release/app-release.aab"
"$JAVA_HOME/bin/jarsigner" -verify "$AAB" >/dev/null && echo "Signed bundle: $AAB"
"$JAVA_HOME/bin/keytool" -printcert -jarfile "$AAB" | grep -E "Owner|SHA256:" | head -2
