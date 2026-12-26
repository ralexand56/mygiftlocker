# Automatic mobile updates

After a PR merges into `claude/elegant-knuth-eur0b8`, the live CI run checks the entire push.
A successful check job can start a separate production EAS Update job. PR runs, direct pushes,
forced updates, branch creation and the main mirror never publish.

## One-time setup

The owner configures the [GitHub environment](https://github.com/ralexand56/mygiftlocker/settings/environments)
named `eas-production`. Restrict deployments to `claude/elegant-knuth-eur0b8` and set
`ralexand56` as the required reviewer. Allow self-review for owner-initiated deployments.
If required reviewers are unavailable, leave automatic publishing disabled. The job
verifies the owner approval recorded for the run and fails closed without it.

The owner supplies two environment secrets through GitHub settings, outside this repository.

- `EXPO_TOKEN` — an existing Expo token authorized to publish to this project.
- `AMPLIFY_OUTPUTS_JSON` — the contents of the live Mac's `apps/mobile/amplify_outputs.json`
  as raw JSON. Refresh when the backend configuration changes. Validation rejects demo
  or incomplete data but cannot distinguish a sandbox from production.

Keep the shopping variables in the EAS production environment. After an eligible merge,
use **Review deployments** in the live CI run to approve the phone release separately.
No PR reviewer is required by this workflow. The job summary records update group IDs and
runtime versions. No native builds or store submissions run here. Start those on the
owner's Mac only, with separate approval.

## What ships

- Bundled raster images under apps/mobile/src, JS/TS under apps/mobile/src and packages/{core,data}/src, plus packages/messages
  translations and index.ts, qualify. Test files, docs, video and web-only changes don't trigger releases.
- Any unrecognized path, including native code, icons, assets outside src, lockfiles, manifests,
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
