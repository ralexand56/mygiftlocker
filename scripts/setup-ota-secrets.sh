#!/usr/bin/env bash
# Run once from a production-configured checkout. gh prompts privately for the Expo token.
set -euo pipefail
cd "$(dirname "$0")/.."
repo=ralexand56/mygiftlocker
gh auth status --hostname github.com >/dev/null
node --input-type=module -e '
  import { readFileSync } from "node:fs";
  import { validateOutputs } from "./scripts/ota.mjs";
  const data = validateOutputs(readFileSync("apps/mobile/amplify_outputs.json", "utf8"));
  if (Buffer.byteLength(data) > 48 * 1024) throw new Error("Amplify config exceeds the GitHub secret size limit");
'
gh secret set EXPO_TOKEN --repo "$repo"
node --input-type=module -e '
  import { readFileSync } from "node:fs";
  import { validateOutputs } from "./scripts/ota.mjs";
  process.stdout.write(validateOutputs(readFileSync("apps/mobile/amplify_outputs.json", "utf8")));
' | gh secret set AMPLIFY_OUTPUTS_JSON --repo "$repo"
