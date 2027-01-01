---
id: DD-088
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Room to travel between settlements

Extend every land with a continuous outdoor journey between its two [districts](DD-086-districts.md). The reference concerns distances and the frequency of towns and hunting grounds. Use only original Velthrain locations, landscape and assets.

Keep a 1,600 × 1,080 m central chart in each land with two gates at least 1,350 m apart. [DD-090](DD-090-scale.md) extends eight regions beyond this chart and supplies their province maps. Space three trading villages along roads and eight hunting camps across the surrounding countryside. Leave places where a traveller can walk without starting a fight. Reuse shared packs, peaceful creatures, levels, loot, shops, PvP, weather and save rules. A player can walk to the other settlement without a forced loading screen or a teleport along the way.

A traveller approaching a village from either direction should recognise its region by the buildings facing the road. At minimap scale, show nearby buildings and forks at sufficient resolution for movement. Reuse the same detailed view until the character leaves the surrounding area. Keep the full road map separate so opening it does not disrupt navigation.

[DD-089](DD-089-continents.md) joins the eight mainland regions. Add passes and ferry landings to the local routes without reordering the existing thirteen identifiers. Show the next terrain and road on the minimap before crossing. The guide must finish inside the neighbouring province on foot and stop at the pier for a ship. Give a tap instruction on touch devices and a keyboard prompt on desktop.

## Acceptance criteria

```gherkin
Scenario: Walk between two distant gates
  Given a traveller at the western gateway of each countryside
  When the traveller asks for the eastern settlement
  Then every route crosses at least thirteen hundred metres of walkable land

Scenario: Look up a local hunt
  Given a traveller at the western gateway of each countryside
  When the traveller opens each road map
  Then each map offers two exits three villages and eight hunting destinations without starting a journey

Scenario: Hunt in different parts of a busy world
  Given two hundred mages at separate hunting sites across the ten lands
  When some mages move from the Vale to the farthest roads and then everyone leaves the hunts
  Then each visitor sees only local hunting packs and a save restores every occupied slot once
```

## Decisions

[Patrols](DD-094-road-patrols.md) move beside the central route in all ten lands. Mark their branches and give the remaining road distance to the next turn during a guided walk. Keep a safe line through the villages and avoid the courts and gate approaches.

[Geography, navigation and multiplayer](../design/marches.md)

## Implementation

[Terrain](../../src/world/marches.js) · [Gate checks](../../src/world/march-gates.js) · [Local chart](../../src/client/marches.js) · [Rendering](../../src/render/world/marches.js) · [Spawns](../../src/core/hordes.js)

## Verification

[Steps](../../tests/march-steps.js) · [Terrain tests](../../tests/marches.test.js) · [Travel and combat](../../tests/march-play.test.js) · [Rendered landscape](../../tests/march-art.test.js) · [Worker and movement](../../tests/march-walk.test.js) · [Browser journey](../../tests/march-browser.mjs) · [Verification record](../evidence/districts-0390.md)
