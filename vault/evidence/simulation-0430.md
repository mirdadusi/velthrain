---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Local simulation and save costs · 0.43.0

The [world performance investigation](performance-0430.md) covers delivery to clients. Here we isolate the simulation. An advancing enemy used to check every living enemy for contact, even those fighting on other continents. The [ordered grid](../../src/core/battle-grid.js) limits those checks once enough enemies are moving. It changes no activation distances, update rates or combat rules. See [DD-073](../requirements/DD-073-field-combat.md) and [the movement decision](../design/field-combat.md#keeping-space-between-monsters).

## Reproduce

Run `node tests/simulation-profile.mjs` locally. For a paired run append the root directory of a trusted local copy of 0.43.0 before the movement change. The [profile](../../tests/simulation-profile.mjs) creates five public worlds per version, each with 200 simulated level 50 mages and loot seed 9283. No accounts or files are saved. The paired run alternates execution order, compares the events after every step and checks equality of the final worlds and room saves.

Each world wakes for 250 ms. Outside Sanctuary the test grants 120 s protection to keep the mages present. The quiet case starts 16 m along the z axis from each of 80 central camps and 15 hunting sites in each of eight outer lands. Moving places the same mages at a 5 m offset after waking. Arc adds staggered Arc Bolt requests for 20 mages per step. Patrols uses the same requests at all 104 patrols and the first 96 camps. Sanctuary leaves everyone at home.

## Paired observations

Local Apple silicon, Node 26.15.1. Each row compares the same 0.43.0 scenario before and after the movement change. Each sample measures CPU work for one 50 ms simulation step using an elapsed clock. Discard 20 warm-up steps and measure 60 more. Enemy time is part of step time. All 400 event batches, five final worlds and five room saves matched.

| Case | Starting enemies | Mean step, ms | p95 step, ms | Mean enemy work, ms |
| --- | ---: | ---: | ---: | ---: |
| Sanctuary | 146 | 0.163 → 0.165 | 0.191 → 0.197 | 0.101 → 0.101 |
| Quiet | 1,146 | 0.675 → 0.671 | 0.834 → 0.853 | 0.546 → 0.545 |
| Moving | 1,146 | 7.862 → 1.845 | 12.537 → 2.535 | 7.607 → 1.581 |
| Arc | 1,146 | 9.075 → 2.959 | 11.768 → 3.861 | 7.869 → 1.740 |
| Patrols | 834 | 7.412 → 2.542 | 9.875 → 2.961 | 6.372 → 1.438 |

The mean moving step fell by 76.5%. The quiet cases stayed close to baseline. A dense crowd in one place can still require checking every local pair.

## Save checks

At the end of each run, encode the room view as JSON and restore it using the party loader ten times. Discard the first two timings. Compare the restored room view with the saved data. Separately resume all 200 mages and compare position, health, kill count and gold. All checks passed. The size of the room save stayed identical for each pair.

| Case | Room bytes | Mean encode, ms | Mean parse and load, ms |
| --- | ---: | ---: | ---: |
| Sanctuary | 45,627 | 0.073 → 0.065 | 0.793 → 0.702 |
| Quiet | 317,338 | 0.346 → 0.357 | 4.183 → 4.134 |
| Moving | 336,687 | 0.428 → 0.373 | 4.276 → 4.087 |
| Arc | 339,958 | 1.689 → 1.689 | 4.567 → 4.707 |
| Patrols | 269,567 | 1.503 → 1.503 | 3.588 → 3.704 |

These are short in-memory observations subject to scheduling and garbage collection. They exclude player record storage, disk writes, sockets, projection, rendering and device testing. They cannot establish sustained server capacity.

## Regression checks

The [executable skirmish](../../tests/field-combat-steps.js) failed before the change with 20 reads of a distant frozen enemy's x position. It now takes 12, with exact agreement on events and positions for the 20 wraiths in the isolated fight. The [combat index tests](../../tests/combat-index.test.js) also check ordered comparisons after a cell crossing, a large move, a death, an insertion and a replacement, plus the small active group case.

```sh
node --test --test-name-pattern=DD-073 tests/behaviour.test.js
node --test tests/combat-index.test.js
```
