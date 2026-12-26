import test from "node:test";
import assert from "node:assert/strict";
import { classify, validateOutputs } from "./ota.mjs";

const screen = "apps/mobile/src/app/index.tsx";
test("allow mobile and shared JS, TS and translations", () => {
  for (const file of [screen, "apps/mobile/src/images/card.webp", "apps/mobile/src/lib/auth.js", "packages/core/src/events.ts",
    "packages/data/src/client.ts", "packages/messages/es.json", "packages/messages/index.ts"]) {
    assert.equal(classify([file, "README.md", "apps/web/app/page.tsx"]), "eligible");
  }
});
test("do not release unrelated or test-only changes", () => {
  assert.equal(classify([]), "unrelated");
  assert.equal(classify(["docs/notes.md", "apps/web/app/page.tsx", "packages/core/src/events.test.ts",
    "apps/mobile/src/__tests__/ui.tsx", "apps/mobile/src/global.d.ts"]), "unrelated");
});
test("native, config, dependency and unknown changes veto mixed pushes", () => {
  for (const file of ["apps/mobile/app.json", "apps/mobile/plugins/native.js", "apps/mobile/ios/App.swift",
    "apps/mobile/modules/foo/index.ts", "apps/mobile/assets/icon.png", "apps/mobile/package.json",
    "packages/core/package.json", "pnpm-lock.yaml", "amplify/backend.ts", ".github/workflows/ci.yml"]) {
    assert.equal(classify([screen, file]), "review");
    assert.equal(classify([file, screen]), "review");
  }
});
test("reject missing, demo and partial outputs without logging contents", () => {
  for (const raw of [undefined, "broken", "{}", "null", '{"auth":{}}']) assert.throws(() => validateOutputs(raw));
  const config = { auth: { user_pool_id: "pool", user_pool_client_id: "id", aws_region: "region" },
    data: { url: "https://example.invalid/graphql", aws_region: "region" }, storage: { bucket_name: "bucket" } };
  assert.deepEqual(JSON.parse(validateOutputs(JSON.stringify(config))), config);
});
