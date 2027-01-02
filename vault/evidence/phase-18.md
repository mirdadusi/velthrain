---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 18 · Steering during a delayed update

Released in [0.45.2](rollout-0452.md). Versions below refer to the development comparison.

2 January 2027 · Local follow-up based on 7d0084a · [DD-070](../requirements/DD-070-responsiveness.md) · [Rapid steering](../design/walk-continuity.md#rapid-steering) · [Hosted 0.45.1](rollout-0451.md)

The local browser build has entry `CKkmkm__`. The hosted entry remains `DAZn-Qkc`. This follow-up changes client prediction only. The game version is identical in both builds. Use the revision in Settings to tell them apart.

## Rapid changes of direction

The [scenario](../../tests/response-steps.js) starts with 300 ms of confirmed eastward walking. During the next 1,168 ms, alternate two diagonals every 33 ms and release on sample 35. Compare the projected position immediately before and after each command at the same timestamp. This intentionally severe input sequence tests history eviction. A steady stick normally sends far fewer commands.

The released predictor discarded sample one at sample 33 and assigned that interval to a different direction. The largest instantaneous displacement was 0.171193 m, including about 0.153 m sideways. The updated predictor stayed below 0.00000001 m, advanced between samples 32 and 35 and stopped on release. This is a separate artifact from the [slow crawl during a straight walk](phase-17.md#a-delayed-walk).

The [90-command test](../../tests/responsiveness.test.js) also failed before the change. It checks the fixed endpoint after 1,200 ms, expiry, release, an ordinary new state and a fresh move. The [predictor](../../src/client/prediction.js) keeps at most 64 commands for one connection. It holds the computed pose at overflow and keeps recent commands for reconciliation. No extra timers, network traffic, persistent fields or server changes. The host still owns movement and collision. To roll back, restore the released client as a unit.

A local Node check timed 1,000 calls to `position` per batch on open ground, discarding one warm-up batch and taking the median of five. The alternating diagonal workload sampled 0–31 ms past the last command. Times are microseconds per call on the development Mac.

| Queued commands sent | Released | Local |
| --- | ---: | ---: |
| 3 | 1.19 | 1.17 |
| 35 | 4.06 | 4.30 |
| 64 | 1.63 | 4.23 |
| 90 | 1.25 | 0.09 |

The released client already lost commands in the last three rows. The larger history costs more near its bound. Once full, the local client can reuse the held pose. These samples exclude rendering and device scheduling.

## Releasing the stick

Run the [combined interruption check](../design/delivery-timing.md#isolating-a-pause) on an isolated production build and disposable local world. Set `WEBKIT_BIN` to the installed Playwright launcher for WebKit. Each row is one run at 390 × 844 and fixed quality 1. The downlink pauses while the normal input timer is deferred. Visible frames can still poll controls. Both runs renewed movement four times, sent the stop before the downlink reopened and passed the ordered acknowledgement and five stationary update checks.

| Browser and input | Timer polls skipped | Longest renewal interval | Pointer up to stop sent | Longest update gap | Longest frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chrome touch injection | 36 | 200 ms | 14 ms | 1,183 ms | 33 ms |
| WebKit mouse on stick | 33 | 200 ms | 55 ms | 1,190 ms | 42 ms |

This measures local transmission after a browser event. Physical touch latency, background suspension, an expired uplink and the cause of the public delay remain open. No tester submitted a 0.45.1 diagnostic by this check. On the released host a single anonymous WebSocket opened in 333 ms. Eight sequential protocol pings ranged from 35 to 130 ms. This confirms the public upgrade path from one connection without joining a game. It cannot characterize loaded gameplay or a tester’s network.

On a physical phone, compare a steady walk with rapid turns and release, then return after switching apps. Check the game revision and use the [optional diagnostics preview](../guide/diagnostic-reports.md) immediately after a pause. Keep account information and private reports out of the vault.

## Verification

The local suite passed all 1,914 tests including 369 Vaultbench examples. All four vault checks and the 1,025-entry guide passed. The existing High and Ultra sequence ran in both engines on the same local build. All four runs registered a bounded hold during the 1,300–1,304 ms interruption, as expected beyond the 1,200 ms horizon.
