---
id: DD-093
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Awaken the guardian of a rear tomb

Give each of the 20 northern burial chambers one optional Warden at the top of its five-level band. Defeat each of the rear pack's five distinct enemies in one visit to break five seals. The two peaceful enemies must still be provoked. Arrival, an empty camp, kills in a gallery and deaths during cooldown earn no seals. Preserve the existing routes, quests, Spire, journey and waystone fights.

## Acceptance criteria

```gherkin
Scenario: Finish a rear pack at the level cap
  Given a solo traveller has broken four seals in the Catacombs of the Axis
  When the last rear defender falls after the usual refill time
  Then one level one hundred tomb guardian appears and the pack stays down

Scenario: Two visitors hold a single tomb
  Given a pair sharing a newly cleared public rear tomb
  When one leaves and the other waits on the pursuit boundary
  Then the wounded guardian remains until the second visitor leaves and grants no victory
```

Hold the defeated slots while someone lives within 48 m of the rear centre. At five seals, wake the guardian on the next pack check with a living visitor within 18 m of that centre and nobody alive within 5 m of its home. A visitor at either exact boundary counts. Abandonment clears the attempt and any surviving summons and hostile shots. The next attempt needs five fresh defeats. The first three camps run independently.

Show progress, level and remaining recovery on the tomb map. Share the guardian, wounds, progress and cooldown across arrivals and restarts. On victory, preserve the public [last ward](DD-085-raid-parties.md), give eligible combatants one normal reward and leave 35 seconds to withdraw before rear refills. Require 180 seconds in solo or invitation play and 720 seconds in public before fresh kills count. A new journey starts with no attempts or cooldowns.

## Decisions

[Rear tombs](../design/necropolis.md#guardian-of-the-rear-tomb) · [Area visibility](../design/world-zones.md) · [Districts](../design/districts.md#encounters-and-saves)

## Implementation

[Guardian](../../src/core/tombs.js) · [Pack timing](../../src/core/hordes.js) · [Combat and checkpoint](../../src/core/sim.js) · [Room projection](../../src/server/region-stream.js) · [Map](../../src/client/boroughs.js)

## Verification

[Steps](../../tests/tomb-steps.js) · [Twenty chambers and lifecycle](../../tests/tombs.test.js) · [Masonry and travel](../../tests/necropolis.test.js) · [Local evidence](../evidence/world-0430.md)
