---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Alpha feedback patch 0.45.2

2 January 2027 · [Release checks](../design/release-checks.md#alpha-patch-0452) · [Previous release](rollout-0451.md) · [Tester route](../../mobile/play/closed-test-feedback.md)

The owner authorized a bug fix release to the existing shared web game and the Google Play closed Alpha. This branch carries [steering during delayed delivery](phase-18.md) and [tablet rendering](phase-19.md), including the [Low silhouette correction](phase-19.md#white-outline-on-the-local-mage). No change to world rules, account data, report uploads, public capacity or enrollment. The local timing test stays on the device. Physical Redmi frame pacing, sustained heat and the cause of the intermittent WebKit pause remain open. No new endurance qualification.

## Web

[Velthrain on inspaired.tech](https://relax.inspaired.tech/velthrain/) serves [24f46e5](https://github.com/mirdadusi/velthrain/commit/24f46e5c7b087da5b265fbfcea565eb00a0ec339) with entry `JgOIAn7T`. Existing Android and iOS clients can load new web assets independently of a store update. Fully close the game and reopen online. Keep browser storage and app data.

The clean 0.45.1 baseline reproduced `DAZn-Qkc` and matched all 646 live files before cutover. The original browser rehearsal rejected that version, so the accepted baseline list and pinned recovery drill now include it. The isolated production build matched its receipt before and after the checks. The local suite passed 1,919 tests, including 370 BDD scenarios. All 12 host upgrade and rollback cases passed. Chrome and WebKit passed the browser upgrade and rollback, accessibility, diagnostics, mobile startup and local profiling checks. The Low and emergency silhouette checks passed. The previous optional debug APK and simulator archives were stale. Isolated rebuilds of both passed the mobile archive checks. They were excluded from deployment. No GitHub Actions run appeared for the release push.

The existing VPS had 32 GiB free with under 9 GB outgoing on its interface. The 26 MiB compressed release reused included transfer, disk and compute. No capacity, proxy, quota or billing changes. The staged application answered privately on an isolated world. The live realm was healthy and empty at both checks before shutdown. The service stopped at 16:01:14.304 UTC on 2 January 2027 and passed the new readiness checks by 16:01:17.583 UTC. Both loaders verified the same protected world. The previous program and recovery generation remain on the host. For changes after admission follow [latest-state recovery](../design/realm-ops.md#stage-a-recovery-copy).

All 647 runtime files passed SHA-256 verification before and after activation. The public home page, entry module, worker and privacy page matched the frozen files byte for byte. Public health reported 0.45.2, 200 seats and diagnostics available. Three consecutive private samples were ready at 100% simulation speed with no warnings, skipped deliveries, failed writes or connected players. No rollback.

## Android

Play Console showed 4501 available to closed Alpha testers before the update. Verified `tech.inspaired.velthrain` code 4502 with the same upload certificate, strict signature verification and bundletool validation. Signed bundle SHA-256 `40f34e93ca82bfda458ee605ba5ead58d2b3954def19f98d3249d5bb959f3341`. See [the English release notes](../../mobile/play/README.md#android-0452-4502-closed-test-notes).

At about 16:01 UTC on 2 January 2027, Play Console accepted the submission of one change for review, the full release of 4502 to the existing closed Alpha. Managed publishing was off. The console showed automated checks in progress. Tester availability and an in-place device upgrade were unconfirmed. No changes to countries, testers, Internal or Production. Play reported API 26+, target 36, no phone or tablet models lost and a single warning about the missing deobfuscation file. This launcher uses D8 without obfuscation.
