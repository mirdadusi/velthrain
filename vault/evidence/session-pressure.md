---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 11 · Repeated travel and mobile memory

[DD-050](../requirements/DD-050-displays.md) · [DD-054](../requirements/DD-054-streaming.md) · [Device walkthrough](../guide/frame-time.md#extend-the-test-to-twenty-minutes) · [Reading the counters](../design/sustained-play.md#compare-warm-visits) · [Phase 10](callback-pacing.md)

31 December 2026. Development 0.44.0 at 2f04859 with existing uncommitted changes. Used isolated copies for local production builds on an M2 Pro, Chrome 159.0.8154.113 and WebKit 27.2. The native Vaultbench Markdown and repository checks were available. Direct extension commands were unavailable. No installation, paid services, publication or change to installed clients.

## Two different memory questions

1. **While playing**, compare the same destination after the route has warmed up. The [travel harness](../../tests/travel-profile.mjs) uses a local socket, six companions, movement and three spells per stop. Fixed Low touch layout at 1097 × 659, scale 1.75, drawing buffer 822 × 494. One circuit visits Rookhaven, the Crypt, Veilfall and Sanctuary. Each stop lasts 7.5 seconds.
2. **After leaving play**, observe explicit releases before signing in again. [Mobile exit](../design/terrain-streaming.md#mobile-session-exit) now drops hidden terrain and unused suits while preserving visible tiles and shared geometry. This trades retained work for rebuilding on re-entry. No change to active frame budgets, combat, network authority or collision.

## Reproduce locally

Check disk space and use `npm run build` first. Run separately with the browser visible and the machine otherwise idle. Leave `WEBKIT_BIN` unset for Chrome. Set it to the installed Playwright WebKit launcher to repeat on WebKit. Compare three or more complete circuits. Increase to 1200 seconds for a long desktop rehearsal.

```sh
SOAK_SECONDS=180 npm run profile:travel -- redmi
node tests/return-browser.mjs
MOBILE_RETURN=1 node tests/return-browser.mjs
node --test tests/actor-pressure.test.js tests/terrain-cache.test.js tests/sustained-profile.test.js tests/mobile-runtime.test.js tests/client-build.test.js
```

The [return test](../../tests/return-browser.mjs) uses the real renderer through local Vite with full characters for the mesh comparison. It isolates additional deletions after normal reconnect cleanup, repeats the trim to check idempotence and interrupts one arrival. Check the single drawn mage, body, head, forge detail and WebGL status. The [terrain scenario](../requirements/DD-054-streaming.md) and [ownership example](../../tests/actor-pressure.test.js) first failed because neither cache could trim on request. The focused rerun passed all 32 cases.

## Continuous travel

| Run | Stops | Casts | Callback max ms | Draw p95 / p99 / max ms | Gaps ≥250 ms, callback / draw |
| --- | ---: | ---: | ---: | --- | --- |
| Prior Chrome, 120 s | 16 | 48 | 33.3¹ | 17.7 / 18.4 / 53.5 | 0 / 0 |
| Chrome, 180 s | 24 | 72 | 46.5 | 17.9 / 19.0 / 55.8 | 0 / 0 |
| WebKit, first 90 s | 12 | 36 | 181 | 19 / 20 / 129 | 0 / 0 |
| WebKit, repeat 90 s | 12 | 36 | 69 | 19 / 20 / 76 | 0 / 0 |

¹ The baseline used browser animation timestamps and temporary handle counters in the local test copy. New sustained runs measure actual callback entry. The draw clock was unchanged. WebKit's first run preceded the change that labels unsupported long-task reports unavailable. Disregard long-task counts from that run. Unequal durations, driver caches and scheduling preclude a speedup claim. The first visits to the Crypt and Veilfall deserve separate inspection from later crossings.

Chrome's six circuits covered 418.1 m and 1,802 updates. All 72 spell presses reached the outgoing command path, p95 30 ms. The longest draw interval occurred on first entry to Veilfall. No new links appeared after that stop. All four sites finished with 92 programs, 3 framebuffers and no outstanding shader, renderbuffer or sync handles in the probe.

| Chrome site | Buffers at stops 1 through 6 | Vertex arrays, second → last | Textures, second → last |
| --- | --- | --- | --- |
| Rookhaven | 602, 729, 729, 732, 732, 732 | 132 → 133 | 56 → 55 |
| Crypt | 650, 729, 729, 732, 732, 732 | 132 → 133 | 54 → 53 |
| Veilfall | 738, 748, 759, 751, 759, 751 | 137 → 138 | 52 → 52 |
| Sanctuary | 716, 724, 727, 727, 727, 727 | 131 → 132 | 55 → 55 |

Each stop finished three buffers and one vertex array above visit two. The changes did not accumulate every circuit. Both Chrome runs reached 767 buffers inside a stop and finished at 727. Used JS heap in MiB started at 47.1, peaked at 73.7 and ended at 37.9 before the change. The longer run measured 29.0, 72.3 and 43.6. Separate backing storage reached 153.5 at Veilfall and fell to 101.0 at the next stop before ending at 123.6. No forced collections. These samples cannot rule out slow leaks or measure GPU memory.

WebKit reproduced the first three circuits' buffer counts at every stop. On the repeat, 36 spell commands had a 37 ms p95. The first Crypt draw interval reached 76 ms, including 59 ms from callback entry to submission. The engine supplied no heap or long-task data. Keep the 181 ms callback from the first run in the evidence even though it did not recur.

## The price of returning to the title screen

The mobile test observed **24, 16 and 16** extra WebGL buffer deletions before the three subsequent arrivals in both engines. Repeating the trim immediately released nothing more. The original implementation and the desktop control recorded zero extra deletions. The counts measure explicit calls and do not give bytes saved. The test deliberately releases the reference actor's prior look and uses a synthetic reconnect reset before the title trim. It exercises renderer behavior directly, outside the UI.

| Mobile return | Chrome old → new, ms | WebKit old → new, ms, three runs each |
| --- | --- | --- |
| First Crypt | 126 → 119 | 169–173 → 170–178 |
| Interrupted arrival into Cathedral | 104 → 100 | 144–155 → 138–143 |
| Return to Crypt | 16 → 43 | 16–17 → 51–63 |

Ready time starts after cleanup and one browser frame. The extra cleanup call itself measured at most 0.2 ms in Chrome and 1 ms in WebKit at their respective timer resolutions. The last Crypt visit clearly costs more after releasing the prior look. Keep that cost at full session exit. Leave quick reconnects and ordinary travel warm. To reverse the policy, remove the title flag at [home](../../src/main.js) and restore the old expectations in the return test. No world or settings migration is involved.

A preliminary WebKit run using animation timestamps recorded 330 ms to readiness and one 210 ms interval during the interrupted Cathedral arrival. The paired test uses actual callback entry, with WebKit run order old/new, new/old, old/new. The largest Cathedral callback interval was 24 ms before and 20 ms after. All arrivals drew one correct mage with no WebGL error. The initial pause remains unexplained. This small sample does not bound worst-case latency.

## Native checks and limits

The [Android test APK](../../mobile/android/build.sh) compiled and passed package and signature checks with the project's [documented SDK reference](../../mobile/README.md) in temporary storage, verified against its SHA-256 digest. The [iOS simulator package and unsigned device target](../../mobile/ios/build.sh) compiled locally. [Source contract tests](../../tests/client-build.test.js) check preference and bridge field names. The launcher and English and Czech local profile browser tests passed on both engines. The dialogs themselves still need device tests.

No Android or iOS device was available. The Mac recorded no thermal warning before or after the Chrome route. It cannot establish phone temperature, battery drain, warning delivery or thermal throttling. On a device, run the [twenty-minute procedure](../guide/frame-time.md#extend-the-test-to-twenty-minutes) with the [native readings](../design/renderer-pacing.md#device-pressure) and check **Cancel**, **Apply**, window recreation and the older Android fallback. Keep physical acceptance open until those results exist.

## Local verification

The isolated production web builds completed with the existing chunk-size warning. The generated source map reviewed 1,023 entries. The guide check, four Vaultbench checks and 357 executable behavior scenarios passed. The full isolated Node suite passed 1,886 tests with none skipped, including those behavior and vault checks. These totals overlap. No scripts, releases or automatic quality changes are required to read the new native rows once the corresponding development client is installed.
