---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Loading pauses and WebKit entry time · 0.44.0

29–30 December 2026 · [Local preview](http://127.0.0.1:4440/) · [Earlier loading work](loading-0440.md) · [DD-059](../requirements/DD-059-arrival.md) · [Renderer design](../design/renderer-pacing.md#preparing-the-first-scene)

[Device checks](#device-checks) · [What changed](#what-changed) · [Roads and traffic](#host-roads-and-saves)

## What a player waits for

**WebKit tablet reached the world 68 ms sooner. Desktop WebKit time was essentially flat across six pairs.** The median longest gap decreased in both WebKit layouts and on Chrome tablet. Chrome desktop entered 48 ms sooner but its median largest gap grew by about one frame. A loading interval below 80 ms is still not guaranteed.

| All paired observations | Pairs | Median entry ms | Median largest gap ms | Median cumulative excess above 50 ms |
| --- | ---: | ---: | ---: | ---: |
| WebKit tablet | 3 | 1,434 → 1,366 | 88 → 63 | 93 → 21 ms |
| WebKit desktop | 6 | 1,380 → 1,383 | 81 → 74 | 62 → 41.5 ms |
| Chrome tablet | 3 | 1,172 → 1,103 | 100 → 66.6 | 50 → 16.6 ms |
| Chrome desktop | 6 | 1,153.5 → 1,105.5 | 66.7 → 83.3 | 16.7 → 33.3 ms |

Three additional desktop pairs checked the two ambiguous results, alternating in reverse order. WebKit's revised desktop entry times were 1,352 / 1,345 / 1,349 ms in those repeats, against 1,341 / 1,355 / 1,344 ms. Chrome's revised desktop peaks were 100 / 66.6 / 66.6 ms, against 66.6 / 66.7 / 100 ms. Both builds still produced a 100 ms interval. With this small sample the Chrome desktop timing tradeoff warrants a further check on hardware.

### Original three-pair comparison

For comparison with the previous milestone checks, these tables retain the original three pairs in every layout. Desktop WebKit was 16 ms slower in this subset.

| Fresh account, median of three | Submit to final cover release ms | Largest gap ms | Gaps over 50.5 ms | Cumulative excess above 50 ms |
| --- | ---: | ---: | ---: | ---: |
| WebKit tablet | 1,434 → 1,366 | 88 → 63 | 4 → 3 | 93 → 21 ms |
| WebKit desktop | 1,421 → 1,437 | 84 → 73 | 4 → 4 | 70 → 39 ms |
| Chrome tablet | 1,172 → 1,103 | 100 → 66.6 | 1 → 1 | 50 → 16.6 ms |
| Chrome desktop | 1,161 → 1,111 | 66.7 → 83.3 | 1 → 1 | 16.7 → 33.3 ms |

| Median duration by stage | Submit to socket ms | Socket to welcome ms | Welcome to cover release ms |
| --- | ---: | ---: | ---: |
| WebKit tablet | 909 → 858 | 311 → 310 | 205 → 209 |
| WebKit desktop | 867 → 904 | 317 → 331 | 222 → 219 |
| Chrome tablet | 694 → 597 | 304 → 308 | 174 → 167 |
| Chrome desktop | 665 → 624 | 302 → 318 | 191 → 183 |

Stage medians need not sum to the median total. Authentication and the first authoritative reply still cost about a third of a second. Keeping admission after renderer preparation avoids claiming a seat or exposing a character during graphics setup. With the new renderer the WebKit tablet's three totals were 1,366 / 1,401 / 1,358 ms and desktop's were 1,414 / 1,484 / 1,437 ms. The longest gaps per entry were 63 / 81 / 58 and 64 / 88 / 73 ms, all during the same 42 reflection draws. Chrome tablet recorded 50 / 66.6 / 83.3 and desktop 83.3 / 83.2 / 83.3 ms. The first draw reached 83 cumulative program links on tablet and 82 on desktop on both builds.

A temporary copy of the [frame harness](../../tests/frame-profile.mjs) measures submission, socket creation, first reply and final cover release on the page clock. Each pair uses a fresh process and disposable local account for each build. The preceding local build ran first on pairs one and three. The measurements retain 420 ms after entry, observe audio and graphics calls, wait for the hero on animation frames and do not run the CPU profiler. For each run, sum only the portion of intervals above 50 ms where the interval exceeds 50.5 ms, then take the median. Physical presentation and human reaction are outside the test.

The matched copies use the [prior integrated bundle](loading-0440.md#combined-workspace-check) and the same runtime with four renderer files changed. The Mac was shared with other work. Each run checked AC power on the Apple M2 Pro, Node 26.15.1, Chrome 159.0.8154.113 and Playwright WebKit 27.2. The tablet is an emulated 1194 × 834 touch viewport and desktop is 1440 × 900. Both use scale two. Use the [same first-entry procedure](../guide/frame-time.md#time-the-first-entry).

## What changed

1. **Separate audio activation and WebGL construction.** In WebKit one trace spent 10 ms attaching the hall response and 31 ms in resume. The first indicator change came at 49 ms. The previous tablet graphics trace put context creation immediately after that work, with a 98 ms interval. The [view](../../src/render/view.js) gives the cover a frame and a browser task first. A 50 ms timeout releases the wait if frames stop. Audio still starts inside the gesture. The clock, mute behavior and volume stay unchanged.
2. **Decode the three face atlases before submission.** In the previous full traces, the tablet's three 1,774 × 887 uploads took 21 / 23 / 31 ms in WebKit and 25.4 / 27.7 / 38 ms in Chrome. The [atlas loader](../../src/render/actors/visages.js) requests one full-size bitmap per face sheet, without flipping or premultiplication. Three disables colour conversion in its bitmap loader. A failed or unsupported decoder uses the ordinary image loader. Portrait and world contexts share the source. The WebKit tablet uploads now took 10 / 8 / 8 ms. Time spent decoding still counts towards entry.
3. **Start known uploads as images arrive.** The eight [common terrain maps](../../src/render/ground-tiles.js) use the existing upload queue as soon as the current view owns a ready map. The final sweep still covers late arrivals. Stale callbacks stay with their own textures. Include cloud noise and the flash map on visible materials. The latest load batch, retry and GPU fence remain in place.
4. **Keep a task boundary without a chain of timer waits.** The [loading helpers](../../src/render/loading.js) prefer a scheduler yield and otherwise post a message, closing both ports on delivery. This applies to uploads and the successive regional builders. A preliminary run with timer yields throughout shortened the largest WebKit gaps but desktop total rose 27 ms. Changing only upload yields still left the median desktop total 34 ms higher in a separate run. The final comparison includes the regional builders and the corrected binding pass described below. The measurements do not isolate the cost of each individual change.
5. **Overlap shader discovery with remaining preparation.** One experiment did this during the account wait. The unchanged [first-use check](../../tests/first-use.js) found discovery outside the cover for the coat, fading figure and debris. That experiment was discarded. Instead, the first pass runs after the scene links, alongside remaining terrain, upload and character work. It checks up to four programs per task. The initial cover waits for this pass. The final pass still covers the real spawn. No socket or authentication behavior changed. The first-use tablet check then passed with all three variants used during play.

A separate WebGL2 readback compared the current image path with blob and image bitmap sources on both engines. All three face sheets and eight common colour and normal maps had zero differing RGBA bytes at level zero. This checks orientation and sampled source data, without proving equal output on another GPU. The three persistent face sources total roughly 18 MiB at four bytes per pixel. Browsers can manage the residency of decoded images and bitmaps differently. Check memory on physical devices before extending the change to other textures.

## Device checks

**English.** Use a disposable local account. With sound enabled and external power connected, watch the loading indicator, face, floor and sky on first entry. Immediately open the portrait and turn past the deer. Move and cast, hide and restore the page, then re-enter after a reload at Low and with reflections enabled. Check mute and unmute. Report browser, device, power, preset and whether the pause occurred before the indicator, during loading or on the first turn. Keep credentials out of the report.

**Česky.** Použijte místní zkušební účet. Připojte napájení, zapněte zvuk a při prvním vstupu sledujte ukazatel načítání, obličej, cestu a oblohu. Hned otevřete portrét a otočte se kolem jelena. Za chůze sešlete kouzlo, skryjte stránku a vraťte se. Po obnovení stránky zkuste nízkou kvalitu a potom zapnuté odrazy. Ověřte ztlumení a opětovné zapnutí zvuku. Uveďte zařízení, prohlížeč, napájení, kvalitu a okamžik prodlevy před ukazatelem, při načítání nebo při prvním otočení. Přihlašovací údaje neuvádějte.

## Standard startup check

These [ordinary profiles](../../tests/frame-profile.mjs) used STARTUP_ONLY=1 and included six seconds of arrival. Each row is a separate pair without the extra instrumentation above.

| Layout | Peak gap ms | Gaps over 50.5 ms | Outer entry wait ms |
| --- | ---: | ---: | ---: |
| WebKit tablet | 99 → 63 | 4 → 3 | 1,930 → 1,410 |
| WebKit desktop | 80 → 70 | 4 → 4 | 1,442 → 1,424 |
| Chrome tablet | 100 → 50 | 1 → 0 | 1,432 → 1,410 |
| Chrome desktop | 83.3 → 50 | 1 → 0 | 1,370 → 1,405 |

A separate WebKit diagnostic run recorded the selector wait and page clock together. Tablet showed 1,947 / 1,427 ms previously and 1,408 / 1,348 ms with the revised code. Desktop showed 1,903 / 1,446 and 1,416 / 1,351 ms respectively. The apparent half-second saving in the ordinary tablet wait overstates the change a player would see.

Chrome desktop's first two paired runs had synchronous 1,024-pixel texture submissions of 52.5 and 52.9 ms just after the sixtieth link. The third 83 ms gap included linking and multiple shorter uploads. A separate Chrome diagnostic run with CPU sampling took 2,178 ms to reveal the scene. The socket opened at 1,647 ms. From 700 to 1,600 ms the profiler reported predominantly idle time with no matching animation gap. This is a long wait during preparation, distinct from a long frame or a slow server reply. There was no comparable delay in the first three pairs.

Three further Chrome CPU profiles, observing program completion and image decode, reached the socket at 672 / 674 / 684 ms and the world at 1,157 / 1,145 / 1,198 ms. The long wait did not recur. The trace cannot identify a single component responsible for that outlier.

### WebKit waiting time

In a further six fresh WebKit entries, an observer timed the final cover change, the first animation callback with the hero name in the page and the original automation selector returning. These use the same local build. They measure three signals on one page clock, in milliseconds from submission.

| Layout and trial | Cover released | Hero text present | Selector returned |
| --- | ---: | ---: | ---: |
| Tablet 1 | 1,342 | 1,363 | 1,409 |
| Tablet 2 | 1,316 | 1,334 | 1,382 |
| Tablet 3 | 1,325 | 1,344 | 1,415 |
| Desktop 1 | 1,340 | 1,361 | 1,393 |
| Desktop 2 | 1,327 | 1,346 | 1,399 |
| Desktop 3 | 1,338 | 1,361 | 1,395 |

The selector finished 53–90 ms after cover release here. The half-second discrepancy in the earlier instrumented run did not recur in these six observations. Neither signal measures physical presentation. Keep both timings when investigating a slow sign-in.

## Host, roads and saves

The local AC-powered checks repeat the [host procedure](scheduling-0440.md) with simulated players. Timing comparisons run from the original 0.44 search to the optimized 0.44 search. They measure existing host gains independently of browser loading. The combat traffic column uses the saved 0.43 runtime as its baseline. The admission limit remains 200.

Each [road trial](../../tests/patrol-profile.mjs) used 100 packed and 100 plain receivers, two 50 ms steps per broadcast and 200 warm-up cycles. The hosts took turns going first. The table gives the median of each statistic over three pairs per duration, in milliseconds per broadcast.

| Moving road cycles | Identical bytes/s | Median thread CPU ms | Median projection ms | Elapsed p95 / p99 ms, original | Elapsed p95 / p99 ms, optimized |
| --- | ---: | ---: | ---: | ---: | ---: |
| 600 | 369,699 | 3.243 → 2.466 | 2.191 → 1.417 | 3.875 / 4.110 | 3.045 / 3.371 |
| 1,200 | 369,814 | 3.178 → 2.410 | 2.146 → 1.398 | 3.840 / 4.209 | 3.066 / 3.371 |

Median thread CPU fell **24.0% and 24.2%**. The slowest paired cycles took 7.033 ms on the original search and 6.692 ms on the optimized search. Both separate single-host logs recorded 1,200 measured cycles, despite one filename indicating 600. Their elapsed peaks were 17.859 and 5.218 ms. No cycle reached 50 ms in these runs.

The two visibility audits matched **440,000 decoded road views** including warm-up. Both hosts had 208 distinct scouts among 355 enemies. From the fourth cycle each receiver saw two living enemies without aggro. No scout had attacked or acquired aggro at the end. All traders finished at their assigned positions, at full health and out of combat.

### Combat traffic

Each [workload](../../tests/network-profile.mjs) used 200 mages, 20 warm-up broadcasts and 60 measured broadcasts. The first two columns of timings give elapsed delivery time across three fresh-process pairs. The next two give thread CPU for three additional pairs alternating the two encoders inside one process. Each cell reports the median of the three run statistics. Delivery covers projection, encoding and acknowledgements. Simulation and decoding were timed separately or excluded.

| Workload | Process mean ms | Process p95 ms | Paired CPU mean ms | Paired CPU p95 ms | 0.43 → both 0.44 hosts Mbit/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| City | 2.311 → 2.360 | 2.753 → 3.185 | 2.284 → 2.350 | 2.906 → 3.154 | 29.451 → 27.794 |
| Distributed | 4.964 → 4.571 | 6.078 → 5.837 | 4.823 → 4.462 | 5.789 → 5.577 | 12.771 → 11.963 |
| Drowned Mill | 2.367 → 2.316 | 3.537 → 2.894 | 2.502 → 2.501 | 3.276 → 3.602 | 38.840 → 34.371 |
| Siege | 2.604 → 2.673 | 3.492 → 3.448 | 2.796 → 2.685 | 3.713 → 3.182 | 43.901 → 28.249 |
| Slow reader | 4.734 → 4.206 | 5.708 → 5.241 | 4.965 → 4.595 | 5.864 → 5.768 | 12.823 → 12.010 |

Distributed and slow-reader mean thread CPU fell 0.361 and 0.370 ms. City mean CPU rose 0.066 ms. City and mill CPU p95 rose 0.248 and 0.326 ms. The highest fresh-process delivery times were 18.987 → 7.921 ms across the five workloads. Individual peaks and small timing differences can vary between runs.

Separate audits compared the current host with the original 0.44 search, the preceding 0.44 build and the saved 0.43 runtime. All three comparisons matched reconstructed views, events, acknowledgements and outcomes across 79,984 messages each including warm-up. Each ordinary workload sent 12,000 measured packets. The slow-reader case sent 11,988 with 12 skips and six resets. Both 0.44 comparisons matched payload bytes exactly, retaining **5.6–35.7% less traffic than 0.43**.

Three [1,000-mage projection pairs](../../tests/replica-profile.mjs) measured 22.38 → 21.87 ms mean and 26.18 → 25.86 ms p95, around 165.3 Mbit/s. This calculation uses no sockets and provides no evidence for raising the 200-seat limit.

### Geography and progress

Three [simulation pairs](../../tests/simulation-profile.mjs) matched 400 event batches, five final worlds and five save snapshots per pair. Median mean step times in ms were 0.181 → 0.178 at Sanctuary, 0.747 → 0.774 with quiet foes, 1.863 → 1.927 with moving foes, 3.231 → 3.235 with staggered Arc Bolts and 2.622 → 2.659 on active trails and camps. The largest snapshot was 339,958 bytes in both runs. Encoding took 1.718 → 1.746 ms and restoration 4.927 → 4.854 ms.

Across five fresh process pairs the ten-sheet atlas took 13.81 → 13.78 ms with 2.77 MiB of heap growth. Obstacle registration took 13.17 → 14.37 ms. Atlas through Mireth took 20.62 → 21.24 ms with 6.64 → 6.61 MiB of heap growth. The [world comparison](../../tests/world-scale-profile.mjs) matched 238,476 cell lists and heights plus 772 gate routes against 0.43. It found 64 guided legs, 56 outpost approaches and 20 rear crypt routes. These local simulation and save checks do not establish endurance or physical-device performance.

All 11 isolated failed-upgrade, rollback and restart drills passed with the local 0.43 snapshot available. Nine regional homes passed in each of solo, invitation and public play, including reloaded attempts, expiries and paired claim checks.

## Full browser routes

Each ordinary run covers calibration, a fresh entry, arrival, standing, turning, moving, casting and straight movement. Entry uses the outer test wait. Movement figures include the turn and cast.

| Layout | Entry ms | Load peak ms | Arrival fps | Standing fps / maximum ms | Moving and casting fps | Movement p95 / max ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WebKit tablet | 1,905 | 61 | 60.1 | 60.1 / 33 | 60 | 18 / 20 |
| WebKit desktop | 1,433 | 61 | 59.8 | 60 / 20 | 60 | 18 / 26 |
| WebKit tablet repeat | 1,387 | 56 | 60 | 60 / 21 | 60 | 18 / 21 |
| WebKit desktop repeat | 1,908 | 60 | 59.9 | 60 / 20 | 60 | 19 / 28 |
| Chrome tablet | 1,432 | 66.5 | 60 | 60 / 16.8 | 60 | 16.7 / 16.8 |
| Chrome desktop | 1,388 | 83.3 | 60 | 60 / 16.8 | 60 | 16.7 / 16.8 |

Across the active phases **7,864 callbacks had draws and none were skipped**. WebKit's first callback intervals at arrival reached 43–61 ms. The longest interval between arrival draws was 33 ms. The two measurements start at different times. Separate WebKit first-use checks passed on both layouts. The coat, fading figure and debris were linked and their uniforms were found under the cover. All three saw actual draws in both probes.

### Standing controls

Using the [same Low controls](scheduling-0440.md#separate-callback-time-from-time-between-callbacks), each row covers 627 intervals per build from three independent 3.5-second windows in one browser process.

| Chrome Low | Peak interval ms | Longest callback ms | Longest time between callbacks ms |
| --- | ---: | ---: | ---: |
| In-game profiler | 16.8 → 16.8 | 3.7 → 7.8 | 16.3 → 16.2 |
| Without GPU timer | 16.8 → 16.8 | 3.5 → 6.1 | 16.4 → 17.6 |
| Profiler off | 16.8 → 16.8 | 4.2 → 7.9 | 16.6 → 16.6 |

There were no long tasks or hidden callbacks. Observed graphics calls peaked at 0.2 ms before and 0.1 ms after. Although individual callback costs rose, frame intervals did not. The loading changes run outside the ordinary standing loop. The per-callback wall clock and the browser's animation timestamps are distinct.

### Visibility and travel

Both builds showed both scouts on the [22-second Harrow Dell route](../../tests/patrol-frames.mjs) at the same position, with 120 HP. Both ran at 60 fps, with a 16.8 ms maximum interval, 32 mean draws and 110,968 median triangles at 822 × 494. Chrome tablet also passed the separate first-use check for all three materials.

The [Low touch map route](../../tests/travel-profile.mjs) took 807 → 751 ms from click to cover release. It started with 79 links and 373 live buffers in each run. Veilfall, Sanctuary, Wyrmwater and the return with a 350 ms map hold added ten links and ended with 475 live buffers. Peak active gaps were 23.9 → 24.2 ms and the slowest first draws after receipt were 22.0 → 21.9 ms. There were 17 → 16 longer draw gaps during covered transitions.

A three-lap repeat entered in 766 ms. Peak active gaps were 23.5 / 20.9 / 21.1 ms, and the slowest first draws after receipt were 21.2 / 17.2 / 19.8 ms. The last two laps each created and deleted 250 buffers, added no program links and ended with 475 live buffers. Peak live buffers stayed at 525.

### Low touch and combat

Four [Chrome Low runs](../../tests/render-profile.mjs) per build yielded median outer waits of 1,433.5 → 1,373.5 ms fresh and 975 → 850 ms cached. The table shows script duration over each entire phase. Individual CPU costs varied and increased in three phases. Every phase still delivered 60 fps with 16.8 ms maximum intervals and no 50 ms hitches.

| Low phase | Intervals before / after | Median script ms before / after |
| --- | ---: | ---: |
| Standing | 836 / 836 | 389.98 / 422.93 |
| Exploration | 632 / 632 | 369.99 / 364.56 |
| Combat | 1,038 / 1,050 | 483.39 / 528.83 |
| Menu | 452 / 454 | 78.07 / 92.07 |

All eight runs cast eight spells with three confirmed hits each. Standing medians stayed at 86 draws and 248,611 triangles.

A separate three-pair Low sign-in test kept the HTTP cache for the second page and reversed order on the middle pair. Median submit-to-cover-release was **933 → 876 ms fresh and 873 → 804 ms cached**. The baseline cached trial times were 1,728 / 865 / 873 ms. The revised trials were 802 / 806 / 804 ms. Observed resource transfer rose by 858 bytes on a fresh visit, from 12,551,024 to 12,551,882 bytes. Cached visits stayed at 3,945 bytes. World update traffic is measured separately.

## Two local 200-seat exercises

Run the [capacity harness](../../tests/realm-capacity.mjs) with 200 seats, 200 disposable accounts, 60 measured seconds and 30 Hz requested input sampling. Both runs used mixed play and direct loopback WebSockets. The second added simulation tracing.

| Metric | Ordinary | Traced |
| --- | ---: | ---: |
| Worst receiver p95 / p99 / maximum gap ms | 106.6 / 112.4 / 142.6 | 105.9 / 112.3 / 174.8 |
| Crowd maximum gap ms | 114.2 | 174.8 |
| Worst tick p95 ms | 17.7 | 18.2 |
| Event-loop peak ms | 45.1 | 77.6 |
| Peak host MiB | 318 | 248 |
| Observed sampling Hz | 28.8 | 28.8 |
| Payload Mbit/s | 23.3 | 23.3 |
| Counted updates per player | 600 | 600 |
| Steps / host sends | 1,200 / 120,000 | 1,201 / 120,200 |
| Successful saves | 44 | 36 |
| Matching restored progress records | 200 | 200 |
| Median machine CPU, 91 samples including setup | 26% | 17% |

All players moved and cast. Both exercises rejected client 201, passed six activity windows and sustained 100% world speed. There were zero skipped sends, missed windows, unexpected disconnects or failed saves. All 200 heroes and progress records were restored in both runs. Client and host reporting boundaries differed by one broadcast in the traced run. The slowest traced step took 11.3 ms, including 6.6 ms on players. The traced event-loop peak and maximum receiver gaps were above the [previous run](loading-0440.md#two-local-200-seat-exercises). The server code is unchanged. The short exercises do not establish endurance.

## Competing work

Repeat the [scheduling comparison](scheduling-0440.md#competing-work) with a full test run, four consecutive Chrome journeys and 1,200-cycle host traces. The table shows actual offsets in whole seconds. The first trace under the two-file runner started one second later than scheduled. Each trace ran at 369,814 bytes/s. The original host uses the earlier 0.44 search.

| Runner | Host | Second | Elapsed p95 / p99 ms | Maximum ms | Over 50 / 100 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Ordinary | Current | 5 | 22.625 / 43.678 | 138.704 | 4 / 1 |
| Ordinary | Original | 20 | 18.945 / 37.906 | 84.262 | 6 / 0 |
| Ordinary | Original | 35 | 8.291 / 19.847 | 41.633 | 0 / 0 |
| Ordinary | Current | 50 | 9.561 / 22.489 | 36.721 | 0 / 0 |
| Two files | Current | 6 | 4.715 / 6.544 | 20.495 | 0 / 0 |
| Two files | Original | 20 | 4.910 / 6.427 | 16.590 | 0 / 0 |
| Two files | Original | 35 | 4.710 / 6.190 | 8.786 | 0 / 0 |
| Two files | Current | 50 | 2.776 / 3.052 | 4.129 | 0 / 0 |

Median CPU use over seconds 15–54 was 99.5% with ordinary scheduling and 48% with two files. The 138.7 ms cycle used 5.6 ms of thread CPU and recorded one collection. The remaining 133.1 ms cannot all be attributed to one cause. Use `npm run test:preview` when testing alongside play. Additional browser checks overlapped the two-file suite after the timed traces.

The separate [camera replay](scheduling-0440.md#work-removed) alternated the direct height function and the existing per-view sampler for 6,000 frames per trial. Median CPU in microseconds per frame was 2.322 → 0.268 in Sanctuary, 2.225 → 0.256 on the ridge, 1.086 → 0.410 on the stairs and 1.026 → 0.237 at Harrow Dell. Stationary cases required ten terrain evaluations instead of 60,000, or twelve instead of 72,000 on the stairs. The moving control still evaluated all 60,000 samples and measured 3.070 → 3.154 µs/frame.

Four Chrome Low runs started the first 22 sorted test files before two 3.5-second standing windows each. All four jobs passed in the order ordinary, two files, two files, ordinary. The 837 ordinary and 836 two-file intervals peaked at 16.8 ms. The longest callbacks took 6.1 and 6.8 ms respectively. There were zero long tasks or hidden callbacks.

## Build and verification

The first seven focused regressions failed on the preceding code. The task scheduling and shader discovery examples were added and observed failing before the corresponding changes. The unchanged first-use browser assertion ruled out warming programs during sign-in. An early workspace-wide BDD check also found an outdated architecture inventory and two missing steps for separate art-tool work then in progress. The combined checks below include the completed definitions.

- Both `npm test` and `npm run test:preview` passed **1,834 tests**, zero skipped, in 79.5 and 216.1 seconds. All **340 executable scenarios** passed. The [source map](../guide/source-map.md) covered 996 files in the timed snapshot. The audit found 509 source entries, 474 reached by the browser and 141 by the host, including 110 shared. Simulation reaches 105. No unreachable entries or cycles were reported.
- Chrome passed mobile startup, tablet menus, quality switching, contact, trees and local diagnostics in both languages. Chrome ran regional, discovery, forks and delivery journeys under both suite runners. Additional checks passed for upgrade from local 0.43, reconnect, roster, trade, rifts with keyboard and touch, gamepad and controls. WebKit passed the upgrade, regional, discovery, forks and delivery journeys.
- Forcing all three bitmap requests to fail in each engine still produced exactly three original 1,774 × 887 unflipped uploads at level zero with no WebGL or page error, followed by cover release. Nine sound checks exercised normal entry, repeated taps, mute, hiding and resumption, plus a Chrome routing rejection. Context states and cue scheduling cannot verify speaker output.
- The combined build and matched renderer build produced the same bundle digest, including the independent art-tool changes present in the checkout. The previous and revised bundles contained 17 JavaScript assets each. Summed gzip level six sizes were 1,044,367 and 1,044,764 bytes, up 397 bytes. The existing Vite chunk-size warning remains.
- A separate combined run reached the world at 1,324 / 1,355 ms on WebKit tablet / desktop and 1,115 / 1,112 ms on Chrome. The ordinary startup repeats peaked at 56 / 81 and 66.7 / 66.7 ms respectively. The combined Low map entered in 767 ms and finished with 475 live buffers. Its separate combat route recorded 60 fps in all four phases.

The local preview uses `assets/index-aiiDgRfd.js` and `assets/view-DOuFv8x9.js`. The bundle digest is `060e63504ed6af0ce05408da651a9a9289717ea10514afc1e2597d1f8ab4076e`. The source fingerprint for the timed combined run was `503d9d611921e48644a6272c8afdc771e62fba09bc481e9233e7ae569c329137`. Android remains at 0.44.0, build 4400. Local raw reports and the diagnostic harness patches use the ignored `test-results/scene044-` prefix.

### Later workspace verification

After the timed queue finished, the shared checkout gained new Blender tests and authoring tools. A check against the timed source fingerprint and bundle confirmed the earlier 340 scenarios, guide and Vaultbench checks. The later combined checkout passed 341 scenarios, localization, Android alignment and 36 focused runtime tests. The refreshed npm build produced the same bundle bytes and retained all 34 existing captures eligible for housekeeping. At the later workspace check, the only missing Vaultbench link was from the separate DD-097 authoring requirement to `vault/design/blender-workshop.md`. The timing, test counts and source fingerprint above refer to the verified performance snapshot. The later tool changes left the production bundle unchanged.

### Limits and next checks

This was automated local testing on AC power. The timed queue finished at 00:26 UTC on 30 December. All recorded power checkpoints showed AC. No human sessions, physical Safari, iOS or Android device measurements, external load, hosting, remote CI, store actions or signed builds are included. Keep 200 seats and zero added cost.

Use the [device checks](#device-checks) on a real phone and Mac Safari. Prioritize a cold desktop Chrome trace around the late texture submissions and a WebKit trace of the reflection pass. Check frame timing alongside total time, memory after reopening portraits, audible first cues and returning from the background. The median Chrome desktop gap increased by 16.6 ms. Before changing the upload strategy again, compare the cost of the seven other 1,024-pixel surface maps immediately after linking and the peak resident memory needed to stage them. Keep ordinary image fallback and the mobile Low texture tier. There is no evidence here to justify cutting patrol visibility, lowering resolution, skipping reflections or allowing character admission earlier.
