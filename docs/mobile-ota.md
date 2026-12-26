# Automatic mobile updates

After a PR merges into `claude/elegant-knuth-eur0b8`, the live CI run checks the entire push.
A successful check job can start a separate production EAS Update job. PR runs, direct pushes,
forced updates, branch creation and the main mirror never publish.

## One-time setup

On the Mac with the live `apps/mobile/amplify_outputs.json`, confirm the file belongs to the
live Amplify branch. Sign in to GitHub CLI with repository secret management access.
Create an [Expo access token](https://expo.dev/accounts/ralexand56/settings/access-tokens)
for an identity with update access to this project. From the repo root run

```sh
bash scripts/setup-ota-secrets.sh
```

Paste the token into GitHub CLI's private prompt. The helper sets or replaces two Actions
repository secrets, `EXPO_TOKEN` and `AMPLIFY_OUTPUTS_JSON`. The latter is compact JSON, not
a path or base64 string. Re-sync it when production outputs change. The code validates
required fields but cannot distinguish a configured sandbox from production. Only use
the client configuration. Never include server credentials. Keep the shopping variables
in the EAS production environment as described in CLAUDE.md.

## What ships

- JS/TS under apps/mobile/src and packages/{core,data}/src, plus packages/messages
  translations and index.ts, qualify. Test files, docs, video and web-only changes don't trigger releases.
- Any unrecognized path, including native code, icons, other assets, lockfiles, manifests,
  deployment scripts, backend or workflow changes, skips the entire push. Review mixed
  changes manually. The workflow setup PR itself does not release a bundle.
- Both platforms use the production channel and environment. Expo runtime fingerprints
  restrict delivery to matching builds. A successful upload does not prove any installed
  device has that runtime. Native changes still require a separate EAS Build.
- Review the live commit's CI summary and publish job in GitHub Actions. Missing credentials
  or incomplete outputs fail the job. After fixing setup, rerun failed jobs on the eligible
  live push. Publishing is serialized. Old jobs skip if newer mobile or unknown changes
  are on live. Avoid rerunning successful updates as that can publish the same code twice.
- If a regression ships, revert the affected source through a new PR. The same checks
  apply. For an urgent rollback use Expo's update dashboard for the affected runtime.
