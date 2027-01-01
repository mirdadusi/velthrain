---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# First turns and impacts in WebKit · 0.44.0

29 December 2026 · [Local preview](http://127.0.0.1:4440/) · [First-use procedure](../guide/frame-time.md#first-turn-and-impact) · [Earlier timing investigation](timing-0440.md#recheck-on-external-power)

The [powered profiles](#browser-runs-on-external-power) held 60 fps while moving and casting on both WebKit layouts. The longest moving gap across all four WebKit runs was 27 ms. Two first-use links moved out of gameplay. [Mixed local runs](#two-direct-200-player-runs) delivered 600 updates per player in a minute at 200 seats. [Cold device checks](#device-checks) remain open.

## What the trace showed

The earlier WebKit run had 472 and 308 ms gaps during movement. An individual `getProgramParameter` call took 408 and 239 ms, respectively. Neither recording captured a program identifier. The large waits did not reliably recur, including on the unchanged build. A cold browser profile can reuse a warm graphics driver. This rules out a reliable percentage estimate for the original pauses.

A local probe followed shader source, attachment, linking, uniform discovery and use on the same program object. Two specific cases required new programs during play in the earlier release.

- A turning camera brought a deer across the mage. On tablet and desktop a skinned material with the coat texture first linked in play. The emitted source differed from the prepared solid coat only by the opaque flag. Uniform discovery took 7 ms on both profiles. A repeat without either spell key took 9 ms. This is separate from the transparent clothing program for people.
- The previous [short trace](timing-0440.md#webkit-follow-up) recorded a double-sided instanced material with instance colours. Replaying a crate hit in a disposable tablet receiver produced the same flags and 108,615 combined source characters. It linked during play and spent 9 ms in uniform discovery. Empty pools originally selected a plain variant until the first colour was written.

On the combined impact and turn route, the [new probe](../../tests/first-use.js) failed against the earlier local bundle. The solid coat was ready. Debris and the transparent coat both linked and discovered uniforms during play, taking 7 ms per query. Program choice alone can occur for an empty batch, so the final probe also records actual draws with positive counts. The probe adds no driver queries. The combined route inserts one synthetic impact only into the local receiver. It does not award loot or change the server.

## Fix and visual checks

The [DD-074 example](../requirements/DD-074-tree-sightlines.md) failed with zero coat samples instead of one. A single hidden skinned sample now provides the two [coat materials](../design/ruin-sightlines.md#waterfall-banks-waystones-and-deer) to ordinary scene preparation. It holds no bones or animal model. The real herd still appears by distance and uses a private fade. The [DD-059 example](../requirements/DD-059-arrival.md) failed because the two colour buffers were absent. Both [fragment pools](../design/renderer-pacing.md#first-use-on-a-turn) now have colour data before compilation and retain it across hits. The 4,608 bytes of colour arrays are allocated earlier. Each later update covers only the prefix containing live fragments. Weather, detail settings, pacing, collision, saves and network rules are unchanged.

A temporary local WebGL comparison read the entire 384 × 384 RGBA buffer for each of nine states in each browser. It used the real wildlife and debris modules, a fixed camera path, ambient light, world time 1, the mage at (2, −9), a repeatable fragment seed and identical steps. Each browser matched its own earlier output byte for byte. Draw counts and triangle counts also matched and neither reported WebGL errors. These were isolated renders, separate from the timed routes.

| WebKit and Chrome | Previous | Updated |
| --- | ---: | ---: |
| New links on first partial fade | 1 | 0 |
| New links on first crate impact | 1 | 0 |
| Moving crate, 12 wood and 4 brass pieces, bytes per update | 29,184 | 1,216 |
| Mana urn, 16 pieces, bytes per update | 14,592 | 1,216 |
| Overlapping bursts at the 192-piece cap, bytes per update | 29,184 | 14,592 |

The nine states comprised solid, partial, fully hidden and restored deer, crate impact, moving crate fragments, expiry, urn impact and overlapping bursts. The hidden deer kept its 70-triangle contact shadow. The moving crate sent 95.8% fewer matrix and colour bytes to WebGL. This measures `bufferSubData` payloads for these attributes only. Initial buffer allocations, driver memory and network traffic are separate. Skipping 80 renders at expiry left one pending upload, which fell from 29,184 to 1,216 bytes. There were zero fragment draws after expiry.

## Browser runs on external power

The [same route](../guide/frame-time.md#first-turn-and-impact) used fresh isolated accounts, WebKit 27.2 and Chrome 159.0.8154.113 on the Mac. The touch viewport was 1194 × 834 with a 1194 × 834 game buffer. The desktop viewport was 1440 × 900 with an 1800 × 1125 game buffer. Both used device scale 2 and the original presets. When the Mac briefly switched to battery, the timed series stopped. Both layouts were repeated on external power. Only that complete series is tabulated. No browser cache or system setting was changed.

| Ordinary profile | Entry ms | Arrival fps | Moving, turning and casting fps | Moving p95 / max ms | Slowest load interval ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebKit tablet | 1,443 | 60.0 | 60 | 18 / 21 | 139 |
| WebKit desktop | 1,427 | 59.9 | 60 | 18 / 27 | 121 |
| WebKit tablet repeat | 1,426 | 60.1 | 60 | 19 / 19 | 134 |
| WebKit desktop repeat | 1,406 | 59.5 | 60 | 18 / 27 | 123 |
| Chrome tablet | 1,636 | 60.0 | 60 | 16.7 / 16.8 | 216.6 |
| Chrome desktop | 1,620 | 60.0 | 60 | 16.7 / 16.8 | 183.3 |

Every active interval included a draw across 5,185 WebKit and 2,624 Chrome observations. The blank page ran at roughly 60 Hz. Standing and straight movement held 60.0–60.1 fps. No draw gap exceeded 50 ms during these four phases. Arrival still needs separate attention. WebKit's desktop callback sampler saw 55 and 52 ms across the start of play, while the draw-only series peaked at 41 ms. The series start at different points. Each WebKit load had four intervals over 50 ms. Chrome had two and three. The first draw, uploads and context setup can still stall. Do not extrapolate these short routes to every device or area.

On both WebKit layouts the separate synthetic impact probe confirmed one link and uniform discovery during loading for each of the three variants, followed by a real draw for each during play. The ordinary profiles above had no injected event. During the earlier unmodified bundle's instrumented control runs, the longest moving intervals were 23 and 26 ms. The demonstrated result is removal of the two first-use links. The original long waits could already disappear on repeat runs.

The Chrome tablet probe also drew all three variants after linking and discovering uniforms during loading.

### Patrols, travel and combat

These [comparison routes](performance-0440.md#reproduce) used the previous 0.44.0 bundle and the new one on the same Mac. The touch profile is desktop emulation.

- [Harrow Dell](../../tests/patrol-frames.mjs) kept the same saved mage at (74509, −108) with 120 HP and both scouts nearby. Both 22-second trials used an 822 × 494 game buffer at fixed 0.75 quality. Both reached 60 fps with a 16.8 ms maximum, 32 mean draws and 110,968 median triangles.
- [Map travel](../../tests/travel-profile.mjs) used a 350 ms map hold through Veilfall, Sanctuary, Wyrmwater and back. The longest active gap went from 24.0 to 22.6 ms and the first draw after receipt from at most 22.4 to 20.8 ms. Both had 16 longer gaps behind the map or across a transition. A separate three-round run peaked at 22.5 ms during active play. Entry used 78 → 79 linked programs and 371 → 373 buffers. Peak buffers changed from 523 to 525 and the end count from 473 to 475. The extra pair matches the two prepared colour buffers. The last two rounds each created and deleted 250 buffers and linked zero more programs. This short run cannot establish long-term memory use.
- The [Chrome Low account](../../tests/render-profile.mjs) walked 14.21 m, cast eight spells and confirmed three hits in both versions. Exploration, combat and menus held 60 fps with a maximum of 16.8 ms. Combat delivered 33,075 → 33,162 bytes over 88 updates each. These real-time exchanges vary. The deterministic comparison below isolates protocol costs. Entry took 1,565 → 1,567 ms and cached entry 1,400 → 1,410 ms. Standing went from 60 to 58.57 fps because one of 204 callback intervals reached 100 ms. Its p99 was 16.8 ms. The opt-in sampler recorded p95 of 1.5 ms preparing the scene and 1.1 ms submitting to WebGL. These percentiles cannot explain the isolated peak.

A repeat in reverse version order observed links and program queries in the same four phases. Both versions ran at 60 fps with a 16.8 ms maximum throughout. Both had zero links and program queries while standing. The earlier version linked once and queried twice during combat, with a peak call of 7.8 ms. The updated version had zero in all four phases. This does not identify the cause of the one 100 ms interval.

## Device checks

**English.** Start a fresh session in the Vale. Record the browser, device, charging state and graphics preset. Turn both ways while walking, once without casting. Watch a deer cross between the lens and mage. Check that the deer fades and returns. Break a crate near Sanctuary, then another one. Repeat on the same route. In Settings note the longest frame, freeze count and resolution. Report any delay on the first turn or hit separately from a pause during loading. Do not include account details.

**Česky.** Začněte v Údolí v nové relaci. Poznamenejte si prohlížeč, zařízení, připojení k napájení a nastavení grafiky. Při chůzi se otočte na obě strany, poprvé bez kouzlení. Sledujte, zda jelen mezi kamerou a mágem zprůhlední a pak se znovu objeví. U svatyně rozbijte bednu a pak další. Projděte stejnou trasu ještě jednou. V nastavení si poznamenejte nejdelší snímek, počet záseků a rozlišení. Zdržení při prvním otočení nebo zásahu popište zvlášť od načítání. Údaje o účtu vynechte.

## Powered host replays

The host did not change in this graphics update. The comparison for CPU repeats the [same road search change](timing-0440.md#powered-road-replays) with its earlier implementation restored in a temporary tree. Only `src/server/realm-stream.js` differed between the two host trees before graphics work. All timed server replays use the same local M2 Pro, Node 26.15.1 and external power. No renderer runs in these tests. Treat small shifts in these figures as timing variation. Do not assign server savings to the new graphics work.

### Long roads

Each row gives the median of three paired trials. Alternate which version goes first on each cycle. Use 200 observers, half packed, two 50 ms steps per broadcast and 200 warm-up cycles.

| Cycles | Bytes/s both hosts | Median thread CPU ms | Reduction | Median projection ms | Elapsed p95 ms | Elapsed p99 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 600 | 369,699 | 3.601 → 2.786 | 22.6% | 2.401 → 1.613 | 4.792 → 3.806 | 6.153 → 4.453 |
| 1,200 | 369,814 | 3.306 → 2.568 | 22.3% | 2.208 → 1.460 | 3.946 → 3.125 | 4.591 → 3.452 |

Neither host exceeded 50 ms in any pair. The largest elapsed interval was 44.93 ms. The two separate 1,200-cycle single-host traces peaked at 4.91 and 3.571 ms. Separate audits matched all 440,000 decoded road views including warm-up. All 208 scouts appeared and none targeted a trader. HP stayed full.

### Combat and traffic

Run the five [battle workloads](../../tests/network-profile.mjs) with 200 mages, 20 warm-up and 60 measured broadcasts each. Three fresh-process pairs reversed order on the middle trial. Three further instrumented pairs alternated by broadcast in one process. These are medians of the run statistics. The measured interval starts before projection and ends after recipient encoding and acknowledgements. Simulation and decoding are separate.

| Workload | Fresh mean ms | Fresh p95 ms | Paired mean CPU ms | Paired p95 CPU ms | 0.43 → both 0.44 hosts Mbit/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| City | 2.383 → 2.348 | 3.168 → 3.317 | 2.373 → 2.434 | 3.304 → 3.468 | 29.451 → 27.794 |
| Distributed | 4.674 → 4.311 | 5.474 → 5.302 | 4.754 → 4.338 | 5.779 → 5.218 | 12.771 → 11.963 |
| Drowned Mill | 2.364 → 2.254 | 3.344 → 3.160 | 2.372 → 2.355 | 3.465 → 3.432 | 38.840 → 34.371 |
| Siege | 2.761 → 2.599 | 3.738 → 3.289 | 2.658 → 2.677 | 3.334 → 3.344 | 43.901 → 28.249 |
| Slow reader | 4.465 → 4.380 | 5.460 → 5.331 | 4.889 → 4.589 | 5.911 → 5.734 | 12.823 → 12.010 |

The city and siege paired mean CPU rose by 0.061 and 0.019 ms against the original host. The clearest cost reduction remains on roads. All three audits against the original host, the previous graphics build and the 0.43.0 reference matched the simulation digests and reconstructed views, including events and acknowledgements. Each comparison covered 79,984 messages including warm-up. Total measured bytes matched both 0.44.0 references exactly, preserving the 5.6–35.7% savings over 0.43.0. Twelve measured sends were deliberately withheld in the slow-reader workload and six resets restored the view.

The [1,000-mage calculation](../../tests/replica-profile.mjs) used three pairs and no sockets. Mean cycle time was 21.22 → 21.27 ms and p95 was 25.48 → 25.31 ms at approximately 165.27 Mbit/s. This measurement has no effect on the 200-seat limit.

### Simulation, saves and geography

Three [simulation pairs](../../tests/simulation-profile.mjs) matched 400 event batches, five worlds and five snapshots per pair. Mean steps in ms were 0.172 → 0.171 at Sanctuary, 0.675 → 0.677 for 1,146 quiet foes, 1.770 → 1.796 for 1,146 moving foes, 3.040 → 3.003 with staggered Arc Bolts and 2.610 → 2.628 with active trails and camps. The largest room was 339,958 bytes both ways, taking 1.728 → 1.722 ms to encode and 4.698 → 4.666 ms to restore.

Five cold process pairs opened all ten atlas sheets in 13.45 → 13.60 ms with 2.77 MiB of heap growth. Obstacle registration took 14.22 → 15.00 ms. Atlas through first Mireth collision took 20.24 → 20.83 ms and 6.63 MiB in both versions. The [survey](../../tests/world-scale-profile.mjs) matched 238,476 grading cells and heights and all 772 prior gate routes against 0.43.0. It covered all 64 outer walking legs, 56 village approaches and 20 rear tomb walks.

## Two direct 200-player runs

On external power run the [mixed local socket exercise](../../tests/realm-capacity.mjs) with 200 seats, 30 Hz requested input sampling, normal play commands, a fresh data directory and one measured minute per run. Use the same build twice. Before the traced run, three one-second CPU samples were 20%, 24% and 22%. Across 91 samples including setup, median machine CPU use was 34% for the first run and 41% for the repeat. These values include unrelated applications.

| Direct WebSockets | Ordinary | With simulation tracing |
| --- | ---: | ---: |
| Receiver p95 / p99 / maximum gap ms | 104.7 / 108.2 / 114.9 | 106.1 / 110.3 / 118.2 |
| Crowd maximum gap ms | 109.0 | 110.6 |
| Worst tick p95 ms | 16.3 | 17.1 |
| Peak event-loop delay ms | 38.7 | 42.8 |
| Host peak MiB | 251 | 252 |
| Payload Mbit/s | 23.3 | 23.3 |
| Received per player | 600 | 600 |
| Successful saves | 32 | 36 |
| Matching restored progress records | 200 | 200 |

Both runs admitted all 200 local accounts, refused connection 201, advanced the world at 100%, passed all six windows, had zero skipped writes, no unexpected disconnects and no server warnings. Each set of receivers counted 120,000 updates. The first server window recorded 1,201 steps and 120,200 sends. The [harness](../../tests/realm-capacity.mjs) starts the server sample before enabling receiver counting and requests its summary after closing that count, so a boundary broadcast can enter only the server figures. The second sample recorded 1,200 steps and 120,000 sends. Its slowest simulation was 8.1 ms including 4.8 ms for players, 1.7 ms for projectiles and 1.3 ms for enemies. No stall record was triggered. Background workloads differed from the earlier 887.6 ms receiver gap. Changing a client shader cannot prevent a scheduler delay on a busy server.

Use new report paths under `test-results/` for each trial.

```sh
for flag in '' --trace-simulation
do
  report=$(mktemp "$PWD/test-results/realm-044.XXXXXXXX")
  VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 60 30 --play --soak --mixed $flag > "$report"
  node tools/capacity-report.mjs --soak "$report"
done
```

## Competing work on external power

The [earlier contention procedure](timing-0440.md#repeating-the-competing-workload) ran the same four Chrome journeys beside the entire suite. Each row represents 1,200 cycles with 200 observers. The older host uses the original neighbour search. Every trial delivered 369,814 bytes/s. The run order limits conclusions about implementation speed because a different part of the suite was active in each trace.

| Test runner | Host | Start second | Elapsed p95 / p99 ms | Maximum ms | Over 50 / 100 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Default | Optimized | 5 | 29.219 / 59.212 | 165.478 | 21 / 2 |
| Default | Original | 20 | 29.520 / 72.729 | 109.868 | 21 / 1 |
| Default | Original | 35 | 17.411 / 55.328 | 122.699 | 14 / 2 |
| Default | Optimized | 50 | 5.889 / 8.507 | 17.533 | 0 / 0 |
| Two workers | Optimized | 6 | 4.029 / 6.426 | 13.860 | 0 / 0 |
| Two workers | Original | 20 | 5.158 / 7.834 | 15.517 | 0 / 0 |
| Two workers | Original | 35 | 4.888 / 7.928 | 10.150 | 0 / 0 |
| Two workers | Optimized | 50 | 3.952 / 6.234 | 10.348 | 0 / 0 |

During seconds 15–54, median total CPU use measured from one-second samples was 100% with default concurrency and 48% with two workers. Other system work varied. The 165.5 ms interval spent 2.0 ms in simulation and 163.5 ms in projection. The thread used 1.5 and 3.9 ms of CPU in those phases. The process registered 48 involuntary context switches. No recorded collection overlapped that interval. None of the eight traces used 10 ms of thread CPU in a cycle. These observations support the existing [two-worker option](../capacity.md#isolate-the-bottleneck) when testing beside the preview. Neither a graphics change nor the test runner can guarantee an uninterrupted frame under unrelated system load.

## Build, verification and limitations

[DD-059](../requirements/DD-059-arrival.md) and [DD-074](../requirements/DD-074-tree-sightlines.md) passed after the two initial failures. The 55 focused tests covered overlapping hits, cover, loading, streaming, preparation and repair. The [source map](../guide/source-map.md) covers 976 entries. Its audit found no cycles or unreachable modules. All 319 executable examples, Vaultbench and localization checks passed.

The frozen game is 0.44.0, entry `assets/index-BfeJ1Gxi.js`, source fingerprint `b3642729fdacc594abb6fed2f32cb3f9d607a8ff282d9639af8b089d585749be`, bundle digest `0b39a2340a83f484f16649a34b178f15f59b5775631b4136b58714982a543b5a`. Strengthening the test to require positive draws left the built bundle identical. Relative to the [earlier host and client](timing-0440.md#build-and-verification), the rendering chunk changed from 720,333 to 720,689 bytes, a 356-byte increase before compression. The build still warns about large chunks. The three changed runtime files are [the view](../../src/render/view.js), [wildlife](../../src/render/world/fauna.js) and [breakable art](../../src/render/world/breakable-art.js). No server, packet, simulation, asset or save format changed.

The local recovery suite passed all 11 interrupted upgrade and rollback cases including the saved 0.43.0 baseline. Nine regional homes passed in each of solo, invitation and public play with reloaded attempts, expiries and paired claim checks. Chrome also passed English and Czech startup and recovery, camera contact, trees and adaptive quality switching. Fixed Balanced, adaptive Balanced and fixed Low each had zero new links across the synthetic stall control.

Both full runs passed 1,796 of 1,796 tests. The default runner took 84.8 seconds and `node --test --test-concurrency=2 tests/*.test.js` took 215.8 seconds. Additional functional checks overlapped the latter after the contention measurements ended. There were 21 successful browser journey runs including the four graphics and launch checks above. Chrome ran regional, discovery, forks and delivery twice each, plus release, reconnect, roster and trade. WebKit ran release, regional, discovery, forks and delivery. Both browser engines preserved the saved mage through a switch from 0.43.0 to 0.44.0, rollback and a second update. These totals exclude the instrumented profiles and isolated pixel checks.

Only automated local tests ran. Android version alignment remains 0.44.0 (4400). Real iOS Safari and Android hardware still need first-use and repeat checks. These desktop results do not cover cold native driver caches, thermal throttling or long play sessions. No human, WAN, two-hour endurance or remote testing, signed build, CI, store action, hosting change or deployment. Local capacity remains 200 with zero added cost. To undo the graphics change restore the previous three renderer files and their matching client build. There is no data migration.
