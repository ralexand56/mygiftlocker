#!/usr/bin/env bash
# Creates the Google Play upload key for My Gift Lockers (run once, by the owner, in Terminal).
# - Key file: ~/.mgl-keys/mygiftlockers-upload.jks (outside the repo; back it up somewhere safe)
# - Password: you type it here; it's saved in the macOS Keychain (item "mgl-android-upload"), never in a file.
set -euo pipefail
JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
KEYTOOL="$JAVA_HOME/bin/keytool"
DIR="$HOME/.mgl-keys"
KEY="$DIR/mygiftlockers-upload.jks"
ALIAS="upload"

if [[ ! -t 0 ]]; then echo "Run this in the Terminal app (it needs to ask for a password): cd ~/Projects/mygiftlocker && ./scripts/make-upload-key.sh"; exit 1; fi
if [[ -e "$KEY" ]]; then echo "An upload key already exists at $KEY. Not overwriting it."; exit 1; fi
read -r -s -p "Choose a password for the upload key (12+ characters): " P1; echo
read -r -s -p "Type it again: " P2; echo
[[ "$P1" == "$P2" ]] || { echo "The two passwords don't match."; exit 1; }
[[ ${#P1} -ge 12 ]] || { echo "Use at least 12 characters."; exit 1; }

mkdir -p "$DIR" && chmod 700 "$DIR"
export MGL_P="$P1"
"$KEYTOOL" -genkeypair -v -storetype PKCS12 -keystore "$KEY" -alias "$ALIAS" \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=My Gift Lockers, O=My Gift Lockers, C=US" \
  -storepass:env MGL_P >/dev/null 2>&1 || { echo "keytool failed."; exit 1; }
chmod 600 "$KEY"
security add-generic-password -U -a "$USER" -s mgl-android-upload -w "$P1"
unset P1 P2 MGL_P

echo "Upload key created: $KEY"
echo "Password saved in Keychain as \"mgl-android-upload\"."
echo "Back up the key file AND the password (e.g. your password manager). If you lose them, you'll need"
echo "Google to reset the upload key, which takes a few days."
