---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Release checks

[DD-081](../requirements/DD-081-release.md) connects a candidate to its test results and [release decision](../evidence/qualification-0372.md). The web game, the host, each native launcher and the saves have different lifetimes. A launcher can load a newer game on each visit. A solo mage stays in that browser profile or app. Accounts and invitation worlds live on the host.

```mermaid
flowchart TD
  Code[Checkout and lockfile] --> Build[Local production build]
  Build --> Receipt[Private source and dist digests]
  Receipt --> UI[Browser and launcher checks]
  Code --> Migration[Older saves on isolated hosts]
  Code --> Day[Rehearsal, two hours, one day]
  Day --> Replay[Read every journal and account restore]
  Replay --> Match[Compare observed source and frozen candidate]
  Receipt --> Match
  Match --> Decision[Record a separate decision for each channel]
  UI --> Decision
  Migration --> Decision
  Devices[Physical tests and tester feedback] --> Decision
  Review[Rights, privacy and store review] --> Decision
```

## Freeze once and check often

Use a quiet checkout, the installed dependencies and a trusted local Git history. Verify free space and the [zero-cost conditions](../workflow.md#zero-additional-cost). From the repository root run the following.

```sh
git rev-parse HEAD
npm run release:freeze
npm run release:check
npm run guide:check
npm run check:vault
npm run check:i18n
npm run test:bdd
npm test
npm run test:upgrade
node tests/accessibility-browser.mjs
node tests/diagnostics-browser.mjs
node tools/package.mjs --check-clients
```

The [release tool](../../tools/release-check.mjs) compares the source before and after the normal npm build, checks package and lock versions, and locates the version and entry module in the generated HTML. It atomically replaces a private receipt in `test-results/candidate.json` only after a successful build. Stop on any command failure. A failed freeze can leave the earlier receipt in place.

One SHA-256 digest covers the two package manifests, server and page entry points, Vite configuration and the files under `src`, `public`, `tests` and `tools`. A second covers the full `dist` tree. Names and byte lengths precede file bytes in a stable traversal. Links and special files fail the check. Finder metadata is skipped. Vault notes, Git history, local dependencies, mobile projects and test output are outside those two digests. Record Git revision and native archive identity separately. Verify installed dependencies independently. These local checks detect accidental drift. Anyone with write access could change both a file and its receipt.

A check compares both digests, the version, entry and Node runtime. Repeat after any command that rebuilds. On mismatch, identify the change, freeze again and repeat affected checks. The browser build has its own identity even when a server-only change leaves every browser file identical.

## Rehearse switching versions

The [recovery drill](../../tests/recovery-drill.test.js) needs the pinned Git objects for 0.35.0, 0.36.0, 0.37.1, 0.37.2, 0.37.3, 0.37.4, 0.37.5, 0.38.0, 0.41.0, 0.42.0, 0.45.0 and 0.45.1. A shallow checkout can still run the normal current-version crash test. Treat unavailable baselines as missing coverage.

For the [browser rehearsal](../../tests/release-browser.mjs), use the exact trusted source recorded in the [0.42.0 rollout](../evidence/world-0420.md#hosted-update), the [0.37.3 rollout](../evidence/graphics-0373.md#hosted-update), the [0.37.2 rollout](../evidence/qualification-0372.md#hosted-update-for-closed-testers) or the [0.36.0 rollout](../evidence/reliability-0360.md#live-rollout). The script executes that checkout's game and host. Never supply an untrusted build. This example reuses the installed modules and removes only its private temporary tree.

```sh
(
  set -eu
  umask 077
  old=$(mktemp -d)
  trap 'rm -rf "$old"' EXIT
  git archive dbd4e6d714d5ac375fa624dbf63e2a4c1c1ab63f | tar -xf - -C "$old"
  ln -s "$PWD/node_modules" "$old/node_modules"
  (cd "$old" && npm run build)
  node tests/release-browser.mjs "$old"
  # Repeat with WEBKIT_BIN set to an existing Playwright WebKit executable.
)
npm run release:check
```

Two production servers listen only on loopback. A local proxy switches the same browser origin under `/velthrain/` and models the proxy cache override. Explicitly activate the real worker because loopback uses HTTP. First load and save an equipped mage on the old build. Try the candidate menu, roll the route back to the old version before candidate play, then switch forward and load the old save. Check the actual module URL, cache keys, game health, seat limit and two successive private dashboard samples. The test only switches browser traffic. The separate socket drill owns migration and trading.

## Continuous observation

Use the [power and storage procedure](day-observation.md#run-locally) after short tests finish. Pass the directory printed by the supervisor to `npm run release:check -- --day DIRECTORY`. That check requires a complete sequence from the matching source and Node version. It reads each journal and measurement afresh through the [day report](../../tools/day-report.mjs). Each stage must have its own recorded run ID in order, the expected duration and non-overlapping measured times. The report reconciles receiver frames, health windows and progress after restart. A passing build check alone says nothing about endurance. A local direct WebSocket result cannot establish an encrypted public capacity.

## Decide and operate

For a working example see the [0.37.2 hosted update](../evidence/qualification-0372.md#hosted-update-for-closed-testers). The Android launcher uses a fixed shared URL. A hosted deployment for testers also updates browsers and iOS clients on that origin. Check the existing Play track independently. Keep the launcher build number separate from the game version and web revision when collecting feedback.

1. Record each platform, revision, measured limits, known failures, tester feedback, unresolved risks and authorization in a dated note. Review [mobile packaging](../guide/platforms.md#7-build-inspect-and-package), [privacy](../../public/privacy.html), [moderation](../../src/server/MODERATION.md) and [asset provenance](../../tools/asset-rights.json). An optional client can be omitted from a web archive with `--web-only`. Passing that option supplies no native evidence.
2. Before any authorized rollout, check cost coverage, current live version, disk space and healthy monitoring. Close admission, drain writes and capture a verified, protected recovery generation. Preserve the matching old program. Keep one writer for each world. Never let a rehearsal touch the live directory.
3. Stage the verified candidate privately. Match the exact build, health version and realm status. Check the [operator dashboard](realm-ops.md#alert-policy), sign-in and an older save on isolated data. Stop for a stale snapshot, failed or overdue write, wrong game, changed limit or reconciliation failure. Investigate warnings before widening access. The staging rehearsal cannot verify DNS, TLS, a reverse proxy upgrade or a physical device.
4. Before new progress, a failed cutover can return to the matching old host and its verified generation. After new writes, keep admission closed and use the [latest-state procedure](realm-ops.md#stage-a-recovery-copy). Reconcile credentials, bans, deletions, items and balances. Reverting the database to an earlier trading day can duplicate goods or restore deleted accounts.
5. When approved to open, verify the live route with a small authorized group and watch successive private samples as players return. Compare slow deliveries, disconnects, clock, progress writes, CPU, memory and disk to the [operating limits](realm-ops.md#alert-policy). Keep the 200-seat ceiling until separate public-path evidence justifies a change. Record observed version, start and stop times and any rollback. No step here publishes automatically.

## Local 0.44 rehearsal

[DD-081](../requirements/DD-081-release.md) applies to the browser preview at 4440. Keep the 0.43 snapshot separate for rollback and paired profiles. Check the game version, build identity and Android source alignment to 4400 independently of the submitted 4200 package. No native build or store action is part of this test.

See the [0.45 hosted update and signed client](../evidence/rollout-0450.md) for the later route checks and open store step.

## Local 0.45 rehearsal

For [DD-081](../requirements/DD-081-release.md), use a separate production build and receipt with the full source including untracked renderer, art compiler and world changes. Compare the source fingerprint with the working checkout. Preserve both older builds. Check the [candidate evidence](../evidence/candidate-0450.md) before considering any channel.

Supply trusted paths to the preserved 0.43 snapshot and the pre-change 0.44 tree. Run the host drill in a checkout with the pinned Git objects. Run each browser switch from the frozen build in Chrome and again with the installed WebKit launcher. Include the pinned 0.42 baseline above. Only use generated saves and temporary local hosts.

```sh
VELTHRAIN_PREVIEW_BASELINE="$OLD43" VELTHRAIN_PREVIEW_044="$OLD44" npm run test:upgrade
node tests/regional-upgrade.mjs "$OLD43"
node tests/release-browser.mjs "$OLD43"
node tests/release-browser.mjs "$OLD44"
npm run release:check
```

[Packaging](../../tools/package.mjs) copies the named [Blender launcher](../../Blender%20Workshop.command), [workspace guidance](../../AGENTS.md) and two reviewed workflow files explicitly. The [Vaultbench checks](../../tests/vault.test.js) run in that staged tree before compression so links also work away from the original checkout. Workflow definitions stay inert during packaging. The [cost guard](../../tests/cost-policy.test.js) can inspect them after extraction.

With a matching receipt, `node tools/package.mjs --web-only` packages the existing build. Recheck the extracted source and bundle against that same private receipt. Exclude stale native archives. The receipt covers the paths in [fingerprint](../../tools/release-check.mjs) and the compiled web tree. Check documentation and native sources separately.

## Alpha patch 0.45.1

Use the [published 0.45.0 build](../evidence/rollout-0450.md) at 4639b7b983de9e687d5e543d8057f3d37944e33c as the baseline for [DD-081](../requirements/DD-081-release.md). Confirm its generated entry matches the hosted revision. Run the upgrade drill and supply the trusted built checkout to the browser rehearsal in both engines. Check solo progression across a worker update and rollback, then sign in and switch online mages on disposable accounts. Freeze and verify the host and client together so the optional event age is accepted by the report reader.

Check build 4501 with the existing upload key. Keep the closed Alpha lists, regions and other tracks unchanged. Compare the pending change list with the intended single release before sending. Verify the hosted entry and privacy page independently. See the [patch record](../evidence/rollout-0451.md).

## Alpha patch 0.45.2

For [DD-081](../requirements/DD-081-release.md) build [the live 0.45.1 baseline](../evidence/rollout-0451.md) from `40e93152174fd836ee7132ec186096dc3796efed`. Verify entry `DAZn-Qkc`. Exercise the host recovery drill and the two browser rehearsals against that build. Check the [Low silhouette](hero-detail.md#low-silhouette), [adaptive recovery](adaptive-recovery.md) and [steering](walk-continuity.md#rapid-steering). Keep private recovery data on the host. Require matching release files, healthy monitoring and 200 seats before and after the switch.

Compare the signer of Android 4502 with the published 4501 upload. Inspect the pending change list and submit only the existing closed Alpha release. Keep all other tracks, lists and regions unchanged. Record hosted and Play outcomes in [the patch record](../evidence/rollout-0452.md).
