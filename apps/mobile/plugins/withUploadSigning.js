// Signs Android release builds with the Play upload key, when one is configured.
// The key file and its password live outside the repo; scripts/build-android-release.sh passes them in as
// Gradle properties (MGL_UPLOAD_STORE_FILE, MGL_UPLOAD_KEY_ALIAS, MGL_UPLOAD_STORE_PASSWORD).
// Without them, release builds fall back to the debug key (fine for local testing, rejected by Play).
const { withAppBuildGradle } = require("expo/config-plugins");

const SIGNING = `
        upload {
            if (project.hasProperty('MGL_UPLOAD_STORE_FILE')) {
                storeFile file(MGL_UPLOAD_STORE_FILE)
                storePassword MGL_UPLOAD_STORE_PASSWORD
                keyAlias MGL_UPLOAD_KEY_ALIAS
                keyPassword MGL_UPLOAD_STORE_PASSWORD
            }
        }`;

module.exports = function withUploadSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes("MGL_UPLOAD_STORE_FILE")) return cfg;
    src = src.replace(/signingConfigs\s*\{/, (m) => m + SIGNING);
    src = src.replace(
      /(release\s*\{[^}]*?)signingConfig signingConfigs\.debug/,
      "$1signingConfig project.hasProperty('MGL_UPLOAD_STORE_FILE') ? signingConfigs.upload : signingConfigs.debug",
    );
    if (!src.includes("signingConfigs.upload : signingConfigs.debug")) {
      throw new Error("withUploadSigning: couldn't find the release signingConfig in app/build.gradle");
    }
    cfg.modResults.contents = src;
    return cfg;
  });
};
