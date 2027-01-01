---
id: DD-086
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Beyond the old city gates

Two settlements on each of ten lands gain streets, market services, open pack grounds, a tomb and branching catacombs. Keep the existing story district and put its gate on the local chart. Only a nearby living traveller out of combat may cross. A stair must return to the correct district. Preserve all old room and travel indices.

Each ward must also offer a distinct north street arch to the [regional road](DD-088-marches.md). Show the road and tomb separately on the local map. Walking through the opening must leave the tomb accessible. A traveller must explicitly choose the road to cross and must arrive at the matching ward arch on the return trip.

The rear camp of each crypt now guards [five seals and an optional boss](DD-093-tombs.md). Keep the entrance, two galleries and connecting corridors independently accessible.

## Acceptance criteria

```gherkin
Scenario: Reach the expanded Rookhaven market
  Given a mage beside the Rookhaven outer gate
  When the mage enters the ward
  Then the south entrance of the new Rookhaven district is underfoot
```

## Decisions

[Design](../design/districts.md) · [Atlas](DD-007-atlas.md) · [Road connections](../design/marches.md#coordinates-and-crossings)

## Implementation

[Plan](../../src/world/boroughs.js) · [Arch pairings](../../src/world/march-gates.js) · [Ward destinations](../../src/client/boroughs.js)

## Verification

[Steps](../../tests/district-steps.js) · [Coverage](../../tests/districts.test.js) · [Road crossings and return points](../../tests/march-play.test.js)
