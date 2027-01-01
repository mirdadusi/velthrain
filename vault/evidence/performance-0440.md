---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Local travel and battle performance · 0.44.0

This records the original 0.44.0 evaluation. The [CPU and browser follow-up](timing-0440.md) uses this build as its reference.

[Tester route and rollback](world-0440.md) · [Previous measurements](performance-0430.md) · [Battle records](../design/ADR-003-delivery.md#changing-battle-records)

The comparison uses the optimized 0.43.0 build and its matching host. All workloads are automated, local and synthetic. No external traffic or charge. Public admission stays at 200. Estimates in Mbit/s count encoded state payloads before transport headers and exclude incoming commands.

29 December 2026 · Apple M2 Pro · Node 26.15.1 · [Build and checks](world-0440.md#verification)

## Battle traffic

In the [first failing example](../../tests/battle-steps.js) a clock change cost 725 bytes for each reader. The server was repeating all 32 identifiers in the siege roster. There was also no roster patch after an in-place change. Moving a mage cost the same 58 bytes for both readers. The [battle regressions](../../tests/battle-stream.test.js) now require a clock-only world patch below one quarter of its previous size, exact recovery and an unchanged decoded view.

The public client requests `battle: 1` with packed movement on selection and resume. The host compares a detached siege record once per broadcast. It can send changed fields, a single active expedition slot, shorter public mage rows when status timers are clear and canonical bolt numbers. Keep the existing position precision, controls, private fields, actor scope and full records on reset. [Mixed loopback readers](../../tests/motion-network.test.js) exercised both formats. Older readers retain their earlier costs. The world patch is one part of a packet.

The [paired replay](../../tests/network-profile.mjs) advances two 50 ms steps per broadcast for 200 moving mages. Each of five scenarios starts with 20 warm-up broadcasts and measures the next 60 at a simulated 10 Hz. Delivery covers shared projection, recipient packets and acknowledgements, excluding physics, decoding and transport. Rates repeated exactly. Times below are the median of three run p95 values per version. Small changes fall within run-to-run variation.

| Workload | 0.43 Mbit/s | 0.44 Mbit/s | Reduction | Delivery p95 ms, 0.43 → 0.44 |
| --- | ---: | ---: | ---: | ---: |
| City | 29.451 | 27.794 | 5.6% | 3.282 → 3.288 |
| Distributed | 12.771 | 11.963 | 6.3% | 5.897 → 5.919 |
| Drowned Mill boss | 38.840 | 34.371 | 11.5% | 3.246 → 3.398 |
| Siege | 43.901 | 28.249 | 35.7% | 3.840 → 3.447 |
| Slow reader and reset | 12.823 | 12.010 | 6.3% | 5.438 → 5.356 |

All five authoritative results, average visible counts and packet counts matched. Of 60,000 possible measured messages, 59,988 arrived in the replay. Twelve intentional skips forced six complete resets. A separate audit compared digests of the full reconstructed views, events and acknowledgements, including warm-up. All 79,984 delivered views per build matched. Neither combat nor visibility was throttled.

The [1,000-mage calculation](../../tests/replica-profile.mjs) opens no sockets. Across three pairs the median mean cycle took 21.91 → 21.67 ms and median p95 was 29.03 → 25.22 ms. Total work on individual packets averaged 13.69 → 13.80 ms. Its estimated rate from packet lengths including warm-up fell from 176.178 to 165.270 Mbit/s. Under competing workloads two earlier candidate p95 readings were 180.43 and 193.02 ms. This test makes no admission or sustained capacity claim.

## Patrols and competing work

The [same 104 pairs](performance-0430.md#what-accounted-for-308) stayed visible to 200 stationary roadside observers, half using packed effects. All 208 scouts appeared without attacking a trader or changing HP. Two independent audits compared every decoded view, including the 200 warm-up cycles, for 160,000 and 280,000 matches. The timed replays alternate which version goes first each cycle. Total time includes two steps and delivery.

| Cycles | Bytes/s in both builds | Median ms | p95 ms | p99 ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 600 | 369,699 | 3.495 → 3.535 | 6.047 → 6.078 | 9.109 → 9.745 | 0 → 0 |
| 1,200 | 369,814 | 3.327 → 3.334 | 4.823 → 5.385 | 9.303 → 9.304 | 0 → 0 |

The 600-cycle rate keeps the 55.8% reduction from the first 0.43.0 build. Median thread CPU in the longer run was 3.310 → 3.322 ms. In an earlier 600-cycle pair with concurrent work, 22 → 11 cycles exceeded 50 ms and maxima reached 312.48 → 188.16 ms. Background work varied. Do not infer a scheduling fix.

The initial DD-006 examples failed to report thread time for the longest wait and to retain an active boss across a partial room update. The load driver now reconstructs each room before checking activity. A separate [stall trace](../../tests/patrol-profile.mjs) records elapsed and thread CPU times for the **same** slow cycle and checks overlap with reported garbage collections. It is opt-in and runs only in the benchmark. Each row covers 1,200 measured candidate cycles.

| Environment | p95 / p99 ms | Over 50 / 100 ms | Over 50 with GC | Longest ms | Thread CPU during longest ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Quiet | 3.785 / 4.286 | 0 / 0 | 0 | 5.323 | — |
| Suite and browser journeys, first pass | 76.135 / 114.102 | 129 / 22 | 17 | 208.2 | 5.6 |
| Suite and browser journeys, second pass | 99.885 / 208.559 | 190 / 58 | 30 | 510.1 | 8.5 |

Neither longest pause overlapped a reported collection. The large difference between wall time and CPU is consistent with the thread waiting or losing execution time. These observations cannot isolate the cause. Keep builds and load generators away from a performance baseline. Repeat separately with controlled contention before attributing a pause to simulation or the encoder. Measure actual receiver gaps independently.

## Local realm

The [short mixed exercise](../capacity.md#local-endurance) used 200 loopback accounts on the 0.44.0 host for 60 measured seconds after 30 seconds of warm-up. The 201st connection was refused. Every account received 600 frames, **120,000 deliveries**, zero skipped and zero unexpected disconnects. The clock advanced at 100%. There were 32 saves, no save failures and all 200 heroes and progress records matched after restore. The final client-only guide adjustment left this host unchanged.

The worst receiver p95 / p99 / maximum were 107 / 127.1 / 194.5 ms at a 100 ms target interval. The worst server window had a tick p95 of 15 ms. The loop peak was 90 ms. Aggregate payload measured 23.4 Mbit/s against 24.9 previously. Live command timing varies, so use the paired replay for percentage savings. This run covered movement and casting with no siege. It omits TLS, wide-area service, native devices and two-hour endurance.

## Terrain, simulation and saves

Five fresh-process pairs opened all ten atlas sheets. Median elapsed time was 14.02 → 14.20 ms. Heap growth stayed at 2.77 MiB against 20.36 MiB [before the lazy terrain change](world-scale-0430.md#what-the-overview-used-to-allocate). No grading cells were prebuilt. Cached sheets took 0.01 ms. First scenery took 2.41 → 2.38 ms and registering obstacles across all lands took 13.47 → 14.62 ms. Atlas through first Mireth collision took 20.63 → 20.96 ms, including 6.66 → 7.40 ms for collision, and 6.62 → 6.64 MiB. All 238,476 tested terrain cells and 772 gate routes matched. See [travel times, proximity and limitations](world-0440.md#decisions-and-measured-limits).

The [simulation replay](../../tests/simulation-profile.mjs) compares 20 warm-up and 60 measured steps per scenario, alternating host order. Each pair matched all 400 event batches, five final worlds and five room snapshots. Medians of three runs follow. The original [moving step](simulation-0430.md) before the movement grid took 8.156 ms on average.

| Scenario | Foes | Mean step ms | p95 step ms | Room JSON bytes in both |
| --- | ---: | ---: | ---: | ---: |
| Sanctuary | 146 | 0.173 → 0.173 | 0.207 → 0.220 | 45,627 |
| Quiet | 1,146 | 0.699 → 0.688 | 0.927 → 0.907 | 317,338 |
| Moving | 1,146 | 1.819 → 1.848 | 3.021 → 2.767 | 336,687 |
| Staggered Arc Bolts | 1,146 | 3.409 → 3.470 | 5.059 → 4.726 | 339,958 |
| Active trails and camps | 834 | 2.686 → 2.628 | 3.514 → 3.541 | 269,567 |

The largest room took 1.846 → 1.755 ms to encode and 4.939 → 4.805 ms to restore. This excludes accounts, disk flush and network transport. Cosmetic discoveries live in the browser. The room snapshot remains independent of the number of stories read.

## Drawing and travel

Chrome 159.0.8154.113 with ANGLE Metal on the development Mac. The touch profiles use desktop emulation. The [previous 60 fps result](performance-0430.md#drawing-and-travel) could not be reproduced this session. A visible `about:blank` in the same Chrome channel at both the touch and desktop sizes also returned 30 animation callbacks per second, median 33.3 ms and p95 33.4 ms over 100 intervals after 10 warm-ups. Assess the two builds against this session's reference. The data do not establish headroom for 60 fps.

- **Harrow Dell.** The [same saved solo mage](../../tests/patrol-frames.mjs) at (74509, −108) retained 120 HP with both scouts in range. The 1097 × 659 touch viewport used 1.75 device scale, fixed 0.75 quality and an 822 × 494 drawing buffer. After six seconds of warm-up, both builds ran for 22 seconds at 30 fps, p95 33.4 ms, max 33.5 ms, zero gaps above 50 ms. Mean calls rose from 31 to 32. Mean triangles rose from 104,511 to 104,690. The median rose by 194. The [sign](forks-0440.md) has a small local cost.
- **Tablet and desktop.** The [frame tests](../../tests/frame-profile.mjs) at 1194 × 834 and 1440 × 900 ran at 30 fps, p95 33.4 ms with zero gaps over 50 ms during arrival, standing, turning and casting, or straight movement. The paired 0.43 runs matched those active frame results. Tablet entry took 1,705 → 1,692 ms and desktop entry 1,693 → 1,688 ms. Loading had two tablet gaps of 166.6 and 99.9 ms and three desktop gaps of 166.7, 83.3 and 66.7 ms.
- **Loopback account.** The [touch profile](../../tests/render-profile.mjs) moved 13.92 → 14.21 m, then cast eight spells with four hits in both versions. Combat received 39,012 → 38,185 bytes across 91 updates each. Standing traffic was 17,417 → 17,519 bytes across 70 updates and exploration was 20,131 → 20,633 bytes across 53 → 54 updates. Menu traffic was 14,087 → 13,958 bytes across 44 updates. These wall-clock runs vary with input timing. All four phases ran at 30 fps with p95 33.4 ms. Entry from cold took 1,635 → 1,600 ms and cached entry 1,442 → 1,433 ms.
- **Map travel.** The [four stops](../../tests/travel-profile.mjs) cross Veilfall, Sanctuary, Wyrmwater and back with a 350 ms map hold and one synthetic mage. In one round, 187 animation intervals had p95 33.4 ms. The 158 gaps between actual draws had p95 100.1 ms, maximum 132.7 ms. All 17 gaps over 50 ms occurred behind a panel or at its boundary, where drawing intentionally slows. Active draws were at most 42.3 ms apart. First draw after receipt took at most 40.5 ms. The same 0.43 route had a maximum active gap of 42.9 ms, first draw within 41.3 ms and 15 covered or transition gaps over 50 ms. A separate three-round run had no active gap above 41.9 ms. Live WebGL buffers started at 371, peaked at 523 and ended each round at 473. The second and third rounds each created and deleted 250 buffers and linked no more programs. These counts do not measure GPU memory or exclude leaks over longer journeys.

## Reproduce

Use the installed dependencies and the [frozen local bundles](world-0440.md#verification). Set `OLD` to an absolute, trusted local copy of the optimized 0.43.0 sources and matching `DZ-Bi-T9` bundle. Its [source and bundle digests](performance-0430.md#verification-and-limits) identify the local reference. A running server alone is insufficient for the source profiles. Keep audit passes separate from timings. Repeat busy, simulation and 1,000-mage pairs three times and cold atlas starts five times. Run the quiet passes individually. For the contention trace repeat the single-host stall command with `npm test` and the Chrome journeys running locally.

```sh
for count in 600 1200
do
  VELTHRAIN_BASELINE="$OLD" node tests/patrol-profile.mjs "$count"
  VELTHRAIN_AUDIT=1 VELTHRAIN_BASELINE="$OLD" node tests/patrol-profile.mjs "$count"
done
VELTHRAIN_STALLS=1 node tests/patrol-profile.mjs 1200
node tests/network-profile.mjs "$OLD" 200 60
VELTHRAIN_AUDIT=1 node tests/network-profile.mjs "$OLD" 200 60
(cd "$OLD" && npm run profile:realm)
npm run profile:realm
node tests/simulation-profile.mjs "$OLD"
node --expose-gc tests/world-scale-profile.mjs --compare "$OLD"
for root in "$OLD" "$PWD"
do
  (cd "$root" && node --expose-gc tests/world-scale-profile.mjs --timings)
  (cd "$root" && node --expose-gc tests/world-scale-profile.mjs --visit)
done
VELTHRAIN_BASELINE="$OLD" node tests/patrol-frames.mjs
for root in "$OLD" "$PWD"
do
  (cd "$root" && npm run profile:frames -- tablet)
  (cd "$root" && npm run profile:frames -- mac)
  (cd "$root" && node tests/render-profile.mjs redmi)
  (cd "$root" && ROUNDS=1 MAP_HOLD_MS=350 node tests/travel-profile.mjs redmi)
done
ROUNDS=3 MAP_HOLD_MS=350 node tests/travel-profile.mjs redmi
report="test-results/mixed-044-$(date +%s).jsonl"
VELTHRAIN_REALM_SIZE=200 node tests/realm-capacity.mjs 200 60 30 --play --soak --mixed > "$report"
node tools/capacity-report.mjs --soak "$report"
```

With only the new source, `VELTHRAIN_LEGACY=43` requests the older movement format in the current benchmark drivers. `VELTHRAIN_LEGACY=1` also disables the 0.43 movement optimization. These switches compare wire formats on today's host. Comparing host work requires both source versions.

An extra local check used two distinct mages in the same cell with different inventories, drops, owner events and gold. Each combination ran 60 changing siege broadcasts. The check skipped one alternating recipient every ten broadcasts, reversed delivery order each frame and verified the roster and private values on return. Both mixed orders and two battle readers passed all 18 reset checks. This was an additional in-memory check outside the suite totals.
