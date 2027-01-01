---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Travel, placement and terrain cost · 0.43.0

Supporting measurements for the [performance review](performance-0430.md) and [DD-090](../requirements/DD-090-scale.md). The [mainland dimensions](../design/mainland-scale.md) date to 0.41.0. The regional encounters use the existing roads. These are isolated Node simulations on macOS arm64, Node 26.15.1. No human sessions, network, GPU, browser or device measurements enter this survey.

## Can a traveller reach the hunt?

**Stage ahead or enter from the eastern ward.** At the opening bell a guided walk from the west misses the 240 s window in all nine lands. The eastern gate leaves 131–176 s after the guide stops. Every one of the 56 outer villages in eligible provinces took longer than the window to reach the guide stop, from 309.8 to 827.4 s. The [nine-slot calendar](../../src/core/regional-hunts.js) gives advance notice and returns to a site after 36 minutes of world time. The Vale keeps its own hunts.

The [survey](../../tests/world-scale-profile.mjs) advances real guide steering and movement in 100 ms steps with collision, starting on the named road. Gate crossing ends within 1.5 m. The final columns give seconds to first enter the 32 m activation radius and to stop within 16 m of the hunt. Times omit access to the ward, menus, loading, packet delay, combat and competing claims. A journey inside the window does not guarantee a victory.

| Land | Central road m | Gate crossing s | Outer circuit m | West s, enter / stop | East s, enter / stop |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vale | 1,564 | 270.3 | 15,014 | — | — |
| Eirn | 1,590 | 274.6 | — | 297.3 / 300.1 | 88.0 / 90.8 |
| Orsava | 1,594 | 275.4 | 14,831 | 281.9 / 284.6 | 74.7 / 77.4 |
| Norrveil | 1,627 | 281.1 | 14,849 | 263.3 / 266.0 | 63.8 / 66.6 |
| Selka | 1,573 | 271.8 | 14,919 | 276.4 / 279.2 | 65.4 / 68.2 |
| Dhoram | 1,582 | 273.4 | 15,261 | 291.3 / 294.0 | 84.1 / 86.8 |
| Lethra | 1,517 | 262.2 | 14,941 | 285.8 / 288.6 | 84.8 / 87.6 |
| Avara | 1,558 | 269.3 | 14,581 | 295.2 / 298.0 | 83.5 / 86.3 |
| Mireth | 1,600 | 276.4 | 14,812 | 311.1 / 313.8 | 106.1 / 108.8 |
| Othrys | 1,694 | 292.6 | — | 286.8 / 289.6 | 61.5 / 64.3 |

All 101 hunt approaches from the two gates, three central villages and applicable outer villages completed without a guide retry. So did all ten gate crossings, 64 clockwise outer legs (244.2–402.4 s per leg) and 20 crypt walks from entry to within 2 m of the rear pack centre (34.9–36.4 s). Distances sum the road centrelines, excluding side trails. Successive forks serving [patrols](../../src/world/road-patrols.js) are 313–461 m apart centrally and 1,426–2,242 m apart on a circuit. Their pairs patrol off the trade line. The outer road can still give several minutes of quiet travel.

## Where the gaps are

Eight 29.64 km² rectangles give 237.12 km², 98.56% of the ten marches. Eirn and Othrys together occupy 3.456 km², 1.44%. The [atlas](../../src/client/atlas/world-plate.js) enlarges each island fourfold in each axis. A single island or old central rectangle is only 5.83% of one mainland province. The separate campaign Vale, interiors and sea contribute no area here.

Count 524 distinct potential locations across the ten lands. These include 386 atlas markers (20 gates, 94 traders, 272 camps), 104 patrol homes, ten courts, nine timed sites, nine land passages and six ferry piers. Measure straight-line distance from each 50 × 40 m cell centre to the nearest location, allowing neighbours across borders. Terrain under buildings counts. A marker can be inactive and a nearby destination can require a detour.

| Surface | Samples | Beyond 500 m | Beyond 1 km | Largest sampled distance, local metres |
| --- | ---: | ---: | ---: | --- |
| Mainland | 118,560 | 24,958 (21.05%) | 1,804 (1.52%) | 1,381 m near Selka's northwest corner (−3,225, −2,260) |
| Islands | 1,728 | 0 | 0 | 382 m near Eirn's northeast corner (775, −520) |

These are proximity samples. Each corner lies within 32.1 m of its sample. The distances describe gaps between destinations and say nothing about local vegetation, enemy uptime or passability.

## What the overview used to allocate

