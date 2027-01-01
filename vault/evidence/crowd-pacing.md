---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 9 · Frame spikes and crowded play

[DD-050](../requirements/DD-050-displays.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Renderer decision](../design/renderer-pacing.md#live-outfit-changes) · [Timing design](../design/art-compiler.md#callback-timing) · [Repeat the crowd](../guide/frame-time.md#crowd-and-outfit-changes)

31 December 2026. Local 0.44.0 work in progress on 2f04859. The baseline includes the existing uncommitted changes, including Phase 8. Measurements used disposable copies of the same workspace on an M2 Pro, local Chrome 159.0.8154.113 and WebKit 27.2. Both browsers ran on the development Mac. No device farm, hosted server or release was used. The native Vaultbench files and project checks were available here. Direct extension operations were unavailable.

## The 250 ms sample

The first interval in the [Phase 8 table](art-compiler.md) could include work done before the first sampled draw. After arrival, repeated synchronous draws, camera turns and screenshot encoding, the first animation timestamp could predate the first measured draw. In a separate trace of packed Ultra street, the first reported 266.5 ms interval began with a timestamp already 274.1 ms old. Submitting that draw took 5.7 ms. The same trace contained a later 43.9 ms submission. This identifies a problem in the measurement, without ruling out real stalls.

The [new comparison](../guide/art-compiler.md#reading-the-timings) clocks actual callback entry, retains all twenty draws and reports capture cost and initial timestamp age separately. Neither field is subtracted from a measured draw. The automated examples include a 250 ms initial delay followed by a 260 ms stall and a separate 270 ms first draw.

All six source and packed comparisons passed with zero sampled pixels above tolerance. These short local observations use milliseconds.

| View | Packed capture | Packed initial age | Source max | Packed p95 | Packed max |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low street | 8.5 | 119.4 | 16.8 | 16.8 | 17 |
| Low Sanctuary | 4 | 43.4 | 16.8 | 16.7 | 16.8 |
| Low Meridian | 21.6 | 21.8 | 16.8 | 16.8 | 17.1 |
| Ultra street | 68.8 | 246.4 | 28.6 | 25.8 | 30.1 |
| Ultra Sanctuary | 13.6 | 133.3 | 16.8 | 17.3 | 22.2 |
| Ultra Meridian | 120.7 | 120.6 | 17.1 | 18.1 | 18.7 |

## Twelve simultaneous equipment changes

The [local probe](../../tests/crowd-profile.mjs) uses a real renderer, twelve moving remote mages, a local mage, a nearby enemy with a repeated attack cue and an orbiting camera. The initial group wears starter gear. The first active frame requests twelve distinct combinations and a mantle. Fixed simulation increments keep the 180 draws comparable. The probe records the first draw after arrival separately, allows 24 warm-up draws and then includes every crowd interval. A test-only hook counts distinct rigs adopting the change. There is no screenshot, asset observer, drill into GPU state during the series, live party traffic or simulation of twelve clients.

Each cell shows before → after in milliseconds. Work covers movement and rendering through submission. Intervals include time until the next callback. Completion runs through the interval in which the last player adopts the replacement.

| Profile | Change frame work | Peak work | p95 work | p95 interval | Longest interval | Completion |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome Low touch | 77.8 → 8.8 | 77.8 → 9.8 | 3.9 → 6.8 | 17.2 → 17.2 | 78.4 → 17.5 | 78 → 400 |
| Chrome Ultra | 124.8 → 12.2 | 124.8 → 12.5 | 5.5 → 8.9 | 22.8 → 21.9 | 125.4 → 70.6 | 125 → 715 |
| WebKit Low touch | 145 → 13 | 145 → 13 | 6 → 8 | 19 → 18 | 156 → 25 | 156 → 717 |
| WebKit Ultra | 169 → 13 | 169 → 15 | 9 → 11 | 34 → 33 | 178 → 35 | 178 → 1,199 |

Every final run equipped all twelve. The final Low frame in the 180-frame route retained 155 calls and 676,913 triangles at 822 × 494. Ultra retained 249 calls and 2,100,782 triangles at 2880 × 1800. Spreading the work raises p95 submission time and delays some appearances. The last mage keeps moving in the previous outfit during the wait. A rejected 1 ms, twelve-step trial took 2,315 ms on WebKit Low and only fitted seven mages on Ultra. The 3 ms, 64-step policy met the completion check. An additional Chrome run finished at 401 and 600 ms with longest gaps of 18.7 and 35.7 ms.

The final workspace rerun of `npm run profile:crowd` completed all twelve outfits on Chrome Low and Ultra in 383 and 617 ms. Change-frame work took 8.9 and 10.7 ms. Maximum intervals were 18.2 and 27.4 ms.

Three exploratory Chrome runs before the change reproduced 76.6–77.5 ms Low and 119.1–122.7 ms Ultra change work. One also recorded a 282 ms gap on Ultra at draw 158. Work for that particular gap was not captured separately. The longest remaining paired Chrome Ultra gap was at draw 27 with 6.7 ms of measured work inside 70.6 ms. These isolated pauses remain unexplained. A callback gap alone cannot identify driver, scheduling or compositor time. Repeat with a browser trace if it recurs. Keep [first-use shader stalls](webkit-0440.md) and [host contention](timing-0440.md) separate.

For longer runs and the on-device breakdown of the worst callback interval, see [Phase 10](callback-pacing.md).

## Long intervals after submission

Temporary traces used the existing view profiling callbacks. Three further 480-frame Ultra runs on Chrome peaked at 26.3, 35.9 and 26.3 ms. Frame 31 took 26.0, 35.9 and 26.3 ms with 6.3–6.4 ms of measured work and no completed equipment change on that frame. WebKit Ultra peaked at 42 ms.

**A real 266 ms callback gap remains on record.** In a separate 480-frame WebKit Low run, frame 390 took 3 ms through submission, including 1 ms in the actor phase and 2 ms in the draw. The next callback arrived 263 ms after the draw returned. The frame submitted 152 calls and 607,755 triangles with no new outfit. This sample did not involve reading screenshots or using a stale initial timestamp. The delay cannot be assigned to any specific system from these measurements.

Two additional 720-frame WebKit Low runs scheduled a zero-delay timer after each submission in a temporary probe. The longest gaps were 23 and 31 ms. Frame 390 took 18 and 16 ms at the same draw and triangle counts. The timer ran 2 and 1 ms after that submission. The 266 ms event did not recur, so these checks cannot say whether ordinary browser tasks ran during that specific pause. The reusable `CROWD_TRACE=1` mode avoids the extra timer and retains the phase timing of the worst callback interval. It measured 26 and 40 ms maximum on WebKit Low and Ultra respectively.

## Production phone layout

Built both copies through npm. The [local account route](../../tests/frame-profile.mjs) used a fresh disposable world per build, Chrome at 390 × 844, DPR 3, touch emulation and default adaptive settings. Both drew at 390 × 844 and 60 fps for arrival, standing, turning and casting, and walking straight. No active interval exceeded 16.8 ms. Loading had a separate 50.1 → 50 ms maximum. Entry took 1,424 → 1,427 ms. The production JavaScript total grew by 461 bytes before compression. The existing large-chunk warning remains.

This route measures ordinary play on a desktop GPU. It does not establish battery use, thermal stability, Android WebView or iOS device performance. Collect the game's on-device maximum, p95, p99 and freeze count on a long crowded route before setting a device target. Keep the chosen quality and record power mode. See [the field procedure](../guide/frame-time.md#reproduce-the-problem).

## Verification

The isolated full Node suite passed all 1,876 tests. The project guide verified 1,023 source map entries. All four vault checks and 355 executable BDD examples passed. The project build and browser checks ran locally. No CI, hosted deployment or store change was requested.

The new DD-050 and DD-097 examples first failed on missing refit and timing functions. Both passed after implementation. The [focused tests](../../tests/crowd-refit.test.js) check a first-draw stall, a coarse clock, abandoned work, changing distance, restoration of the right buffers and immediate hero and portrait updates. The [Blender restart test](../../tests/blender-workshop.py) passed offline in Blender 5.3.0 with six p95 and maximum rows, six capture and age rows, review, application and guarded undo.

The nine-character skeletal and socket replay matched the baseline at 15, 30, 60 and 120 Hz and irregular intervals. Both browsers passed the mobile startup and failed-download recovery checks. Chrome's fixed Balanced, adaptive Balanced and fixed Low quality-switch runs recorded no compilation or program links during the measured frames. Their three 460 ms intervals were injected to exercise adaptation.

Run performance tests one at a time. For a paired comparison, pass the path to a separate local baseline with its own installed dependencies as the argument to `npm run profile:crowd --` and `npm run profile:animation --`. The latter compares skeletal transforms and attachment points. Use temporary worlds for account tests.

```sh
npm run profile:crowd
CROWD_TRACE=1 npm run profile:crowd
npm run test:art
df -h .
npm run build
npm run profile:frames -- phone
node tests/mobile-startup-browser.mjs
node tests/quality-switch-browser.mjs
```
