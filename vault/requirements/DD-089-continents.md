---
id: DD-089
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Living Continents · 0.40.0

A traveller can walk continuously between eight mainland provinces. A route into another province must be ordinary movement with no command, invulnerability grant or arrival screen. Ships provide three reversible water connections. Boarding requires a living player at the correct quay outside combat, duels and trade. Keep the existing campaign gates, quests, district entrances and hunting levels accessible.

The world atlas must show actual connected land and separate islands, reachable settlements and hunting grounds. Highlight the selected route. Distinguish travel on foot and by sea. Keep the local guide and normal controls available. No region may use relief, art, names or routes taken from a reference game.

Apply the [DD-090 scale and migration rules](DD-090-scale.md) to all nine walkable borders, three ferry routes and the local guide. Preserve the island bounds.

## Acceptance criteria

```gherkin
Scenario: Cross a land border
  Given a mage facing the northern pass from the Vale
  When the mage walks north for two seconds
  Then the mage reaches Norrveil on foot without a travel event or protection

Scenario: Sail from the correct quay
  Given a traveller beside the Vale ferry to Eirn
  When the traveller tries to board away from the pier and then at the pier
  Then only the second request carries the traveller to the Eirn landing

Scenario: Plan a transcontinental journey
  Given the traveller opens the continental route book
  When the traveller plans all journeys from the Vale
  Then seven other mainland lands are walkable and each overseas destination requires a ship
```

## Decisions

[Continuous terrain and travel](../design/living-continents.md) · [Atlas](../design/world-atlas.md)

## Implementation

[Physical geography](../../src/world/marches.js) · [Walking guides](../../src/world/paths.js) · [Passage permissions](../../src/core/sim.js) · [Terrain streaming](../../src/render/world/architecture.js) · [World atlas](../../src/client/atlas/world-plate.js)

## Verification

[Executable examples](../../tests/continent-steps.js) · [Border checks](../../tests/continents.test.js) · [Save migration](../../tests/march-migration.test.js)

[Streaming](../../tests/continent-streaming.test.js) · [Real connections](../../tests/continent-network.test.js) · [Browser journey](../../tests/continents-browser.mjs) · [Results and limits](../evidence/living-0400.md)
