---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# CPU scheduling and standing frames · 0.44.0

29 December 2026 · [Play locally](http://127.0.0.1:4440/) · [Earlier WebKit and Chrome run](webkit-0440.md) · [Earlier 510 ms sample](timing-0440.md#reading-the-510-ms-sample)

**For play alongside tests, use `npm run test:preview`.** The [current host](#competing-work) went from ten delays over 50 ms in 2,400 cycles to zero. The [standing comparison](#standing-in-chrome) found avoidable work but did not reproduce the earlier 100 ms interval on the original build. Both [200-seat checks](#two-local-200-seat-runs) delivered 600 updates per player in a minute. Physical device checks remain open.

## What changed

- [DD-027](../requirements/DD-027-repository.md) gives the editor's **All tests** task a [two-file limit](../design/architecture.md#testing-beside-the-preview). The terminal equivalent is `npm run test:preview`. Both this command and `npm test` select the complete suite. The latter keeps the ordinary Node scheduling used by CI. The application never sets process priority or changes power settings.
- [DD-050](../requirements/DD-050-displays.md) removes repeated [camera terrain calculations](../design/ground-sampling.md#standing-still) and [writes to unchanged controls](../design/renderer-pacing.md#standing-controls). No change to world distances, traffic, visibility, controls, quality, WebGL timing queries, draw cadence, simulation, saves or admission. A locally busy CPU can still leave a frame or server task waiting.
- All runs used the existing Mac and local tools. Comparisons refer to Apple M2 Pro, Node 26.15.1 and external power. Browser layouts are desktop emulation. The tests used synthetic accounts and disposable worlds. No live or paid service was involved.

## Standing in Chrome

The [earlier observation](webkit-0440.md#patrols-travel-and-combat) was one 100 ms callback interval among 204, with 16.8 ms p99. Its trace did not include the time of entry to the delayed callback or a matching long task. Three repetitions of the unchanged [production route](../../tests/render-profile.mjs) on power each achieved 60 fps with a 16.8 ms maximum. The original cause remains open.

Including the [paired route](#patrols-map-and-combat), four full runs per build each saw 60 fps, a 16.8 ms peak and no hitch in 836 standing intervals per build. Standing median draws and triangles were unchanged at 86 and 248,611. The median cumulative Chrome script time per 3.5-second stand fell from 359.05 to 301.08 ms. The ranges overlapped at 356.19–409.22 and 267.83–362.53 ms. Exploration script time rose from 305.24 to 310.78 ms and combat fell from 464.57 to 444.19 ms. These are elapsed script measurements with real-time inputs and changing background activity. The windows are short and the separately instrumented controls below varied in both directions. Operation counts are the clearest evidence of the improvement.

### Separate callback time from time between callbacks

Use the cached entry of the Low touch route in a new Chrome process for each mode, in the same order on each build. Use a fresh loopback account at level 10, 1097 × 659 CSS pixels, device scale 1.75, fixed quality 0.75, 822 × 494 drawing buffer and the landscape camera. Stand in Sanctuary for three 3.5-second windows per mode, returning to diagnostics in between. The two instrumented modes enable the local profiler. In the second one return null only for `EXT_disjoint_timer_query_webgl2`. Leave the local profiler stopped for the third mode.

A temporary test harness wrapped page animation callbacks while the independent interval observer used the original function. It recorded callback start and end times, visibility, long tasks and long animation frames. It timed existing WebGL extension and query calls, program links, program parameter reads, buffer updates and texture image calls. It counted DOM mutations by attribute name. It did not issue additional GPU queries or read pixels. A callback span includes any time the thread spends waiting inside it. The gap until the next callback includes normal refresh wait, browser work and scheduling. Neither measures CPU execution alone.

| Mode, earlier → current | Intervals per build | Max interval ms | Max callback work ms | Max between callbacks ms | Median of callback p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Profiler with GPU | 627 | 16.8 → 16.8 | 3.6 → 3.7 | 16.5 → 16.6 | 2.6 → 2.8 |
| Profiler without GPU | 627 | 16.8 → 16.8 | 3.3 → 3.6 | 16.3 → 16.6 | 2.6 → 2.6 |
| Profiler off | 627 | 16.8 → 16.8 | 3.2 → 3.2 | 15.9 → 16.7 | 1.8 → 2.2 |

All 3,762 intervals were free of a 50 ms gap. Neither version recorded a hidden callback, a long task, a long animation frame or a new program link. Each GPU-enabled group recorded 54 query parameter calls. The longest observed WebGL call among the sampled methods was about 0.1 ms in every group. The browser does not supply precise timing below that scale here. This does not rule out an intermittent driver wait, collection or scheduling interruption. The small variations in callback time give no basis for a whole-frame speedup claim.

### Standing while other tests run

After the full comparisons, start the first 22 sorted `tests/*.test.js` files on the first standing window of a fresh Chrome session. Leave GPU profiling enabled and observe two 3.5-second windows during each job. Run ordinary scheduling, two files, two files, then ordinary scheduling. Wait for the whole subset to finish before starting each new session. This short competing workload is separate from the [full suite with host replays](#competing-work).

Both settings delivered 836 standing intervals apiece, each with a 16.8 ms maximum. The longest observed page callback took 3.7 ms with ordinary scheduling and 3.2 ms with two files. No hidden callback, long task, long animation frame or sampled WebGL call over 0.1 ms at timer precision was observed. Machine utilization reached 100% in both ordinary jobs. This short burst did not recreate the earlier Chrome pause.

The eight full standing samples, 18 separately instrumented quiet windows and eight windows during competing jobs covered **7,106 intervals** in all. None reached 50 ms. This combines both versions and several test conditions, so it cannot estimate a real user's chance of seeing a pause.

### Work removed

Across the nine windows per build the attribute observer counted 476 → 0 writes to `data-do` and 802 → 162 to `hidden` across the document. Combined writes fell 87.3%. Other changing elements still update. The [browser regression](../../tests/local-profile-browser.mjs) first recorded unchanged values written to the signature button, quest and rift alert while standing. It passed in English and Czech after the change. The signature example also failed with three writes where only the correction should have been necessary. Visibility and shortcut text are checked on the current elements, so changing a school, starting a cooldown or changing the active quest can still update the control in the same HUD pass.

The [camera scenario](../../tests/frame-steps.js) failed with 20 height evaluations instead of ten after the tide rose. A turn now refreshes all nine changed probes. The separate [bounded storage test](../../tests/ground-sampling.test.js) failed with 26 evaluations instead of 14 for two frames with an extra probe. The updated view keeps 288 bytes of double-precision coordinates and heights plus the sampler object. A further 600 poses agreed exactly with direct terrain calls across Sanctuary, a ridge, castle stairs, Selka and Harrow Dell. Both wall checks still ran on every landscape frame. The tests cover movement of Number.EPSILON, a changed boom, zoom, entry, orbit, rising water and vertical lift.

A temporary Node replay ran the target and [rig](../../src/render/camera.js) with real lens clearance, comparing a direct call to [height](../../src/world/terrain.js) with the per-view sampler. Use 6,000 frames per trial, landscape mode, zoom 1, aspect 1.66, 1/60 s steps and a cut on frame one. Reverse order each trial, discard two warm-ups and take the median of seven thread CPU measurements. The coordinate sums matched in every pair. These are **microseconds** for the camera calculation only.

| Route | Terrain evaluations per 6,000 frames | CPU µs/frame |
| --- | ---: | ---: |
| Sanctuary (0, 0) | 60,000 → 10 | 2.333 → 0.246 |
| Ridge (−125.25, 0.02) | 60,000 → 10 | 2.223 → 0.240 |
| Castle Veyr stairs (interior centre, −6.5) | 72,000 → 12 | 1.081 → 0.421 |
| Harrow Dell (74509, −108) | 60,000 → 10 | 0.943 → 0.250 |
| Walking and orbiting around Sanctuary | 60,000 → 60,000 | 3.091 → 3.144 |

For frame index i starting at zero, the moving control used x = 12 sin(0.012 i), z = 13 sin(0.01 i) and an orbit increment of (0.001, 0.00001). The approximately 0.05 µs extra cost when all samples miss also appeared in calibration. The stationary savings are too small to explain a 100 ms interruption.

## Tablet and desktop

Follow the [frame procedure](../guide/frame-time.md#first-turn-and-impact) with fresh accounts on WebKit 27.2 and Chrome 159.0.8154.113. The tablet was 1194 × 834 with a 1194 × 834 game buffer, desktop 1440 × 900 with an 1800 × 1125 buffer. Device scale was 2. Compare the ordinary [previous measurements](webkit-0440.md#browser-runs-on-external-power) separately from the injected impact.

| Ordinary profile | Entry ms | Arrival fps | Standing fps / max ms | Moving, turning and casting fps | Moving p95 / max ms | Load peak ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WebKit tablet | 1,997 | 60 | 60.1 / 19 | 60 | 18 / 24 | 129 |
| WebKit desktop | 1,454 | 60 | 60.1 / 18 | 60 | 18 / 25 | 136 |
| WebKit tablet repeat | 1,432 | 59.7 | 59.9 / 23 | 60 | 18 / 23 | 127 |
| WebKit desktop repeat | 1,472 | 59.8 | 59.9 / 25 | 60 | 18 / 28 | 138 |
| Chrome tablet | 1,655 | 60 | 60 / 16.8 | 60 | 16.7 / 16.8 | 216.6 |
| Chrome desktop | 1,609 | 60 | 60 / 16.8 | 60 | 16.8 / 16.8 | 183.3 |

Every active interval included a draw across 5,206 WebKit and 2,618 Chrome observations. Blank tabs supplied roughly 60 Hz. Straight movement held 60 fps in all six runs. WebKit's longest moving gap was 28 ms, compared with 27 ms in the previous evaluation. Chrome's active maximum was 16.8 ms. The two arrival observers start at different points. WebKit's callback sampler saw gaps of 86, 60, 66 and 63 ms at entry while its draw-only series peaked at 42 ms. Each WebKit load had four or five intervals above 50 ms, each Chrome load three. The first WebKit tablet entry was 554 ms slower than its earlier measurement and 565 ms slower than this repeat. Initial rendering and uploads can still pause.

The separate first-use tests on both WebKit layouts confirmed that all three programs linked and discovered uniforms during loading, then drew during play. With the injected impact and probe enabled, WebKit tablet movement held 60 fps. Desktop standing reached 58.3 fps with a 47 ms maximum and movement reached 58.5 fps with a 35 ms maximum. The ordinary desktop repeats above did not reproduce that slowdown. The additional Chrome tablet impact probe also confirmed positive draws of all three prepared programs.

### Patrols, map and combat

The [22-second Harrow Dell comparison](../../tests/patrol-frames.mjs) used the same saved mage at (74509, −108) with 120 HP and two nearby scouts. The fixed Low drawing buffer remained 822 × 494. Both versions ran at 60 fps with a 16.8 ms maximum, 32 mean draws and 110,968 median triangles.

The [four-stop route](../../tests/travel-profile.mjs) held the map for 350 ms at each stop through Veilfall, Sanctuary, Wyrmwater and back. The longest active gap was 23.1 → 21.6 ms. First draw after receipt peaked at 21.7 → 19.5 ms. There were 15 → 16 longer gaps behind the map or crossing a transition, none above 50 ms during active play. Both entries used 79 linked programs and 373 live buffers. Both peaked at 525 buffers and ended at 475. Three additional rounds peaked at 21.5 ms in active play. The last two rounds each created and deleted 250 buffers and linked zero new programs. These short visits cannot rule out memory growth in a longer session.

The [paired Chrome Low route](../../tests/render-profile.mjs) entered in 1,716 → 1,583 ms and re-entered in 1,485 → 1,439 ms. The two mages walked 14.50 and 14.21 m respectively. Each cast eight spells, confirmed three hits and received 88 combat updates. Combat traffic was 34,542 → 33,558 bytes. Real-time inputs and packet boundaries can vary. Use the [deterministic comparison](#combat-and-traffic) for traffic savings. Both held about 60 fps with a 16.8 ms maximum across standing, exploration, combat and menus.

## Device checks

**English.** Start in Sanctuary on external power. Record device, browser, preset and whether the local suite is running. Stand still for one minute and watch the clock, nearby creatures and warnings. Turn, walk, tap the quest and cast a signature if learned. Watch the shortcut count down and return. Look down a stairway and across Selka's rising water. Repeat after reloading. In Settings record the longest interval and freeze count. Report whether a pause happened during loading, while standing or when turning. Leave out account details.

**Česky.** Začněte u svatyně s připojeným napájením. Poznamenejte si zařízení, prohlížeč, nastavení grafiky a zda na počítači běží testy. Minutu stůjte a sledujte hodiny, okolní tvory i varování. Otočte se, popojděte, klepněte na úkol a použijte zvláštní kouzlo školy, pokud ho znáte. Sledujte odpočet a návrat klávesové zkratky. Podívejte se dolů po schodech a přes stoupající vodu v Selce. Po obnovení stránky postup zopakujte. V nastavení zapište nejdelší snímek a počet záseků. Uveďte, zda k prodlevě došlo při načítání, při stání nebo při otočení. Údaje o účtu vynechte.

## Host replays on external power

The host files match the preceding 0.44.0 client evaluation. For the timing pairs only, the reference restores the [original neighbour search](timing-0440.md#remove-wasted-searches) in a temporary 0.44.0 tree. The following tables measure retained gains. The camera, HUD and editor edits cannot speed up an isolated host.

### Roads

Run [200 observers](../../tests/patrol-profile.mjs), half packed, two 50 ms steps per broadcast. Warm up for 200 cycles. Alternate the first side each cycle and report the median of three paired trials per length. Durations are milliseconds per broadcast.

| Cycles | Bytes/s both | Median thread CPU | CPU reduction | Median projection | Elapsed p95 | Elapsed p99 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 600 | 369,699 | 3.145 → 2.427 | 22.8% | 2.120 → 1.416 | 4.058 → 3.274 | 4.486 → 3.499 |
| 1,200 | 369,814 | 3.176 → 2.458 | 22.6% | 2.137 → 1.406 | 3.826 → 3.084 | 4.179 → 3.335 |

No paired cycle exceeded 50 ms. The maximum was 15.323 ms. Two single-host traces of 1,200 cycles peaked at 6.800 and 4.935 ms. Separate audits matched all 440,000 decoded road views including warm-up. The world held 208 distinct scouts. From the fourth cycle every decoded road view showed two live enemies without aggro. The scouts had no attacks or aggro at the end and all traders finished at full health and out of combat.

### Combat and traffic

Use the same [five workloads](../../tests/network-profile.mjs), 200 mages, 20 warm-up and 60 measured broadcasts each. Three fresh-process pairs reversed order on the middle trial. Three other pairs alternated by broadcast in one process, sampling thread CPU across projection and recipient encoding, including acknowledgements. Simulation and decoding are separate. Report the median of each run statistic.

| Workload | Fresh mean ms | Fresh p95 ms | Paired mean CPU ms | Paired p95 CPU ms | 0.43 → both 0.44 hosts Mbit/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| City | 2.285 → 2.370 | 3.076 → 3.320 | 2.437 → 2.397 | 3.399 → 3.353 | 29.451 → 27.794 |
| Distributed | 4.712 → 4.452 | 5.699 → 5.553 | 4.764 → 4.504 | 5.988 → 5.576 | 12.771 → 11.963 |
| Drowned Mill | 2.297 → 2.274 | 3.141 → 3.234 | 2.329 → 2.356 | 3.356 → 3.216 | 38.840 → 34.371 |
| Siege | 2.632 → 2.601 | 3.544 → 3.226 | 2.723 → 2.710 | 3.672 → 3.547 | 43.901 → 28.249 |
| Slow reader | 4.442 → 4.051 | 5.387 → 4.972 | 4.874 → 4.574 | 6.084 → 5.735 | 12.823 → 12.010 |

The city and mill fresh-process p95 increased by 0.244 and 0.093 ms against the original search. In the paired trials both CPU p95 values fell, while the mill mean rose 0.027 ms. Small timing differences vary. Three separate audits against the original host, previous 0.44.0 build and 0.43.0 reference matched outcomes and reconstructed views, including events and acknowledgements, over 79,984 messages each including warm-up. Both 0.44 comparisons preserved measured payload bytes exactly, retaining the 5.6–35.7% savings over 0.43. The slow-reader run withheld twelve measured sends and used six resets.

The [1,000-mage calculation](../../tests/replica-profile.mjs) used three pairs without sockets. Mean cycle time was 21.57 → 21.73 ms and p95 was 25.31 → 26.89 ms around 165.28 Mbit/s. This synthetic exercise cannot justify increasing admission above 200.

### Simulation, saves and geography

Three [simulation pairs](../../tests/simulation-profile.mjs) matched 400 event batches, five worlds and five snapshots per pair. Mean steps in ms were 0.174 → 0.170 at Sanctuary, 0.665 → 0.680 for 1,146 quiet foes, 1.824 → 1.821 for 1,146 moving foes, 3.084 → 3.132 with staggered Arc Bolts and 2.657 → 2.605 with active trails and camps. The largest room was 339,958 bytes both ways, taking 1.796 → 1.722 ms to encode and 4.763 → 4.641 ms to restore.

Five cold process pairs opened all ten atlas sheets in 13.81 → 13.66 ms with 2.77 MiB of heap growth. Obstacle registration took 14.26 → 14.41 ms. Atlas through first Mireth collision took 20.50 → 19.88 ms with 6.64 → 6.61 MiB. The [survey](../../tests/world-scale-profile.mjs) matched 238,476 grading cells and heights and all 772 prior gate routes against 0.43.0. It covered all 64 outer walking legs, 56 village approaches and 20 rear tomb walks.

## Two local 200-seat runs

Use the [same two direct WebSocket exercises](webkit-0440.md#two-direct-200-player-runs) with 30 Hz requested input sampling, normal play commands and 60 measured seconds of mixed activity after setup. Run the ordinary test first, then enable simulation tracing with a fresh world. Before the second test, the idle check waited 41 seconds for three consecutive machine CPU samples at or below 35%. Those samples measured 23%, 27% and 25%.

| Measure | Ordinary | With simulation tracing |
| --- | ---: | ---: |
| Receiver p95 / p99 / maximum gap ms | 104.2 / 112.4 / 135.8 | 103.8 / 109.5 / 113.5 |
| Crowd maximum gap ms | 135.8 | 108.1 |
| Worst tick p95 ms | 12.2 | 14.8 |
| Peak event-loop delay ms | 63.3 | 37.2 |
| Host peak MiB | 259 | 244 |
| Observed sampling Hz | 29.5 | 29.6 |
| Payload Mbit/s | 23.5 | 23.4 |
| Received per player | 600 | 600 |
| Successful saves | 34 | 30 |
| Matching restored progress records | 200 | 200 |
| Median machine CPU including setup | 47% over 92 samples | 27% over 91 samples |

Each test admitted 200 players and refused client 201. All players moved and cast. Both passed six activity windows with 100% world speed, 1,200 steps, 120,000 sends, no skipped sends, no unexpected disconnects, no failed saves and no host warnings. Both shutdown checkpoints restored every hero. The first run's event-loop peak was higher than in the [earlier run](webkit-0440.md#two-direct-200-player-runs), and both real-time payload rates were slightly higher than its 23.3 Mbit/s. These are run-to-run variations on identical server code, with different input and activity timing.

The first run included one-second machine usage as high as 100%. The second peaked at 74%. On the second run, the slowest simulation step took 5.1 ms, including 2.8 ms on projectiles, 1.3 ms on players and 0.6 ms on enemies. It occurred about 11 seconds after timing began, separate from the longest receiver gap at 7.4 seconds. No slow cycle record was triggered. Background activity differed between trials. There is no evidence that enabling tracing improves delivery.

## Competing work

The current 0.44 host spent more than 50 ms elapsed in 10 of 2,400 measured cycles with the ordinary test runner. The [two-file editor run](../design/architecture.md#testing-beside-the-preview) recorded **zero of 2,400**, with the same 369,814 bytes/s in all eight traces. The old search registered nine and one, respectively. All runs used external power.

Follow the [earlier procedure](timing-0440.md#repeating-the-competing-workload). Launch `npm test` and the four successive Chrome journeys for regional hunts, discovery, forks and delivery. At offsets of 5, 20, 35 and 50 seconds from launch, run `VELTHRAIN_STALLS=1 node tests/patrol-profile.mjs 1200`. Use the original search via `VELTHRAIN_CANDIDATE` only for the middle two. Let both jobs finish. Repeat using `npm run test:preview` and the same journeys. Actual start offsets follow. The replay runs as fast as possible. Its elapsed times measure work and waits inside one simulated cycle, independent of the live room timer.

| Runner | Host | Start second | Elapsed p95 / p99 ms | Maximum ms | Over 50 / 100 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Ordinary | Current | 5 | 25.454 / 48.840 | 163.939 | 10 / 4 |
| Ordinary | Original | 21 | 19.589 / 45.923 | 141.000 | 9 / 1 |
| Ordinary | Original | 35 | 7.473 / 12.458 | 38.813 | 0 / 0 |
| Ordinary | Current | 50 | 6.889 / 10.318 | 29.216 | 0 / 0 |
| Two files | Current | 5 | 4.470 / 5.970 | 11.924 | 0 / 0 |
| Two files | Original | 20 | 5.666 / 8.728 | 55.979 | 1 / 0 |
| Two files | Original | 35 | 5.376 / 7.590 | 19.249 | 0 / 0 |
| Two files | Current | 50 | 4.166 / 6.216 | 14.838 | 0 / 0 |

During seconds 15–54, median machine CPU use was 98.5% with ordinary scheduling and 57.5% with two files, including unrelated applications. The slowest current cycle used **6.5 ms of thread CPU in 163.9 ms elapsed**. Simulation used 1.6 ms in 21.9 ms, projection 4.9 ms in 142.1 ms, rounded separately. The process recorded 30 involuntary context switches. No collection overlapped this interval. In the two-file comparison, the one 56 ms original-search outlier used 5.1 ms of thread CPU with 36 involuntary switches and no overlapping collection.

Both runners passed all 1,801 tests without skips. The tradeoff was duration. The ordinary suite took 82.1 seconds and the preview suite took 217.8 seconds. Additional functional checks overlapped the latter after the timed traces. Use the preview option when sharing CPU with gameplay and `npm test` when fastest test completion matters.

No individual cycle in the eight traces used more than 8.613 ms of thread CPU. The difference between elapsed time and thread CPU includes waiting. Process-wide context switches are supporting evidence for contention, without identifying every individual thread or the exact cause of the earlier [510 ms pause](timing-0440.md#reading-the-510-ms-sample). The suite runs different tasks at each offset. The [quiet pairs](#roads) are the appropriate comparison for the search itself. Keep gameplay timing and the 200-seat limit unchanged.

## Build, verification and limits

The [earlier bundle](webkit-0440.md#build-verification-and-limitations) was verified and copied before editing. The frozen local version remains 0.44.0, entry `assets/index-CdCC-dDo.js`, source fingerprint `facb100403d497284c32bec77c615af3b6fe89df234bbde5bf0bfcd5d9ad960b`, bundle digest `a79fe355136f3c4986ee19f3b6fdf2220ed07406db7d865ab7dbf0f8fe5b41d2`. The rendering chunk grew from 720,689 to 720,971 bytes and the entry from 484,012 to 484,142 bytes before compression. The existing large chunk warning remains. Android alignment is 0.44.0 (4400).

Changes are confined to client code, local commands, tests and documentation. The repository example first failed because the editor ran the unbounded suite. Both [editor and terminal](../design/architecture.md#testing-beside-the-preview) now use the same test file list, with the smaller worker count scoped to preview testing. All 322 executable examples and 48 focused tests passed. Vaultbench, localization and the [976-entry source map](../guide/source-map.md) passed their checks. The audit found no cycles or unreachable modules.

All 11 isolated upgrade and rollback drills passed, including the saved 0.43.0 baseline. Nine regional homes passed in solo, invitation and public play with reloaded attempts, expiries and paired claim checks. Chrome passed English and Czech startup and recovery, camera contact, trees, diagnostics and quality switching. Fixed Balanced, adaptive Balanced and fixed Low each had zero new links across the synthetic stall control.

There were 26 successful functional browser runs, counting each script invocation once and excluding timed profiles. Chrome ran the five checks above, two runs each of regional, discovery, forks and delivery, plus release, reconnect, roster, trade, rifts, touch rifts, gamepad and controls. The latter covered 20 phone and tablet sizes. WebKit ran release, regional, discovery, forks and delivery. Both browser engines preserved a solo mage through update from 0.43.0, rollback and a second update.

Only automated local tests ran. Physical iOS Safari and Android checks, cold native driver caches, thermal behavior and long sessions remain open. No human, WAN, two-hour endurance or remote testing, CI, signed build, store action, deployment or hosting change. Local capacity remains 200 at zero additional cost. To undo the client change restore the previous matching client bundle. The editor command can be reverted separately. No data migration is needed.
