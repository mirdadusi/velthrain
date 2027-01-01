---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# World size and performance · 0.43.0

Local investigation of the [regional encounters baseline](world-0430.md#local-cost-and-limits).

29 December 2026 · [Local preview](http://127.0.0.1:4430/) · 200 seats · No live traffic or changes

**Result.** With every road patrol present, aggregate encoded traffic on the 600-cycle route fell from **836,135 to 369,699 bytes/s**. This is 55.8% below the first 0.43 build and 42.2% below the 0.42 route without patrols. Two different savings contribute. The moving pair itself still has a cost. Stationary players also stopped receiving unchanged private values. Expect smaller savings during active combat.

Use the [travel and terrain audit](world-scale-0430.md) for all ten regional measurements and the [simulation replay](simulation-0430.md) for combat and save details. The benchmark can compare trusted local trees. No private accounts, diagnostic reports or temporary builds are part of this evidence.

## What accounted for 30.8%

The original comparison put 200 stationary public mages at the closest points on trade roads beside all 104 pairs. The first 104 mages were level 100, the next 96 level 1 at the first 96 sites. Odd indices used packed effects. Others received ordinary stream 2 effects. Each sample advanced two 50 ms steps, built the shared view and encoded all 200 recipient messages. Count UTF-8 bytes before WebSocket framing and transport overhead. The 200-cycle warm-up is outside the timing and traffic totals. Both original byte counts reproduced exactly from local 0.42.0 and pre-change 0.43.0 sources.

| Bytes per simulated second, 600 cycles | 0.42.0 | First 0.43.0 | Optimized 0.43.0 |
| --- | ---: | ---: | ---: |
| Extra enemy data over empty arrays | 0 | 196,648 | 46,892 |
| Owner fields over empty objects | 316,680 | 316,680 | 0 |
| Envelope, clock and remaining data, including empty arrays and objects | 322,807 | 322,807 | 322,807 |
| **Total** | **639,487** | **836,135** | **369,699** |

The initial difference was exactly the extra enemy rows. A moving enemy used to repeat its ID, absolute position, facing, health, hit reaction, freeze, wind-up, aim and aggression. During the measured minute the additional bytes above empty enemy arrays fell from 11,798,889 to 2,813,547, **76.2% less**. The unchanged owner values saved another 19,000,800 bytes. No traffic cap, visibility radius, simulation speed or encounter rule changed.

## What the client receives

[DD-008](../requirements/DD-008-delivery.md) uses [opt-in position updates](../design/ADR-003-delivery.md#position-updates-on-the-marches). On a quiet trail the failing example initially measured 116 bytes against the same 116 bytes. It now requires less than half for the pair and an empty owner patch. A second example requires a missed send to restore both complete actors and controls before resuming the smaller layout.

1. The host still sends the initial actor. On position-only changes it can send three numbers, the enemy serial and the X and Z differences in millimetres. Compute differences after rounding the endpoints to the original public precision. The receiver uses its last authoritative frame. It never simulates the walk from the marker or interpolated mesh. Changing facing or an attack cue uses normal motion. Changes to static attributes and re-entry use full actors.
2. Owner control values remain exact. Previous scalar values, spell arrays and nested records live in a separate private comparison per connection. Merge an id-less update before reading controls. A field disappearing, changing identity, a missed broadcast or reconnect requires replacement. Old readers keep their existing layouts. A [real mixed pair](../../tests/motion-network.test.js) negotiated independently on temporary loopback accounts.
3. [DD-077](../requirements/DD-077-zones.md) keeps the original inclusive 48 m cell-centred test. The previous implementation read a distant enemy 17 times for 16 separate observers. On a busy march the sender now builds an ordered grid after four occupied cells request a roster with at least 64 foes. Interiors and the original Vale keep their rules. [Boundary and ordering examples](../../tests/zone-steps.js) check both endpoints and positions 1 mm outside.

The [reader replay](../../tests/motion-stream.test.js) compared 720 updates including two turns per format, combat, removal, return, nested owner data, explicit zeroes and layout changes. A separate [audit](../../tests/patrol-profile.mjs) compared complete reconstructed views including warm-up. All 160,000 views in the short run and 280,000 in the longer run matched their pre-change equivalents. There were 208 distinct road opponents, no aggro, no HP loss and no drift. A compatibility run without the new capability still measured 836,135 bytes/s in both versions.

## Same routes, same clocks

All timings below use Node 26.15.1 on the development Mac. Alternate build order each cycle. Compare timing within one row because baseline and candidate shared that pass. The original 0.42 entry was `RQRh9Fzy`. The unoptimized local 0.43 entry was `BCf-tLg6`. The final entry is `DZ-Bi-T9`.

| Reference vs optimized | Cycles | Bytes/s | Median ms | p95 ms | p99 ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.42 | 600 | 639,487 → 369,699 | 2.20 → 3.25 | 3.16 → 4.34 | 3.59 → 4.90 | 0 → 0 |
| 0.43 before | 600 | 836,135 → 369,699 | 3.44 → 3.30 | 4.79 → 4.54 | 7.20 → 8.10 | 0 → 0 |
| 0.42 | 1,200 | 639,552 → 369,814 | 2.20 → 3.23 | 2.99 → 4.03 | 3.21 → 4.38 | 0 → 0 |
| 0.43 before | 1,200 | 837,144 → 369,814 | 3.36 → 3.29 | 3.90 → 3.85 | 4.26 → 4.17 | 0 → 0 |

With patrols active, processor work remains higher than 0.42. In the 1,200-cycle comparison with earlier 0.43, median main-thread CPU was 3.34 → 3.28 ms. Do not convert a quiet local host timing into a network capacity estimate.

### While other tests ran

Repeat the 1,200-cycle benchmark alongside the full test suite and browser journeys. In the [original busy pass](world-0430.md#local-cost-and-limits), 9 cycles exceeded 50 ms for 0.42 and 31 for the first 0.43, with p99 of 34.19 and 133.44 ms. Competing work varies during each run. These two new pairs use the same route and sample count, with different contention.

| Reference vs optimized | Median ms | p95 ms | p99 ms | Over 50 ms | Over 100 ms | Max thread CPU ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.42 | 4.33 → 6.45 | 28.28 → 39.62 | 66.26 → 87.53 | 22 → 38 | 0 → 8 | 14.43 → 12.63 |
| 0.43 before | 4.75 → 4.53 | 18.99 → 18.21 | 51.82 → 46.71 | 12 → 10 | 1 → 3 | 13.06 → 12.38 |

All four byte counts matched the quieter runs. Thread CPU stayed below 15 ms even when elapsed time exceeded one 100 ms broadcast period. The measurements include two steps per broadcast. They do not measure scheduling delays in a live host. The higher tail under contention remains a risk. Avoid treating a decrease in bytes as protection against stalls.

### Other public workloads

The [independent paired replay](../design/network-profile.md) ran 20 warm-up and 60 measured broadcasts for each of five 200-mage workloads. The table compares the two 0.43 implementations. Every final simulation digest, visible actor average and packet count agreed. The recovery workload withheld twelve packets and sent six resets per version.

| Workload | Before, Mbit/s | After, Mbit/s | Fewer bytes | Delivery p95, ms |
| --- | ---: | ---: | ---: | ---: |
| City | 31.802 | 29.451 | 7.4% | 2.78 → 3.25 |
| Distributed | 14.078 | 12.771 | 9.3% | 5.24 → 5.74 |
| Boss | 39.519 | 38.840 | 1.7% | 2.61 → 3.08 |
| Siege | 45.045 | 43.901 | 2.5% | 2.78 → 3.65 |
| Slow reader | 14.116 | 12.823 | 9.2% | 5.17 → 5.81 |

The extra comparisons have a cost. In this pass p95 delivery work rose by 0.47–0.88 ms. The [1,000-mage CPU exercise](../../tests/replica-profile.mjs) opened no sockets. Across three alternating runs with the earlier and updated wire formats on the optimized host, the median of the mean cycle times was 20.02 → 21.59 ms and median p95 was 25.47 → 26.71 ms. Estimated encoded rate fell from 186.70 to 176.18 Mbit/s. This synthetic exercise leaves admission at 200. No remote load, capacity increase or conclusion about the hosted allowance.

## How scale affects play

- **Distances.** The mainland occupies 237.12 km². The two island marches add 3.456 km². Neither changed. In a regular grid sample, 21.05% of the mainland lay over 500 m from a potential destination and 1.52% over 1 km. These are geometric distances. A potential patrol or hunt can still be asleep.
- **Travel.** At ordinary speed, without combat, every western gate misses the four-minute window if the player leaves at opening. The walk to activation takes 263.3–311.1 s. The eastern gates take 61.5–106.1 s. The [player instructions](../../README.md) now advise leaving early or starting in the east. Preserve the current clock, scarcity and road lengths pending human party trials.
- **Atlas and terrain.** The atlas used to build 83,080 terrain buckets. It now keeps ordered road spans and resolves nearby 32 m cells on demand. Median Node heap growth for opening all ten sheets fell from 20.36 to 2.77 MiB and elapsed time from 25.66 to 13.98 ms. All 238,476 checked cell lists and height samples, 772 gate routes and authored scenery matched. Registering obstacles for all ten regions together increased from 9.65 to 15.40 ms. The first Mireth collision held at 7.47 ms. See [the full measurements](world-scale-0430.md#what-the-overview-used-to-allocate).
- **Enemy movement.** The [ordered movement pass](simulation-0430.md) now limits separation checks to relevant neighbours in large active worlds. The final replay with 1,146 enemies cut the mean moving step from 8.156 to 1.858 ms, with p95 11.283 → 2.718 ms. With staggered Arc Bolts, the mean was 9.539 → 3.120 ms. With 104 patrols and 96 camps firing spells it was 7.946 → 2.619 ms. The quiet 1,146-enemy case was 0.681 → 0.682 ms.
- **Saves.** All 400 simulation event batches, five final worlds and five room snapshots matched. The largest room-only JSON was 339,958 bytes in both builds. The optimized replay measured 1.68 ms mean encoding and 4.75 ms mean restore in that case. These short observations omit the account roster, disk flush and network transport.

## Drawing and travel

Chrome 159.0.8154.113 with ANGLE Metal on an Apple M2 Pro. All touch sizes are emulated on this desktop.

- [Harrow Dell](../../tests/patrol-frames.mjs) used the same saved solo mage at (74509, −108) from 0.42.0 with a 1097 × 659 touch viewport at 1.75 device scale, fixed 0.75 quality and an 822 × 494 drawing buffer. After six seconds of warm-up, both builds ran at 60 fps over 22 seconds with no gap over 50 ms. The two scouts increased mean draw calls from 28 to 31 and triangles from 81,173 to 104,534 per frame. The mage kept 120 HP. The cost of drawing the pair remains.
- [Frame profiles](../../tests/frame-profile.mjs) at 1194 × 834 tablet and 1440 × 900 desktop ran at 60 fps, p95 ≤ 16.8 ms with no gaps over 50 ms during arrival, standing, turning and casting, or straight movement. Both loading traces included a 200 ms and a 100 ms gap. Entry took 1,696 and 1,650 ms respectively.
- [Real loopback account](../../tests/render-profile.mjs) at the same touch size as Harrow Dell, comparing the original and optimized 0.43 clients. Both moved 14.21 m, then cast eight spells with three hits. Combat received 41,339 → 35,435 bytes in 88 updates each. Standing, exploration, combat and menu p95 stayed at or below 16.8 ms. Real-time packet counts varied by one outside combat.
- [Map travel](../../tests/travel-profile.mjs) across Veilfall, Sanctuary, Wyrmwater and back with a 350 ms map hold used one synthetic mage. In the first run the 368 animation intervals had p95 16.8 ms. The 297 gaps between actual draws had p95 67.5 ms, maximum 116.1 ms. All 16 gaps over 50 ms occurred behind a panel or across its boundary, where drawing intentionally slows. Active draws were at most 22.2 ms apart and first draw after receipt took at most 19.9 ms. A separate three-round run ended each round at 473 live WebGL buffers, starting at 371, peaking at 523. The second and third rounds each created and deleted 250 buffers and linked no more programs. No active gap exceeded 22.9 ms. These counts do not measure GPU memory or exclude leaks on longer journeys.

## Reproduce

From the optimized checkout, use the installed dependencies and a local production build. These two commands reproduce the old and new **byte counts** with identical current gameplay using the two supported wire formats. Repeat with 1200 in place of 600. The previous host is necessary for a before/after comparison of CPU work.

```sh
VELTHRAIN_LEGACY=1 node tests/patrol-profile.mjs 600
node tests/patrol-profile.mjs 600
```

For paired measurements set `OLD` to an absolute, trusted local copy of 0.42.0 (`dbd4e6d714d5ac375fa624dbf63e2a4c1c1ab63f`) and `PRE` to a trusted local copy of [the first uncommitted 0.43 build](world-0430.md#build-and-verification). The historical copies were temporary. Source comparisons require matching dependencies. Frame comparisons also require the corresponding production bundles. Only compare reconstructed views between trees with the same encounters. Decode in separate audit passes and disregard those timings.

```sh
for count in 600 1200
do
  VELTHRAIN_BASELINE="$OLD" node tests/patrol-profile.mjs "$count"
  VELTHRAIN_BASELINE="$PRE" node tests/patrol-profile.mjs "$count"
  VELTHRAIN_AUDIT=1 VELTHRAIN_BASELINE="$PRE" node tests/patrol-profile.mjs "$count"
done
VELTHRAIN_LEGACY=1 VELTHRAIN_BASELINE="$PRE" node tests/patrol-profile.mjs 600
node tests/network-profile.mjs "$PRE" 200 60
VELTHRAIN_LEGACY=1 npm run profile:realm
npm run profile:realm
node tests/simulation-profile.mjs "$PRE"
node --expose-gc tests/world-scale-profile.mjs --compare "$PRE"
VELTHRAIN_BASELINE="$OLD" node tests/patrol-frames.mjs
npm run profile:frames -- tablet
npm run profile:frames -- mac
node tests/render-profile.mjs redmi
ROUNDS=1 MAP_HOLD_MS=350 node tests/travel-profile.mjs redmi
ROUNDS=3 MAP_HOLD_MS=350 node tests/travel-profile.mjs redmi
```

Run the render profile from each corresponding tree. Its default label is unique. Use the same Node version, alternate order and run timings separately from other work except for the explicit contention check.

## Verification and limits

- Repeated the two supported wire formats on the optimized host alone. Both the 600-cycle and 1,200-cycle totals matched the paired runs exactly. Reload the [local preview](http://127.0.0.1:4430/) to get the new client. Already open older clients keep the previous format until updated.
- The [source map](../guide/source-map.md) covers 958 entries. Source, Vaultbench and English/Czech checks passed. All 299 executable examples passed, included in 1,757 passing tests with zero skipped. Ten additional upgrade and rollback drills passed. From 0.42.0 the drill recorded 668 ms to roll back before admission, 222 ms to back up, 473 ms for staging and 730 ms to restart.
- Seventeen browser journeys passed. Chrome and the cached WebKit 2336 both checked the [regional route](world-0430.md#tester-route) with fresh English desktop and Czech touch profiles, reload, release switch and rollback, world atlas, continents, march, delayed delivery and diagnostics. Chrome also checked reconnect, roster and trade. The release switch preserved a level 20 solo save through 0.42 → 0.43 → 0.42 → 0.43. These were isolated, automated loopback tests.
- The [frozen build](../design/release-checks.md) on Node 26.15.1 has entry `assets/index-DZ-Bi-T9.js`, source fingerprint `248a6a36983d5aba53b5d2a7100eb74a85f14a929ae57dbebe838f803077f48f` and bundle digest `d2e5356e3bd1f2bb91b0d93bbac379d0306d6538c1613e8d030fd2eff163db9c`. The served entry matched the file. The 715.01 kB view chunk still exceeds Vite’s warning threshold (293.83 kB gzip). Android source remains aligned to 0.43.0 (4300).
- The isolated preview reports 200 seats. No remote tests, push, deployment, store action, native build or additional cost. Measure sustained play on real phones and tablets, including heat and touch, and verify real service headroom before any release decision. Hosted transfer, WAN latency, sustained concurrency and human party timing remain unmeasured.
