---
id: DD-090
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Walk a mainland of roughly 237.1 square kilometres

Measure Velthrain's own [connected provinces](DD-089-continents.md) in horizontal gameplay metres. Eight non-overlapping rectangles of 6,500 × 4,560 m must form a continuous mainland of 237.12 km². Exclude sea, both island regions, the separate starting map and all interiors. Count the ground beneath trees and buildings. Do not inflate distances by slowing the mage or changing the units on the atlas.

Keep old towns, quests and central roads. Put trade and level-appropriate hunting into every added region, with a guide, a usable local map and paths to the adjoining land or quay. Preserve existing positions relative to their home region, pier access, hunting slots and loot deadlines. Keep terrain work local to the camera. Water stays impassable except through authorised crossings.

## Acceptance criteria

```gherkin
Scenario: Measure the connected mainland
  Given a surveyor on the Vale road
  When the surveyor measures each province reachable entirely on foot
  Then the eight connected surfaces total 237.12 square kilometres without counting the islands

Scenario: Keep real distances
  Given a mage one kilometre east of the Vale centre
  When the mage walks east for ten seconds
  Then the mage travels 58 metres on the expanded mainland without a travel event

Scenario: Trade and hunt away from the original roads
  Given a traveller in each mainland province
  When each traveller explores the new villages and follows the frontier hunting paths
  Then every trader is accessible and each frontier hunt can wake a local pack

Scenario: Survey the whole atlas before walking
  Given a fresh survey for the ten atlas sheets
  When a reader inspects the roads and markers before walking in Mireth
  Then all 386 markers are available without cached terrain cells and only Mireth fills a bounded local index
```

## Decisions

[Moving patrols](DD-094-road-patrols.md) also occupy selected branches along all eight mainland circuits. Mark the 192 outer hunting turns, including 64 patrol turns. Keep the 40 central patrol turns identifiable on the road and during guided travel. The island roads retain their smaller scale and have central patrols only.

An atlas survey can describe roads and groves from their seeds. Build detailed 32 m road grading cells on local demand, with at most 1,024 cells per plan. Visiting, charting and revisiting in different orders must give identical heights, collision, trees and paths.

The [lost waymarks](DD-096-discoveries.md) use the local province map and existing clear ground. Their optional guides preserve every numbered road destination and the 386 markers on the world overview.

[Area, world coordinates, scale and streaming](../design/mainland-scale.md) · [Atlas](../design/world-atlas.md)

## Implementation

[Survey](../../src/world/marches.js) · [Guide](../../src/world/paths.js) · [Hunting](../../src/core/hordes.js) · [Terrain](../../src/render/world/marches.js)

## Verification

[Executable examples](../../tests/scale-steps.js) · [Bounds and paths](../../tests/mainland-scale.test.js) · [Save migration](../../tests/march-migration.test.js) · [Measured results](../evidence/mainland-0410.md)

[Local terrain and route audit](../evidence/world-scale-0430.md)
