import { execFileSync } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Only known runtime source is eligible. Unknown files veto the entire push.
export function classify(paths) {
  let result = "unrelated";
  for (const path of paths) {
    if (/^(docs\/|apps\/web\/|video\/)|^[^/]+\.md$/.test(path)) continue;
    if (/^(apps\/mobile|packages\/(core|data))\/src\/.+\.[jt]sx?$/.test(path)) {
      if (!/(^|\/)__tests__\/|\.(test|spec|d)\.[jt]sx?$/.test(path)) result = "eligible";
    } else if (/^apps\/mobile\/src\/.+\.(png|jpe?g|webp|gif|avif)$/i.test(path)) {
      result = "eligible";
    } else if (/^packages\/messages\/(index\.ts|[a-z-]+\.json)$/.test(path)) {
      result = "eligible";
    } else return "review";
  }
  return result;
}

function changes(base, head) {
  if (!base || /^0+$/.test(base)) return "review";
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  git("merge-base", "--is-ancestor", base, head);
  // Include both sides of renames and handle filenames containing newlines.
  return classify(git("diff", "--no-renames", "--name-only", "-z", base, head, "--").split("\0").filter(Boolean));
}

export function validateOutputs(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error("Missing or invalid AMPLIFY_OUTPUTS_JSON"); }
  const fields = [data?.auth?.user_pool_id, data?.auth?.user_pool_client_id, data?.auth?.aws_region,
    data?.data?.url, data?.data?.aws_region, data?.storage?.bucket_name];
  if (!fields.every(v => typeof v === "string" && v.trim()) || !data.data.url.startsWith("https://")) {
    throw new Error("Expected live Amplify auth, GraphQL and storage settings. Refusing demo or incomplete config.");
  }
  return JSON.stringify(data);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [, , mode, base, head] = process.argv;
  if (mode === "config") {
    const json = validateOutputs(process.env.AMPLIFY_OUTPUTS_JSON);
    writeFileSync("apps/mobile/amplify_outputs.json", json, { flag: "wx", mode: 0o600 });
  } else if (mode === "push" || mode === "fresh") {
    const result = changes(base, head);
    const publish = mode === "push" ? result === "eligible" : result === "unrelated";
    const message = mode === "push" ? "Live push" : "Subsequent changes on live";
    console.log(message, result, { publish });
    appendFileSync(process.env.GITHUB_OUTPUT, "publish=" + publish + "\n");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + " — " + result + ". " +
      (publish ? "Eligible for EAS Update." : "Skipping EAS Update. Check native or mixed changes manually.") + "\n");
  } else throw new Error("Expected push, fresh or config");
}
