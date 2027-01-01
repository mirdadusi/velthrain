---
id: DD-007
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Drowned Horizon atlas

A mage outdoors can open **Map → Expedition charts** and inspect Eirn, Orsava and Norrveil at any level. Each crossing has three stops, a local quest and a final encounter. From the Ashen Vale, mages can sail to [Eirn](DD-011-eirn.md), board the barge to [Orsava](DD-013-orsava.md) or take the icebreaker to [Norrveil](DD-015-norrveil.md).

The atlas may point to a real waystone for exploration today. Locating a waystone must never move a mage, spend a scroll, accept a quest or submit a command to the server. Normal combat and travel restrictions apply after returning to the map.

The Vale map includes five [hunting grounds](DD-082-hunting.md) beyond the original border. Keep travel IDs 0–15 stable and append IDs 16–20. Existing travel and scroll checks govern all five destinations.

Show the [new district gates](DD-086-districts.md) on local maps, keep guide and passage separate and preserve the original story destinations. Inside a district, show a local chart with the return gate and each hunting camp.

For the central roads in [DD-088](DD-088-marches.md), show both the straight-line gate separation and the walking distance via the three villages. Preserve both gates, three villages and eight hunting grounds in every land.

Use the [regional guide](DD-095-regional-guide.md) to find patrols, scheduled hunts beyond the Vale and the inner tomb guardians. Keep the local walks separate from world atlas inspection.

The [world atlas](../design/world-atlas.md) must show all ten lands from any local map, including a tomb. Mark the current land and show both settlements, their wards and tombs, trading villages and hunting levels for the selected land. A player can zoom, pan, reset the view and return to the same local map using touch, mouse or keyboard. Labels and artwork must stay separate from the simulation.

Under [DD-089](DD-089-continents.md), draw eight mainland provinces with continuous roads at all nine shared borders. Show Eirn and Othrys offshore. Anchor each of the three ferries to its actual docks and keep the channel over water. The chart may compress sea distances. Use original artwork for all relief and shorelines.

For [DD-090](DD-090-scale.md), label the mainland **237.12 km²**. Use one scale across all eight provinces and include a 5 km ruler. Show both islands at four times that scale and label the enlargement. Draw each mainland province’s outer road through eight additional trading villages. Group the three frontier hunts near each village with their level band.

Selecting a village or hunt by name must enlarge the map, mark the surveyed position and show the full place name. **Overview** must clear the marker and restore the whole map. Zooming in must reveal the central sites that would overlap at overview. Keep all 386 stop positions available without generating every tree and collision cell.

When a player selects another land, highlight the route across roads and ferries. Label each leg **On foot** or **By ferry** and keep mainland journeys on foot. List the campaign crossings separately under **Expedition route**. From the Vale to Othrys the highlighted journey takes two land crossings and one ferry. The five crossings in the scenario below describe the campaign route. Inspecting the routes must leave the character unchanged.

## Acceptance criteria

```gherkin
Scenario: Inspect every crossing
  Given a level one mage in the Vale
  When the mage reads all nine charted areas
  Then each area shows the correct availability and no travel command

Scenario: Find the northern expedition's starting point
  Given a level one mage in the Vale
  When the mage looks up the first stop for Norrveil
  Then the chart points to the existing Stormglass Ridge waystone without changing the mage

Scenario: Read the complete route from the Vale
  Given a level one mage in the Vale
  When the mage selects Othrys in the world atlas
  Then the chart shows the five crossings and both Othrys districts without moving the mage
```

## Decisions

[The ten lands](../design/world-atlas.md) · [Mainland scale](../design/mainland-scale.md) · [Living Continents](../design/living-continents.md) · [Continents, encounters and rollout](../design/continents.md) · [Simulation ownership](../design/architecture.md)

## Implementation

[World atlas](../../src/client/atlas/world-atlas.js) · [Chart projection and artwork](../../src/client/atlas/world-plate.js) · [Crossing graph](../../src/client/atlas/world-routes.js) · [Expeditions and display](../../src/client/atlas/horizon.js) · [Nautical chart](../../src/client/atlas/sea-chart.js) · [World map](../../src/client/districts.js) · [Panel navigation](../../src/main.js)

## Verification

[Projection and route highlights](../../tests/world-atlas.test.js) · [World atlas browser tour](../../tests/world-atlas-browser.mjs) · [Route checks](../../tests/world-routes.test.js) · [Scenario steps](../../tests/atlas-steps.js) · [Progression checks](../../tests/atlas.test.js) · [Keyboard and touch journeys](../../tests/atlas-browser.mjs)
