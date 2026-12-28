---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain 0.37.5 · Frame stalls during movement

Two stalls on 0.37.4 spent most of their time inside rendering. Neither carried a quality change or an explicit shader preparation request. This establishes where to look. The old version did not distinguish building a costume, issuing a shadow pass and waiting inside a driver call. The same observations included delayed updates followed by bursts. A burst alone cannot identify its cause. Keep reports and all identifiers private.

## Reproduction

Use an unchanged route and preset before enlarging the map or adding combatants. Walk from the Sanctuary past a group of opponents, enter a city and circle the first residents. Reverse direction twice and return. Fight on the first approach, then leave while a model is being built. Check that the warning, nameplate and actual position agree and the final outfit arrives. Repeat with a fixed High or Ultra preset. Confirm the selected lighting and shadows remain in use. Compare [frame phases](../guide/diagnostic-reports.md#reading-a-freeze), paired update gaps, 95th and 99th percentiles and stalls per active minute. An optional preview is enough for local testing.

## Automated checks

The [DD-070 scenario](../requirements/DD-070-responsiveness.md) failed on 0.37.4 at the missing shadow probe. Its synthetic 480 ms gap now captures a 450 ms draw, including 50 ms of shadow work, one additional shader program and a long render between state deliveries. [Reporter tests](../../tests/diagnostic-report.test.js) check resource disposal, the pause boundary, detached previews, malformed nested data, backwards compatibility and a worst-case 24 KiB envelope. The [upgrade drill](../../tests/recovery-drill.test.js) uses isolated accounts, trades and progress. It tests rollback before admission and a subsequent restart.

The [previous comparison](delivery-0374.md) is a baseline. No physical tablet, public load, new capacity limit or daily endurance qualification is implied.

## Local runs on 28 December 2026

Chrome on an Apple M2 Pro ran the production build `DsWFqYnH`. Use the same frozen revision for both commands. The High run emulates a tablet viewport on the Mac GPU.

```sh
SOAK_SECONDS=90 node tests/travel-profile.mjs mac
FIXED_QUALITY=1.25 ROUNDS=2 node tests/travel-profile.mjs tablet
```

| Fixed preset and path | Frames | p95 interval | Longest interval | Intervals ≥250 ms |
| --- | ---: | ---: | ---: | ---: |
| Ultra, 2880 × 1800, three circuits over 90 seconds | 5,399 | 16.8 ms | 33.3 ms | 0 |
| High, 1492 × 1042, 16 destinations, first visit | 1,118 | 16.7 ms | 33.3 ms | 0 |
| High, same destinations on return | 1,120 | 16.7 ms | 16.8 ms | 0 |

Ultra covered 209 m and 36 casts. Across 901 packets the maximum press-to-send time was 32.2 ms. The longest draw measurement reached 56.8 ms. The first High circuit linked 14 programs, including some after arrival, and ended at 1,335 live buffers. The second linked none and created and deleted 464 buffers apiece. Its longest first draw fell from 45.7 to 25.6 ms. These observations motivate checking a cold route alongside a warm one. They do not prove zero future stalls, zero uploads or absence of leaks. The earlier build also completed short routes without a 250 ms freeze.

The [delayed delivery replay](../../tests/delivery-browser.mjs) on High and Ultra found two injected long gaps followed by bursts and one hold in each browser and preset. The longest render during the peak gap was 3 ms in Chrome and 4 ms in WebKit. Neither client mistook this delay for a long render. Both passed diagnostics with explicit consent and a private local receipt, the 0.37.4 update and rollback, quality changes, combat input and save pauses. Chrome also passed reconnection, obstruction visibility and English and Czech local profiling. [Ultra clarity](../../tests/ultra-clarity-browser.mjs) retained 64,016 hero triangles, 2048 px shadows, multisampling and environment lighting on touch and desktop with zero pinholes.

The full local suite passed all 1,420 tests, including 257 BDD scenarios. Six rollback and restart drills passed, including upgrade from 0.37.4. The architecture audit found no cycles or unreachable modules. This checkpoint precedes the larger game world.
