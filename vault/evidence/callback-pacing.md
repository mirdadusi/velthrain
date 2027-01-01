---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 10 · What happened during the longest interval?

[DD-050](../requirements/DD-050-displays.md) · [Clock ownership](../design/renderer-pacing.md#timing-the-longest-interval) · [Device walkthrough](../guide/frame-time.md#read-the-longest-interval) · [Crowd procedure](../guide/frame-time.md#sustain-the-crowd-for-a-minute) · [Phase 9](crowd-pacing.md)

31 December 2026. Local 0.44.0 work on 2f04859, including the uncommitted Phase 9 changes. Before and after builds used isolated copies of the workspace. All measurements used installed tools on the development Mac, local Chrome 159.0.8154.113 and WebKit 27.2. Used the project's native Vaultbench Markdown and checks because extension operations were unavailable. No additional services, installation, upload or deployment.

## On-device timing

The [one-minute test](../../src/client/local-profile.js) now measures active callback entry to entry. The previous loop owns the work inside an interval. An example first failed by counting 640 ms rather than 390 ms because the first timestamp was already old. The corrected test counts the real 266 ms interval once, splits it into 3 ms of work and 263 ms until the next callback and leaves the following 90 ms of work with its own frame.

The [production touch rehearsal](../../tests/local-profile-browser.mjs) used Chrome, a 1097 × 659 mobile layout at DPR 1.75, fixed Low and an 822 × 494 drawing buffer. It stood still, turned, steered with touch and tapped six spells over a minute. Before and after, the test recorded 3,601 intervals and zero intervals of at least 50 ms. The old timestamp-based maximum was 16.8 ms. The new entry-based maximum was 29.3 ms with 2.5 ms of game work including 1 ms of WebGL submission, then 26.8 ms to the next callback. The closing timestamp was 14 ms old. The new p95 and p99 were 17.4 and 17.7 ms. The two clocks measure different boundaries, so their maxima cannot establish a regression or gain.

There were 149 valid GPU samples with a 2.7 ms mean and 4.1 ms p95. None belonged to the longest interval. The local display explicitly showed the missing match. The test did not turn the aggregate into a claim about presentation. Production JavaScript grew by 1,436 uncompressed bytes. Both builds retained the existing chunk-size warning.

## Sustained moving crowd

The [renderer probe](../../tests/crowd-profile.mjs) uses twelve moving remote mages, a nearby attack cue and a rotating camera at 822 × 494. Every fifteen seconds the group requests another outfit. The four periods share one renderer and one set of caches. The route advances by a fixed simulation increment per draw. It does not simulate twelve network clients or measure touch latency.

Each row covers one minute. Timings are milliseconds. Work and time after drawing belong to the same longest interval. Counts in the final column show completed, pending and late checks.

| Engine and check | Draws | p95 gap | Longest gap | Work | After draw | Gaps over 50 ms | Complete / pending / late |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome none | 3588 | 17.2 | 244.4 | 2.4 | 242 | 1 | — |
| Chrome immediate | 3601 | 18.1 | 18.9 | 2.7 | 16.2 | 0 | 0 / 3601 / 0 |
| Chrome delayed | 3601 | 18.2 | 18.8 | 3 | 15.8 | 0 | 2318 / 1256 / 27 |
| WebKit none | 3606 | 18 | 26 | 3 | 23 | 0 | — |
| WebKit immediate | 3596 | 18 | 77 | 3 | 74 | 1 | 3 / 3593 / 0 |
| WebKit delayed | 3601 | 18 | 27 | 3 | 24 | 0 | 3375 / 211 / 15 |

The unprobed Chrome run recorded a **244.4 ms interval** at draw 392. Work through submission took 2.4 ms, including 0.8 ms drawing. The remaining 242 ms followed submission. The frame used 150 calls and 605,406 triangles. All twelve costumes were ready by 383 ms, several seconds before this interval. The corresponding [Phase 9 WebKit gap](crowd-pacing.md#long-intervals-after-submission) was 266 ms at draw 390 in a shorter trial. The observations are close in the route but do not establish a common cause.

Three additional 480-draw Chrome runs used temporary local DevTools traces with per-draw marks and task, graphics and animation events. Maximum callback intervals were 18.8, 18.7 and 17.5 ms. The intervals between marks 392 and 393 lasted 16.8, 17.2 and 16.7 ms. The long pause did not recur under tracing, so no thread, camera position, shader, garbage collection event or presentation operation can be identified as the cause. The short runs are diagnostic checks, not a frequency estimate.

### How to interpret a fence

The game uses no new fence. The experimental browser route places one at the end of the command stream, schedules a separate task, checks the fence once with zero wait and discards it. A task may arrive before the GPU has had a chance to finish. On Chrome every immediate check was pending. On WebKit 3,593 of 3,596 were pending. A 77 ms gap in the WebKit instrumented run contained 3 ms of work. Its task arrived 1 ms after submission. The pending result cannot explain the other 73 ms. The delayed variant requests a task after 8 ms to examine progress later. Both variants can change scheduling and must be compared with the unprobed route.

The delayed probe found the fence complete on 2,318 of 3,601 Chrome draws and 3,375 of 3,601 WebKit draws. Its slowest callback in each browser still had a pending fence at the check. Neither delayed run reproduced the long pause. All four equipment changes reached all twelve mages in every run. Time to the last outfit ranged from 298 to 417 ms on Chrome and 346 to 767 ms on WebKit. Each last period finished its changes sooner than the first.

**Decision.** Keep the game’s existing scheduling, graphics quality and presentation defaults. The repeated observation is a long interval after submission. The evidence cannot distinguish browser scheduling from a driver, compositor or system delay. Forcing a flush, waiting for the GPU or reducing quality on a single late frame would change gameplay without a demonstrated remedy.

## Verification and limits

- Run the [one-minute Chrome rehearsal](../guide/frame-time.md#extend-the-test-to-twenty-minutes) after `npm run build`. Use the [three repeatable crowd commands](../guide/frame-time.md#sustain-the-crowd-for-a-minute) separately. Never compare a deliberately instrumented interval to a display refresh deadline without the control run.
- [Clock and query tests](../../tests/local-profile.test.js) exercise lost and restricted timers, disjoint results, an overwritten maximum, a late result, a first-place tie, pause, restart and the last interval at automatic stop. The [BDD example](../../tests/frame-steps.js) tests the two clocks independently.
- [Settings tests](../../tests/local-profile-browser.mjs) cover English and Czech, missing timing support, a 320 px viewport, resetting the display and keeping the report private. The separate diagnostic payload remains subject to its existing validation and consent. Both browsers passed both languages. Chrome's Czech trial matched a 2.4 ms GPU sample to its longest interval. WebKit's short English walk showed one 111 ms interval with 3 ms of work, 108 ms to the next callback and zero reported timestamp age. The same browser's Czech walk peaked at 22 ms. Those brief checks exercise the display and do not compare language performance.
- No physical Android device was available. The two iOS devices known to the local tools were unavailable. Mobile emulation cannot measure panel scanout, native WebView composition, thermal throttling or battery drain. Use the [on-device comparison](../guide/frame-time.md#read-the-longest-interval) and [twenty-minute route](../guide/frame-time.md#extend-the-test-to-twenty-minutes) on connected hardware. Keep device reports private.

The isolated Node suite passed 1,882 tests with zero failures or skips. The project checks passed 356 BDD examples, four vault checks and 1,023 source map entries. The production bundle contained the timing display keys and none of the crowd mode flags or fitting hook. No hosted checks ran.
