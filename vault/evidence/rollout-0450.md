---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Hosted Velthrain 0.45.0

[Release identity](../requirements/DD-081-release.md) · [Rollout procedure](../design/release-checks.md) · [Phase 13 evidence](candidate-0450.md) · [Device checks](candidate-0450.md#device-route)

On 1 January 2027 at 10:09 UTC the [hosted game](https://relax.inspaired.tech/velthrain/) moved from 0.42.0 to [4639b7b](https://github.com/mirdadusi/velthrain/commit/4639b7b983de9e687d5e543d8057f3d37944e33c). Fully close the game and reopen online. Settings should show **Game 0.45.0** and revision `tVsQAa3L`. Leave app data and browser storage intact.

## Verification

- The isolated npm build matched the [frozen receipt](candidate-0450.md). All 1,893 local tests passed. The hosting checks passed 21 menu and 10 integration and retention tests after making the missing site content available to the isolated harness. There was no Actions run for this push.
- The existing [VPS](https://www.ovhcloud.com/en/vps/) had 32 GiB free, about 2.9 GiB available memory and under 9 GB outgoing since August. The update reused included capacity. No new services, quotas, paid features or hosted load test.
- The realm was ready and empty. The deployment checked for connections twice, stopped the prior service and verified one protected world with both loaders. The rollback release and checkpoint remain on the host. Retention ran in preview only. Follow [latest-state recovery](../design/realm-ops.md#stage-a-recovery-copy) after any new writes.
- The startup probe retried once before the service answered. All 644 runtime files matched local SHA-256 values. The public HTML, entry script and worker matched byte for byte. The routing, menu and service unit hashes stayed unchanged. Three successive private samples reported ready, 100% clock speed and 0 of 200 online. Public health returned 0.45.0. No rollback.
- The local 120-second rehearsal restored all 200 accounts. Replay reported a tick-budget warning with a 176.2 ms worst tick and 272.1 ms maximum delivery. This is short synthetic server evidence. Full endurance, busy public play and physical phone or tablet timing remain open. Keep the 200-seat limit.

## Android

The signed `Velthrain-4500-upload.aab` for `tech.inspaired.velthrain` passed strict signing verification and bundle validation. The certificate matches 4200. SHA-256 is `6bc5689486a1c6020029632a3dc10a43747ec284fc64889db7702dbc0e101bc2`.

On 1 January 2027 at approximately 14:23 UTC Play Console accepted build 4500 for the existing [closed Alpha](../../mobile/play/README.md). The latest uploaded bundle before this was 4200. The submission contained exactly one change, the full release to that existing track. Tester lists, enrollment, the two countries, internal testing and production stayed unchanged. Only en-US release notes were configured.

The console recognized API 26+ and target 36. It reported no lost phone or tablet models. The one warning concerned the missing deobfuscation file. The [build](../../mobile/android/build.sh) uses D8 without obfuscation. Publishing overview showed the change under review with automated checks in progress and managed publishing off.

By 14:34 UTC the quick-check countdown had cleared. Publishing overview showed only the 4500 Alpha release under review and no action required. This records submission only. Verify distribution and a [real upgrade](../../mobile/play/closed-test-feedback.md) separately. Existing launchers receive the hosted game independently.

The [Phase 14 measurements](https://github.com/mirdadusi/velthrain/blob/codex/phase-14/vault/evidence/phase-14.md) cover a separate development build. Keep the release revision above for the Alpha comparison.
