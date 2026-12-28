---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain 0.37.4 · Walking and delayed updates

## What this test answers

A smooth frame rate can coexist with a long gap between world updates. The previous report counted these gaps but could not pair a slow arrival with the corresponding server send. The [delivery measurements](../design/delivery-timing.md) and [walking change](../design/walk-continuity.md) cover [DD-008](../requirements/DD-008-delivery.md) and [DD-070](../requirements/DD-070-responsiveness.md). The optional report records the longest paired gap, queue state, processing times and counts of bursts and holds. The [interpretation guide](../guide/diagnostic-reports.md#paired-delivery-intervals) explains its limits. Keep tester submissions private.

The previous builds failed the new paired interval, prediction limit and ordered burst examples. The [movement replay](../design/walk-continuity.md#measured-example) covers 10 and 20 Hz updates with three different delivery patterns. A steady confirmed walk no longer stopped in the 330, 450 or 600 ms cases. With a 1,104 ms gap the nominal hold fell from 804 to 504 ms. The longest catch-up can still be visible. The server still expires stale direction at 300 ms, checks collisions and decides hits and loot.

## Browser comparison on 28 December 2026

Run `node tests/delivery-browser.mjs` with installed Chrome and repeat with `WEBKIT_BIN` pointing to the local Playwright WebKit launcher. Both use a disposable loopback realm, a touch viewport of 1376 × 900 and a keyboard walk. The [fixture](../../tests/delivery-browser.mjs) delays the state handler by 95, 160, 80, 370 and 1,104 ms while preserving message order. It reads the local preview without sending a report. On the old build, the server position advanced while the client waited, and the paired counters were missing as expected.

| Browser | Fixed preset | Longest frame | Longest paired gap | Host send interval for that gap | Detected bursts | Walking holds |
|---|---|---:|---:|---:|---:|---:|
| Chrome | High | 17 ms | 1,105 ms | 48 ms | 2 | 1 |
| Chrome | Ultra | 17 ms | 1,106 ms | 51 ms | 2 | 1 |
| WebKit | High | 46 ms | 1,105 ms | 48 ms | 2 | 1 |
| WebKit | Ultra | 38 ms | 1,104 ms | 50 ms | 2 | 1 |

All four trials detected two gaps of at least 250 ms, both followed by bursts. None had a matching host send gap or a frame stall of that size. The client continued renewing movement during the delay, acknowledged release in order and stayed still for the next five states. This isolates a known delayed consumer. It cannot identify what caused a similar pattern on another connection.

Chrome and WebKit also passed the [diagnostic preview, consent and receipt checks](../../tests/diagnostics-browser.mjs), [update and rollback rehearsal](../../tests/release-browser.mjs), [quality change test](../../tests/quality-switch-browser.mjs) and [combat and save pause checks](../../tests/responsiveness-browser.mjs). Both retained the existing hero across the rehearsal from 0.37.3. Chrome passed the contact, Ultra clarity and reconnection checks. [Save recovery drills](../../tests/recovery-drill.test.js) passed from 0.35.0, 0.36.0, 0.37.1, 0.37.2 and 0.37.3 using disposable worlds.

## Travel and input

The longer Chrome checks ran on an Apple M2 Pro Mac. Use the same frozen build for both commands. These routes measure browser behavior on the Mac GPU. The second viewport simulates a tablet layout.

```sh
SOAK_SECONDS=90 node tests/travel-profile.mjs mac
FIXED_QUALITY=1.25 ROUNDS=2 node tests/travel-profile.mjs tablet
```

The [Ultra route](../../tests/sustained-profile.mjs) used a 2880 × 1800 drawing buffer, six nearby companions and a single WebSocket across three circuits of Rookhaven, the Crypt, Veilfall and Sanctuary. Over 90 seconds it covered 209.3 metres and 902 state packets. All 36 casts were sent. The p95 from press to send was 30.9 ms. Across 5,395 frame intervals the p95 was 16.7 ms, p99 was 16.8 ms and the longest was 66.6 ms. No interval reached 250 ms.

The [High route](../../tests/travel-profile.mjs) used a 1194 × 834 touch viewport and 1492 × 1042 drawing buffer. Across two circuits of 16 stops, the frame p95 was 16.8 ms in each. The longest frames were 50.0 and 33.3 ms. Neither circuit reached 250 ms. Veilfall had the longest first draw on both profiles, 72.9 ms at Ultra and 70.6 ms at High. First draw includes time from receipt of the new state and is a separate measurement from the animation interval.

In a separate input check, Chrome and WebKit each processed ten taps at each of 0, 80 and 150 ms of added round-trip delay. The local cast indicator appeared before confirmation on all 60 taps. Each had exactly one confirmation. With 150 ms added delay, the slowest local indicator took 17.6 ms on Chrome and 16 ms on WebKit. Their slowest confirmations took 217.4 and 231 ms respectively. The save-pause test resumed held movement without repeating a jump or tap.

## Closed-test decision

The [tested source](https://github.com/mirdadusi/velthrain/commit/354deb02b74997fa10ca02fb360edb0e587b911e) replaced 0.37.3 at [Velthrain](https://relax.inspaired.tech/velthrain/) on 28 December 2026 at 16:55 UTC. All 1,409 game tests, including 255 behavior scenarios, passed with no skips. All 31 hosting checks passed. The first idle check detected a connection and stopped before the switch. On retry the realm was idle and the incoming server verified its private save checkpoint.

All 100 deployed web files and 478 files in the server entry point, package metadata and source tree matched the tested copy by SHA-256. A disposable Chrome profile opened 0.37.3 before the switch. It then showed the new Czech menu and kept its local storage marker with the worker active. A fresh WebKit profile opened the English menu. Both checked the web revision using simulated launcher identifiers. Neither profile signed in or uploaded a report.

The public health and availability routes returned the expected version, diagnostics enabled and the 200-player limit. Three successive five-second operator samples showed an idle, ready realm with no warning or failed save. These are startup checks. See [the next test](../roadmap.md#0374--walking-and-delayed-updates) for the remaining device and capacity work.

This update serves existing web, Android and iOS clients on the same origin. The native wrappers remain at 0.32.0. No store upload, enrollment change or paid infrastructure is needed. The web revision is `CAfkr7K0`, source fingerprint `de23ac230aff6a349bee0a58db5c80e0e6536be262d6ec6179cf2ce120ace76e` and bundle digest `dd898bf0bb12c8608fcb39f3298ebb6b2fe58e4bb1b98749b62371a882d8d9e0`.

Keep the 200-player ceiling. The stopped day remains incomplete, and this build has no new endurance certification. Follow [release and recovery checks](../design/release-checks.md#decide-and-operate) to switch the host and game together. The old server can reject new report fields. The [next test](../../mobile/play/closed-test-feedback.md#28-december-2026--online-walking-in-0374) still needs physical hardware, especially iPad Pro and Redmi Pad SE. Start with the usual graphics setting and record the game revision. Use the same route, connection and quality for comparisons.
