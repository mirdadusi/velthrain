---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# CPU pauses and browser timing · 0.44.0

This investigation predates the [WebKit first-use changes and powered rerun](webkit-0440.md). Its build identifiers and timings describe the earlier evaluation.

29 December 2026 · [Local preview](http://127.0.0.1:4440/) · [Original 0.44 results](performance-0440.md) · [Test route](world-0440.md)

On [external power](#recheck-on-external-power), Chrome returned to 60 fps with the same client. The [road search](#powered-road-replays) used about 24% less median thread CPU at unchanged traffic. The original 510 ms pause used 8.5 ms of thread CPU. [Limiting concurrent tests](#repeating-the-competing-workload) kept the local preview workload responsive in the repeat. Long receiver gaps under load and [first-use WebKit pauses](#webkit-follow-up) remain risks.

## Reading the 510 ms sample

The archived [contention test](performance-0440.md#patrols-and-competing-work) ran 1,200 simulated broadcasts as quickly as possible during the full suite and browser journeys. It used no sockets, timers for the realm clock or save writes. Its 510.084 ms maximum was elapsed time. The same cycle used 8.5 ms of thread CPU, leaving approximately 501.6 ms outside that CPU measurement. No recorded collection overlapped it. Across all 1,200 cycles the largest thread CPU time was 18.372 ms. The projection maximum and simulation maximum in that original trace were independent. They cannot establish where that particular wait occurred.

[DD-006](../requirements/DD-006-capacity.md) now records both phases of the same slow cycle, elapsed and thread CPU times, and process-wide involuntary context switches. The first example lost the phase information. The [updated replay](../../tests/patrol-profile.mjs) reports these figures only in diagnostic mode, excludes warm-up and preserves the strict threshold above 50 ms. Without thread counters the report omits the uncharged time. A process switch can involve another thread. This is evidence for contention, insufficient to identify a specific process or prove a cause.

A repeat during variable background work and a paired replay recorded four intervals above 50 ms. The longest was cycle 835 at 66.3 ms. Simulation used 4.0 ms CPU in 32.9 ms, projection 8.4 ms CPU in 33.4 ms. This leaves 53.9 ms outside thread CPU. The process registered 74 involuntary switches, with no collection overlapping this cycle. This workload differs from the original suite overlap.

## Remove wasted searches

A Node CPU profile of the original host placed nearby scene and mage selection among the largest contributors. In the [DD-077 regression](../requirements/DD-077-zones.md), each isolated group searched 289 map cells. Nearby mages are chosen from complete rings of six-metre cells, retaining up to twelve regular neighbours plus priority roles. Empty cells beyond the first two rings were expensive on long roads.

The [new search](../design/world-zones.md#isolated-travellers) first evaluates the normal rings. It can stop after nine checks when a conservative 48 m lookup proves all possible neighbours have already been included. This lookup is shared for one zone and broadcast and runs only when needed. It cannot change order, move the boundary or hide a priority player. All 100 isolated groups passed the nine-cell bound. A new neighbour exactly 48 m away appeared. Another 1 mm outside did not. A less isolated group can still examine all 289 cells and pay for the extra index.

## Paired road trials

Node 26.15.1 on an Apple M2 Pro. Run the pre-change 0.44 host and the optimized host in alternating order within each measured cycle. Each trial uses the same 200 observers, half packed, two 50 ms steps and 200 delivered frames. Exclude 200 warm-up cycles. These are medians of the corresponding statistics across three pairs at each length. System load and available power varied. Compare within each pair, separately from earlier quiet timings.

| Cycles | Bytes/s both hosts | Median thread CPU ms | Reduction | Median projection ms | Total p95 ms | Total p99 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 600 | 369,699 | 6.659 → 5.096 | 23.5% | 4.572 → 2.924 | 9.101 → 7.158 | 9.827 → 7.904 |
| 1,200 | 369,814 | 6.340 → 4.820 | 24.0% | 4.329 → 2.820 | 9.630 → 7.357 | 10.503 → 7.997 |

Only the last 1,200-cycle pair had intervals above 50 ms, two before and three after. No interval exceeded 100 ms. Three earlier 600-cycle pairs with less competing work yielded median CPU of 3.098 → 2.404 ms. The reductions preserve every scout, position, update cadence and the 55.8% traffic saving relative to the original 0.43 build. Faster lookup reduces CPU demand. It cannot guarantee that the scheduler gives the host time to run.

## Browser controls

[DD-050](../requirements/DD-050-displays.md) now distinguishes visible animation callbacks from frames with a WebGL draw. The original measurement alone could not distinguish a 30 Hz source from drawing every second callback at 60 Hz. The [new profiler](../../tests/frame-profile.mjs) measures an empty visible page before login, waits for ten warm-up callbacks, samples 100 intervals, then measures active play in the same viewport. A regression separates hidden and panel gaps from active intervals. All of this runs in tests only.

At low battery charge the reported display mode was 120 Hz and the system low power mode flag was off. The developer Mac delivered 30 callbacks per second to visible empty Chrome pages at 1097 × 659 and 1440 × 900. On the same machine WebKit delivered 60.1 to its empty desktop page. Repeated Chrome controls stayed at 30. The display mode is neither an application target nor a guarantee that a browser will schedule every refresh. No client timers, renderer quality, browser preferences or system power settings were changed.

A short tablet arrival during the decoder audit, on battery at 2–3% charge, recorded 30 Hz blank and 29.7 Hz active callbacks in Chrome 159. All 192 active intervals drew a frame. One active interval reached 66.6 ms and loading peaked at 850 ms. WebKit 27.2 measured 56.4 Hz blank and 20.6 Hz active. All 139 active intervals drew, but 40 draw gaps exceeded 50 ms. The active callback maximum was 214 ms. Neither browser skipped alternate callbacks to render at half rate. WebKit slowed during the scene under these conditions. The concurrent audit, low charge and loading work limit what these trials establish. These are desktop browser measurements at 1194 × 834 with touch emulation.

## Correctness and cost

Both [road audits](../../tests/patrol-profile.mjs) checked every view including warm-up. All 160,000 and 280,000 views matched. All 208 scouts appeared. No trader took damage or drew aggression. Two further 1,200-cycle standalone runs had zero intervals above 50 ms and maxima of 5.69 and 14.80 ms. These are unpaced host timings.

The [five battle replays](../../tests/network-profile.mjs) each used 200 mages with 20 warm-up and 60 measured broadcasts. Both comparisons, to the original 0.44.0 and to the optimized 0.43.0, matched the simulation digests, average visible counts and 79,984 reconstructed messages including events and acknowledgements. Twelve measured sends were deliberately withheld, followed by six resets. Total bytes exactly matched the original 0.44.0 in every workload.

| 200 participants | 0.43 Mbit/s | Both 0.44 hosts Mbit/s | Saving from 0.43 |
| --- | ---: | ---: | ---: |
| City | 29.451 | 27.794 | 5.6% |
| Distributed | 12.771 | 11.963 | 6.3% |
| Drowned Mill | 38.840 | 34.371 | 11.5% |
| Siege | 43.901 | 28.249 | 35.7% |
| Slow reader | 12.823 | 12.010 | 6.3% |

The first low-charge timing pass was unstable. Delivery p95 in the order above was 2.971 → 10.743, 5.639 → 12.499, 3.744 → 4.585, 4.052 → 5.148 and 6.968 → 7.346 ms. The separately launched 1,000-mage calculation shifted the other way at 76.87 → 44.33 ms mean, 138.40 → 51.01 ms p95, approximately 165.27 Mbit/s both ways. It opened no sockets. Separate process timings under changing load cannot establish a speedup or a stable regression. The alternating road replay keeps both versions close together in time.

The first [simulation pass](../../tests/simulation-profile.mjs) matched 400 event batches, five worlds and five saves. With 1,146 moving foes mean steps were 3.639 → 3.558 ms. The largest room was 339,958 bytes both ways. The simulation and checkpoint code did not change.

## Build and verification

The original 0.44.0 host has source fingerprint `6fe08d4b2f9a1d9bbaa91d17cf9b1ff8b89b3202cb3ad250794e081837dac052`. The current host and tests have fingerprint `910b04e7ccc3d95bd881ee30b7426bca9a41aefb1970c5bfe1ae02364db3f4d3`. Both builds have entry `assets/index-MJXEQ_19.js` and identical web bundle `9e9f5fc349219a68fadc2c25dad25136726a3ea33adfc15aa7a8b7bad58629be`. No visual or gameplay setting has been reduced. The local host on 4440 was restarted empty using the same isolated data and confirmed 200 seats. The other previews and live services were left alone. No deployment, store action, capacity change or additional cost.

The [source map](../guide/source-map.md) covers 975 entries. The source audit found no cycles or unreachable modules. Vaultbench, localization, all 317 executable examples and 20 focused stream tests passed. Android version alignment remains 0.44.0 (4400).

## Reproduce

Use the [original benchmark procedure](performance-0440.md#reproduce) with two trusted local trees. For the host change set `OLD` to the earlier 0.44 tree. For a comparison with the previous milestone use the 0.43 tree. A web client bundle alone cannot reproduce server differences. Keep the same Node version, viewport, display, power source and browser. Report drawn intervals and callbacks separately. The [local receiver exercise](../capacity.md#local-endurance) is a separate measurement from the unpaced CPU replay.

```sh
for count in 600 1200
do
  VELTHRAIN_BASELINE="$OLD" node tests/patrol-profile.mjs "$count"
  VELTHRAIN_BASELINE="$OLD" VELTHRAIN_AUDIT=1 node tests/patrol-profile.mjs "$count"
done
VELTHRAIN_STALLS=1 node tests/patrol-profile.mjs 1200
node tests/network-profile.mjs "$OLD" 200 60
VELTHRAIN_AUDIT=1 node tests/network-profile.mjs "$OLD" 200 60
node tests/simulation-profile.mjs "$OLD"
npm run profile:realm
npm run profile:frames -- tablet
npm run profile:frames -- mac
```

For a short arrival set `STARTUP_ONLY=1`. For WebKit repeat with `WEBKIT_BIN` pointing to its installed Playwright launcher. The first JSON record reports the empty page. Compare `callbacks.hz`, `callbacks.skipped` and `callbacks.drawHz` for each active phase. Keep loading and map panels separate. Compare the same camera and buffer before changing detail. Keep builds, other replays and the full suite out of the quiet baseline.

## Recheck on external power

The Mac issued its final battery warning at 2%. After the tests paused, the owner connected power. macOS confirmed AC power and charging at 11% before the rerun. The release check matched the same host and byte-identical web bundle. The local comparison tree used a copy of that bundle and the earlier host search restored from the saved source difference. Only `src/server/realm-stream.js` differed under `src`. No browser flags, system power settings or renderer changes were needed.

### Foreground frames

Chrome 159.0.8154.113 and Playwright WebKit 27.2 used fresh loopback accounts. The empty page ran at **60 Hz** in all four profiles. Chrome had run at 30 Hz even on an empty page on low battery. That change in browser scheduling explains the steady 30 fps ceiling. Other work and charging conditions varied between sessions, so these runs cannot identify an exact battery threshold or attribute every slow frame to power management.

| First powered profile | Entry ms | Arrival fps | Standing fps | Moving, turning and casting fps | Straight fps | Active intervals with a draw |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome tablet | 1,661 | 60 | 60 | 60 | 60 | 1,306 / 1,306 |
| Chrome desktop | 1,645 | 60 | 60 | 60 | 60 | 1,312 / 1,312 |
| WebKit tablet | 3,195 | 58.6 | 60 | 54.4 | 60 | 1,265 / 1,265 |
| WebKit desktop | 1,939 | 59.9 | 60 | 56.1 | 59.8 | 1,291 / 1,291 |

The fps columns use the original draw-only sampler. The last column uses the active callback sampler, which also excludes transitions. Chrome's longest active gap was 16.8 ms. Loading had three intervals over 50 ms on tablet and two on desktop, with maxima of 183.4 and 200 ms. WebKit had a separate delay while moving. The longest draw gaps were 472 and 308 ms, and one WebGL `getProgramParameter` call in each movement phase took 408 and 239 ms respectively. The host replay and the WebGL measurements run in separate processes at different times.

### Patrols, combat and map travel

- Both [Harrow Dell](../../tests/patrol-frames.mjs) runs on the 1097 × 659 touch profile held 60 fps for 22 seconds with zero gaps over 50 ms. Both kept 120 HP, two scouts in view, an 822 × 494 drawing buffer, 32 mean draw calls and 110,968 median triangles. The fixed 0.75 quality comparison provides a control for adaptive settings in the other profiles.
- [Real loopback accounts](../../tests/render-profile.mjs) travelled 14.21 m each and cast eight spells with three hits each. Standing, exploration, combat and menus all held 60 fps with p95 at most 16.8 ms. Combat delivered 35,323 bytes over 89 updates before and 32,288 over 87 after. This is a timed live exchange with different packet counts. The deterministic replay is the appropriate traffic comparison.
- [One map round](../../tests/travel-profile.mjs) with the 350 ms hold measured 368 animation intervals at p95 16.8 ms and 296 draw intervals at p95 67 ms. All 16 gaps over 50 ms occurred behind a map or across its boundary. The maximum active draw gap was 21.9 ms and the first draw after receipt took at most 19.8 ms. A separate three-round run had a maximum active gap of 21.3 ms. Live buffers went from 371 to a peak of 523 and ended each round at 473. The last two rounds each created and deleted 250 buffers and linked zero more programs.

### WebKit follow-up

Two additional tablet runs recorded the time, parameter and shader type of slow WebGL program queries in a temporary instrumented copy of the profiler. The first repeated the two casts. The second omitted only the two spell presses. Both linked 96 programs. The moving phase reached a maximum draw interval of 25 ms with casting and 29 ms without it. Both queried active uniforms on an instanced, double-sided standard material during the second turn. Each such call took 9 ms. These traces did not reproduce the original long calls, so they cannot identify the exact first-run material. There is no demonstrated reason to remove spell effects or force a different draw cadence. Check first-use WebKit shader delays separately from the sustained Chrome frame rate.

Repeating the ordinary WebKit movement test without the extra instrumentation also improved to 60.0 fps on tablet and 60.1 on desktop. Maximum moving gaps were 25 and 29 ms. The two initial long stalls remain relevant for first-use testing on real devices.

### Powered road replays

These runs repeated each length three times, alternating the order of the two hosts on each cycle. No other Velthrain tests were scheduled during these measurements. System background load still varied. Each table entry is the median of the three run statistics.

| Cycles | Bytes/s both hosts | Median thread CPU ms | Reduction | Median projection ms | Total p95 ms | Total p99 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 600 | 369,699 | 3.352 → 2.548 | 24.0% | 2.251 → 1.459 | 4.313 → 3.385 | 4.680 → 3.715 |
| 1,200 | 369,814 | 3.291 → 2.504 | 23.9% | 2.216 → 1.450 | 4.419 → 3.608 | 5.318 → 5.857 |

Median thread CPU was lower in all six pairs. The longer run's elapsed p99 rose by 0.539 ms even as its CPU p99 fell from 4.890 to 4.339 ms. Four pairs had no interval over 50 ms. In one 600-cycle pair each host had five such intervals, peaking at 161.0 → 196.9 ms. In one 1,200-cycle pair there were three → two such intervals. Two separate 1,200-cycle traces on the updated host had zero intervals above 50 ms, with p95 of 2.807 and 2.886 ms and maxima of 14.027 and 3.881 ms. Distinguish the repeated CPU improvement from a promise about rare pauses.

### Battle delivery, simulation and geography on power

Three further [network replay](../../tests/network-profile.mjs) pairs used fresh processes and reversed the version order on the middle pass. All six passes agreed on bytes, visibility, reset counts and outcomes. Results below are medians of run statistics. The measured interval covers public projection, private delivery and acknowledgements for 200 mages. It excludes the two simulation steps and receiver decoding.

| Workload | Mean delivery ms, before → after | Delivery p95 ms, before → after | Mbit/s both |
| --- | ---: | ---: | ---: |
| City | 2.518 → 2.406 | 3.460 → 3.232 | 27.794 |
| Distributed | 5.209 → 4.435 | 6.961 → 5.543 | 11.963 |
| Drowned Mill | 2.312 → 2.557 | 3.247 → 3.961 | 34.371 |
| Siege | 2.625 → 2.635 | 3.729 → 3.512 | 28.249 |
| Slow reader | 4.449 → 4.366 | 5.470 → 5.734 | 12.010 |

The distributed p95 fell by 1.418 ms. Boss and slow-reader p95 rose by 0.714 and 0.264 ms. One of the three optimized slow-reader runs reached 20.678 ms p95. The synthetic [1,000-mage calculation](../../tests/replica-profile.mjs) averaged 22.02 → 22.77 ms with p95 27.42 → 26.80 ms and approximately 165.26 Mbit/s in both versions. It does not open sockets or change admission.

All three simulation pairs matched the 400 event batches, five worlds and five snapshots per pair. Mean steps in ms were 0.179 → 0.172 at Sanctuary, 0.712 → 0.697 for 1,146 quiet foes, 1.812 → 1.796 for 1,146 moving foes, 3.279 → 3.338 with staggered Arc Bolts and 2.681 → 2.726 with active trails and camps. The largest room was 339,958 bytes both ways. It took 1.738 → 1.765 ms to encode and 4.699 → 4.794 ms to restore.

Five cold process pairs opened all ten atlas sheets in 14.24 → 13.66 ms with **2.77 MiB** heap growth both ways. The median time for obstacle registration across the ten lands was 15.16 → 14.33 ms. Atlas through first Mireth collision took 21.41 → 20.72 ms and 6.64 → 6.61 MiB. The [world survey](../../tests/world-scale-profile.mjs) matched all 238,476 grading cells and heights and all 772 prior gate routes against the retained 0.43 tree. The 64 outer walking legs, 56 village approaches and 20 rear tomb walks still ran.

### Paired combat delivery

To check the Drowned Mill and slow-reader results, a temporary instrumented copy of the network replay alternated the original and updated host in one process on each broadcast. It reversed the starting order in the middle trial. Each host ran 20 warm-up and 60 measured broadcasts per workload in each of three trials. Thread CPU covers projection through final encoding. The two simulation steps and receiver checks were outside this interval. Both hosts matched on total bytes, message counts, skips, resets, average visible counts and final simulation digests. The full view audit above was a separate run.

| Workload | Mean thread CPU ms | Thread CPU p95 ms | Elapsed delivery p95 ms |
| --- | ---: | ---: | ---: |
| City | 2.396 → 2.415 | 3.363 → 3.272 | 3.395 → 3.409 |
| Distributed | 4.747 → 4.397 | 5.954 → 5.340 | 6.051 → 5.375 |
| Drowned Mill | 2.417 → 2.355 | 3.351 → 3.127 | 3.448 → 3.130 |
| Siege | 2.651 → 2.687 | 3.527 → 3.559 | 3.549 → 3.623 |
| Slow reader | 4.554 → 4.173 | 5.612 → 5.224 | 5.737 → 5.331 |

These are medians of the three run statistics. The higher elapsed p95 at the mill and for a slow reader did not repeat under pairing. Mean thread CPU rose by 0.019 ms in the city and 0.036 ms in the siege. The clearest repeated benefit is in dispersed groups. These short trials do not establish an improvement for every kind of fight.

### Direct sockets under changing load

The first powered [mixed test](../../tests/realm-capacity.mjs) admitted 200 isolated local accounts and rejected connection 201. Each account received 586 updates in the measured minute, totalling 117,200. There were no skipped writes or unexpected disconnects. The clock advanced at 100.1%, all six activity windows met the short-run criteria, 21 saves succeeded and all 200 character progress records matched after restore. The workload recorded 22.7 Mbit/s. Fewer deliveries during catch-up make this figure unsuitable for estimating traffic savings.

The worst receiver p95 / p99 / maximum were 107.1 / 193.8 / **887.6 ms**. The longest gap occurred in the distributed phase, which had p99 of 290 ms. The crowd phase peaked at 135.5 ms. The worst server cycle lasted 596.3 ms and ended 20.398 s into measurement. It included 470.9 ms outside the update (including normal timer wait), 125.4 ms inside it and no synchronous save barrier. Four catch-up steps ran. The longest receiver gap ended at 20.687 s. The receiver runs on the same machine and includes processing and scheduling delays. Do not equate these two peaks. The host flagged tick, clock and event-loop warnings despite passing the short exercise. The system one-minute load average reached 49.21 during the run on this ten-core Mac. No Velthrain suite or browser workloads were launched alongside it.

For a second run, wait for the other tests to finish and three consecutive one-second samples at or below 35% aggregate CPU use. All three measured 14%. Run the same command with local phase tracing. Use a fresh path for the report inside `test-results/`.

```sh
report=$(mktemp "$PWD/test-results/realm-trace.XXXXXXXX")
VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 60 30 --play --soak --mixed --trace-simulation > "$report"
node tools/capacity-report.mjs --soak "$report"
```

| Same build, 200 local sockets | Higher system load | Quieter repeat with trace |
| --- | ---: | ---: |
| Worst receiver p95 / p99 / maximum ms | 107.1 / 193.8 / 887.6 | 104.4 / 108.5 / 150.4 |
| Worst tick p95 ms | 90.8 | 17.1 |
| Peak event-loop delay ms | 478.7 | 40.8 |
| Updates per player | 586 | 600 |
| Skipped writes / unexpected disconnects | 0 / 0 | 0 / 0 |
| Restored progress records | 200 | 200 |

Across 91 one-second samples including warm-up, aggregate CPU use had a median of 20% and the one-minute load average peaked at 4.49. The repeat refused connection 201, advanced 1,200 steps, delivered 120,000 updates at 23.4 Mbit/s, passed all six windows and recorded 34 saves with no failures. No server warnings or late steps were reported. The longest simulation took 10.5 ms, including 7.3 ms for players, 1.6 ms for projectiles and 1.0 ms for enemies. No stall record was triggered. Tracing measures elapsed time and adds some overhead. Both runs used the optimized host, with differing background load and real-time inputs. The change in worst gap cannot be credited to a code change between them.

### Repeating the competing workload

Launch the full suite alongside four successive Chrome journeys covering regional hunts, discoveries, forks and delivery. While both jobs are active, run four separate 1,200-cycle single-host traces in the order optimized, original, original, optimized. Target start offsets of 5, 20, 35 and 50 seconds after the suite starts. If an earlier trace is still active, wait for it to finish. Actual starts were 5, 25, 43 and 53 seconds with the default runner and 5, 21, 35 and 50 seconds with two workers. Use `VELTHRAIN_CANDIDATE="$OLD"` to apply the same diagnostic harness to the earlier host, without setting a simultaneous baseline. The original host comparison changes only the search implementation.

| Suite | Host | Elapsed p95 ms | Elapsed p99 ms | Maximum ms | Over 50 / 100 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Default | Optimized, first | 49.537 | 93.450 | 175.393 | 59 / 10 |
| Default | Original, first | 33.444 | 81.168 | 179.933 | 31 / 6 |
| Default | Original, second | 15.941 | 46.636 | 120.120 | 10 / 1 |
| Default | Optimized, second | 7.430 | 15.752 | 71.164 | 2 / 0 |
| Two workers | Optimized, first | 4.807 | 7.175 | 18.054 | 0 / 0 |
| Two workers | Original, first | 6.683 | 10.651 | 25.094 | 0 / 0 |
| Two workers | Original, second | 5.618 | 8.026 | 11.386 | 0 / 0 |
| Two workers | Optimized, second | 4.905 | 7.529 | 16.556 | 0 / 0 |

All eight trials delivered 369,814 bytes/s. The longest optimized cycle in the default pass took 175.4 ms elapsed, 5.6 ms thread CPU and had no coincident collection. It spent 127.5 ms in simulation and 47.9 ms in projection. The process recorded 40 involuntary context switches during this interval. In the second optimized pass the longest cycle took 71.2 ms elapsed and 4.0 ms CPU, with 42 involuntary switches. No thread CPU sample reached 10 ms across the eight traces. Relative to the original 510.1 ms incident, the new traces show the same large difference between wall time and CPU. The incident itself cannot be reconstructed exactly.

From 15 to 54 seconds into each suite, one-second samples of aggregate CPU use from Node's `os.cpus()` showed median utilization of 100% and 65%, respectively. This includes unrelated work on the Mac. Different stages of the suite overlap each trace. The default group had 61 intervals over 50 ms for the optimized host and 41 for the original host across 2,400 cycles each. With two workers there were zero in either group. This supports [limiting local test concurrency](../capacity.md#isolate-the-bottleneck) when the preview needs to stay responsive. It does not isolate a causal percentage attributable to the test runner or guarantee the result on another machine. Use the paired tests for implementation cost. For timing baselines, run the game separately from builds and the full suite. Production scheduling and CI are unchanged.

### Verification on external power

- Both `npm test` (95 seconds) and `node --test --test-concurrency=2 tests/*.test.js` (216 seconds) passed all 1,794 tests. The slower command is an option for local work while playing. No change to the default runner, the simulation at 20 Hz or public delivery at 10 Hz.
- All 11 upgrade and rollback drills passed, including the retained local 0.43.0 baseline. Nine regional homes passed in each of solo, invitation and public play, including reloads, expiry and competing claims.
- Seventeen automated browser runs passed across 13 combinations of browser and journey. Chrome ran regional, discovery, forks and delivery twice each, plus release, reconnect, roster and trade. WebKit ran release, regional, discovery, forks and delivery. Both release journeys recovered the same saved hero through worker update and rollback.
- This is short local evidence with simulated participants and desktop browsers. Physical Android and iOS devices still need a cold first turn with spell casting, a repeat on the same route, and a comparison on and off power. There was no human playtest, wide-area load test, two-hour endurance run, signed build, store submission, remote test or deployment.
