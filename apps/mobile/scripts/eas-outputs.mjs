// Runs on EAS's build servers (the eas-build-post-install hook). amplify_outputs.json is git-ignored, so the
// build gets it from the AMPLIFY_OUTPUTS file variable in the EAS "production" environment
// (scripts/eas-env-sync.sh uploads it). A store build without a backend would run on demo data: fail instead.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
const dest = new URL("../amplify_outputs.json", import.meta.url);
const src = process.env.AMPLIFY_OUTPUTS;
if (src && existsSync(src)) copyFileSync(src, dest);
const text = existsSync(dest) ? readFileSync(dest, "utf8").trim() : "";
if (!text || text === "{}") {
  console.error("No amplify_outputs.json for this build: set the AMPLIFY_OUTPUTS file variable (scripts/eas-env-sync.sh).");
  process.exit(1);
}
console.log("amplify_outputs.json is in place.");
