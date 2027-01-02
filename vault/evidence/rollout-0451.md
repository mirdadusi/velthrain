---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Alpha feedback patch 0.45.1

2 January 2027 · [Release checks](../design/release-checks.md#alpha-patch-0451) · [Previous release](rollout-0450.md) · [Tester route](../../mobile/play/closed-test-feedback.md)

The owner authorized a bug fix release for the hosted game and existing Google Play closed Alpha. The patch incorporates [mobile entry](phase-14.md), [crowded scenes and Crypt work](phase-15.md), [delivery measurements](phase-16.md) and [character selection, cloak and movement fixes](phase-17.md). Local replay showed a shorter stationary interval during delayed updates. The original cause of the public network delay remains unknown. Physical device timings and full endurance are outstanding. Keep the 200-seat limit.

## Web

The [hosted game](https://relax.inspaired.tech/velthrain/) runs [40e9315](https://github.com/mirdadusi/velthrain/commit/40e93152174fd836ee7132ec186096dc3796efed) with entry `DAZn-Qkc`. Check Settings after fully closing and reopening online. Keep existing browser storage.

The production build matched its receipt before deployment. All 1,912 local tests passed. The 11 upgrade and rollback cases passed with the published 0.45.0 baseline included. Chrome and WebKit passed the browser upgrade, accessibility, diagnostics and character checks on the frozen build. No GitHub Actions run appeared for the push.

The private run confirmed version and capacity with the existing 200-seat configuration. On 2 January 2027 the service stopped at 10:31:22.896 UTC and answered the new health and availability checks by 10:31:25.488. One connection remained at shutdown. The host checkpointed active characters and closed connections. A returning player may need to sign in again. The old and new loaders verified one protected world. Keep the prior program and backup on the host. For recovery after new writes use [latest-state recovery](../design/realm-ops.md#stage-a-recovery-copy).

All 646 runtime files matched SHA-256 checks. The public home page, entry script, worker and privacy page matched byte for byte. Public diagnostics remained available. Three successive private samples showed ready, 99–100% speed, zero players, no skipped deliveries and no alerts. No rollback. The existing VPS had over 31 GiB free. The rollout reused included capacity without changing the proxy, quotas or service configuration.

## Android

The existing closed Alpha listed 4500 as published. The signed upload for `tech.inspaired.velthrain` is 4501 with SHA-256 `efad0acb66dc54b504b51286f283850d05834bdad22f43613f31d983de473590`. The upload certificate matched 4500. Strict verification and bundletool validation passed. See the [release notes](../../mobile/play/README.md#android-0451-4501-closed-test-notes). The hosted game and installed Android version update independently.

On 2 January 2027 at about 10:32 UTC Play Console confirmed one change sent for review, the full release of 4501 to the existing closed Alpha. Managed publishing was off. The tester lists, countries and other tracks stayed unchanged. Play reported API 26+, target 36, no lost phone or tablet models and one warning about a missing deobfuscation file. The build uses D8 without obfuscation. Only en-US was configured. Review and distribution are separate from an observed upgrade on a physical device.