Before the [survey change](../../src/world/marches.js), reading all ten atlas marker lists constructed 83,080 arrays of nearby road segments. The new [grading index](../design/mainland-scale.md#work-per-view) stores spans in survey order. One scratch list per plan handles scenery passes. Local terrain and guide work retain at most 1,024 tagged cells per plan. The overview and initial scenery populated zero cached cells. Ten centre height batches left 9,000. The separate [journal](../../src/client/regional-guide.js) timetable needs only the clock and land names.

Five pairs of fresh processes per mode, alternating which revision went first. Values are medians, with explicit GC outside measured intervals for heap deltas. The reference was the local 0.43.0 candidate before the grading change. The overview measurement reads the ten sheets' marker lists and excludes painting. The visit mode runs through the first Mireth collision query without an intervening explicit GC. The other mode loads each stage for all ten regions in sequence.

| Work | Before | After |
| --- | ---: | ---: |
| First ten sheets | 25.66 ms, +20.36 MiB | 13.98 ms, +2.77 MiB |
| Cached marker lists | 0.01 ms | 0.01 ms |
| Overview through first Mireth collision, separate visit | 33.16 ms, +24.20 MiB | 23.45 ms, +6.63 MiB |
| Collision portion of that visit | 7.47 ms | 7.47 ms |
| First scenery, median per mainland plan | 2.13 ms | 2.34 ms |
| Scenery, all ten plans | 19.27 ms, +8.19 MiB | 20.56 ms, +8.17 MiB |
| World obstacle registration, all ten | 9.65 ms, +18.02 MiB | 15.40 ms, +18.03 MiB |
| First / repeated height batch per plan | 4.71 / 1.28 ms | 4.68 / 1.24 ms |
| Approximate heap increase through all stages | 46.75 MiB | 31.32 MiB |

The unchanged [world grid](../../src/world/land.js) still registers an entire province on first contact. In a separate paired run with `--trace-gc`, the slower ten-land registration included a 6.37 ms scavenge, absent in the reference run. Garbage collection can change stage timings. Heap deltas exclude external buffers and do not predict frame rates or host capacity.

Each height batch reads 39,204 aligned samples over a central 900 m square with tile halos. [Rendering](../../src/render/world/marches.js) can hold 36 tiles per cached plan. Positions, normals, UVs, climate and road attributes use 36 × 31² × 33 bytes. Add one shared index, height scratch and road layers for 1,692,648 bytes of typed storage per plan before scene objects and GPU copies. A border corner may involve several plans. Across all in-region 20 m rendering cells, the largest ±300 m feature query held 132 trees in Mireth and the rock maximum was 50 in Vale and Norrveil. Two instances per rock give at most 100. Both fit the separate 256-instance limits.

In the final spatial run a clear 36 m path took about 14 µs and a cached gate crossing 94 µs per route, medians across mainland plans after warming each route and timing five batches of 64. The short visibility test still scans walls, while the gate search sorts graph nodes at both ends. These occasional path requests were small next to first survey and registration. The run did not time blocked detours or worker messaging.

## Repeat and compare

The [new example](../../tests/scale-steps.js) failed with 83,080 cached cells against zero. The [independent access-order regression](../../tests/mainland-scale.test.js) failed on the same eager allocation. After the change all four DD-090 examples and 38 focused mainland, march, movement, art, gameplay and migration tests passed. Ordered segment lists and one height per cell matched over 238,476 cells, including edge cells. All 772 gate-to-marker routes and the complete obstacle, feature, grove, building, tree, rock and road catalogues matched the reference.

```sh
node --test --test-name-pattern=DD-090 tests/behaviour.test.js
node --test --test-concurrency=1 tests/mainland-scale.test.js tests/march-migration.test.js tests/marches.test.js tests/march-walk.test.js tests/march-play.test.js tests/march-art.test.js
node --expose-gc tests/world-scale-profile.mjs
node --expose-gc tests/world-scale-profile.mjs --timings
node --expose-gc tests/world-scale-profile.mjs --visit
```

For comparison, set `PRE` to an isolated local copy of the pre-change 0.43.0 source with its existing dependencies. Both revisions must include the same regional encounters. The optional comparison expects the earlier eager index.

```sh
profile="$PWD/tests/world-scale-profile.mjs"
node --expose-gc "$profile" --compare "$PRE"
(cd "$PRE/src" && node --expose-gc --input-type=module - --timings < "$profile")
(cd "$PRE/src" && node --expose-gc --input-type=module - --visit < "$profile")
```
