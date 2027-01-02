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

Candidate 0.45.1 uses entry `DAZn-Qkc`. Verify independently on [the hosted game](https://relax.inspaired.tech/velthrain/) after cutover. Check Settings after fully closing and reopening online. Keep existing browser storage.

## Android

The existing closed Alpha listed 4500 as published. The signed upload for `tech.inspaired.velthrain` is 4501 with SHA-256 `efad0acb66dc54b504b51286f283850d05834bdad22f43613f31d983de473590`. The upload certificate matched 4500. Strict verification and bundletool validation passed. See the [release notes](../../mobile/play/README.md#android-0451-4501-closed-test-notes). The hosted game and installed Android version update independently.
