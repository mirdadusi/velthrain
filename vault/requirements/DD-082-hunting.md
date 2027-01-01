---
id: DD-082
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Hunting grounds in the Ashen Vale

Walk beyond the old border or take a waystone to open terrain where a mage can practise against a group of familiar enemies at every level from 1 to 100. Maintain the same encounters in solo and public play. Joining a party or bringing a stronger character must never duplicate or rescale the pack. Preserve all prior travel destinations, interiors and saves.

The same group rules apply to [district hunting camps](DD-086-districts.md) and the [eight countryside camps in every land](DD-088-marches.md). Two creatures in each group [wait for a damaging hit](DD-087-disposition.md). Keep the 100 Vale, 600 district, 400 central road and 960 [outer road](DD-090-scale.md) homes distinct. Travelling between areas must preserve each fallen enemy’s remaining wait.

The [rear tomb](DD-093-tombs.md) in each crypt holds its fallen slots while a visitor clears the pack and challenges its guardian. All other packs keep the ordinary refill rules.

## Acceptance criteria

```gherkin
Scenario: Approach Cindermead as a pair
  Given two mages at Sanctuary in the public Vale
  When both take the Cindermead waystone and walk north
  Then they meet one shared pack covering levels one through five

Scenario: Hunt at the level cap
  Given a solo mage at level one hundred on a later journey
  When the mage walks west from Crown of Frost
  Then the last pack covers levels ninety six through one hundred without a boss
```

The stone must offer a clear landing. Keep the four approaches open to movement and projectiles. Each fallen enemy waits 35 seconds of world time before returning and waits longer if the spawn is occupied. Active enemies and the remaining wait must survive a save and reload. An unvisited ground costs no active enemies. A living visitor at exactly 18 m activates the pack. Retain the same survivors and wounds through 48 m inclusive in every direction. With no other visitor, release them beyond 48 m.

The World Hunts journal recommends a ground and direction for the current level. Keep each scheduled boss portrait visible and its spawn time clear of its name on desktop, tablet and phone. Choosing the recommendation opens the map without spending a scroll.

## Decisions

[Moving patrols](DD-094-road-patrols.md) share the world-time refill and reward rules. They have separate slots and wake from farther away than the stationary packs.

[Hunting grounds](../design/hunting-grounds.md) · [Atlas](DD-007-atlas.md) · [Progression](DD-012-ascent.md)

## Implementation

[Grounds and roads](../../src/world/hunting.js) · [Regional camps](../../src/world/marches.js) · [Encounters](../../src/core/hordes.js) · [Simulation](../../src/core/sim.js)

## Verification

[Scenario steps](../../tests/hunting-steps.js) · [Traversal, combat and persistence](../../tests/hunting.test.js) · [Pursuit boundary](../../tests/hunting-pursuit.test.js) · [World census](../evidence/monster-coverage.md)

[District formations](../../tests/districts.test.js) · [Shared countryside packs and recovery](../../tests/march-play.test.js)

[Level-based route](../../src/client/hunting-guide.js) · [Every direction](../../tests/hunting-ui.test.js) · [Map and approach](../../tests/hunting-browser.mjs)
