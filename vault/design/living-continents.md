---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# The Living Continents

[DD-089](../requirements/DD-089-continents.md) joins the original [marches](marches.md) without moving campaign stations. North is decreasing Z. Norrveil and Lethra form the northern range. The Vale, Avara and Mireth run west to east at the centre. Selka, Orsava and Dhoram form the southern shore. Eirn lies off the western shore and Othrys across the eastern sea. All eight mainland provinces touch at one or more full sides. The atlas can shorten open-water distances while keeping land to a consistent scale.

## Design contract

The [0.41 mainland](mainland-scale.md) uses grid centres measured in metres from (75000, 0), with 6500 m per column and 4560 m per row. Retain gate identifiers, camp homes and the original villages. Walk through a pass in ordinary movement. Match heights at all common vertices, stage adjoining land before arrival and retain the same movement and combat rules near the boundary. Hide remote players and enemies by distance. Sea gaps are impassable except through a checked command at the local port.

Preserve the old 0.39 X bands with centres 23100 + 1900 × index and half-width 825 for a one-way migration. Move the original local position with its province, including active and dormant characters, spoils, drops, enemies and attacks. Use the paired pre-upgrade data before rollback. The original campaign and expedition coordinates remain unchanged.

## Travel table

Use **Map → World atlas** to inspect the whole route. From a ward use its north road arch to reach open country. On the local map, **Passes and ferries** lists the next available legs. The following directions work in reverse.

| Start | Destination | Road or sea passage | How to cross |
| --- | --- | --- | --- |
| Vale | Norrveil | Hoarfrost Pass | Walk north |
| Vale | Avara | The Lantern Way | Walk east |
| Vale | Orsava | Copper Cut | Walk south |
| Norrveil | Lethra | Rimegate | Walk east |
| Lethra | Avara | Moonrise Pass | Walk south |
| Avara | Mireth | Willow Causeway | Walk east |
| Avara | Dhoram | Cinder Pass | Walk south |
| Orsava | Selka | The Rush Bridge | Walk west |
| Orsava | Dhoram | Anvil Road | Walk east |
| Vale | Eirn | Lantern Sound | Board at the west quay |
| Eirn | Selka | The Reed Ferry | Board at the west quay |
| Mireth | Othrys | The Chalk Passage | Board at the east quay |

The mainland has a gross footprint of 237.12 km². Eirn and Othrys each add 1.728 km². These figures count underlying ground before collision. Exclude sea, the original campaign exterior, wards and underground maps. Each town, tomb or campaign scene still has its own entrance. Boarding transfers the player to the opposite pier. The ship is animated at the quay. Steering and exploring open ocean are outside this version.

## Ownership and routing

The [geography catalogue](../../src/world/marches.js) uses half-open province rectangles and separate island bounds. Derive lookup from the centres and keep the original index order. Each undirected crossing has two records sharing an ID. X and Z on a record are local to the departure province. Crossing a land edge costs one and a ship costs twelve. The atlas and walking planner minimise ships first and then legs, with canonical direction for ties. This recommendation is independent of walking speed, levels and quest prerequisites.

The [worker](../../src/world/paths.js) splits walking paths at exact border points. Each province builds a road graph from the highway, eight original trails, border branches and any outer village circuit and hunting forks. Use the [local guide](../../src/client/marches.js) to walk 16 m into the new province so arrival tolerance cannot stop the traveller on the old side. The guide drops on player input, combat or a change of physical area. At sea it ends 2 m inside the province, next to the moored cutter. Boarding is available within 3.5 m. The [host](../../src/core/sim.js) resolves the nearest sign again and matches its exact action. A command in the form `ferry:from:to` is separate from the original Eirn `sail:0` campaign. A request outside the correct quay cannot choose arbitrary coordinates. The existing trade gate covers both.

Use [interiorAt and areaId](../../src/world/places.js) deliberately. The first selects a province, local scene, weather and chart from both X and Z. The second keeps guidance, combat and proximity delivery continuous across the mainland. The [network guide](../guide/network.md#cross-a-mainland-border) traces two players at the pass. Each island is isolated, even with its own road guide. Neither opening the atlas nor walking a frontier issues a travel command.

## What changes in a frame

1. [Movement](../../src/core/sim.js) checks the position and physical footprints. Border crossings preserve velocity inputs, health, combat, timers and targets. Only explicit boat or doorway actions use relocation.
2. [Terrain](../../src/world/marches.js) blends toward the common height in the outer 55 m. The renderer samples matching edge normals and blends regional ground tints. New branches remove obstructing trees and rocks after the deterministic survey, keeping the other positions and pack identifiers stable.
3. [Streaming](../../src/render/world/architecture.js) measures distance to a province rectangle. Start preparing at 350 m and attach at 265 m, beyond the 235 m camera plane. At a junction retain up to four adjacent regions. As the traveller moves on, retire detached geometry and return to the ordinary two-hall budget. Approaching a city gate stages its landing and visible neighbours. Only a selected sea crossing prepares an offshore arrival.
4. [Weather](../../src/world/climate.js) mixes the nearby regional skies over 80 m on either side. Use smooth cubic weights in X and Z, exclude missing cells and normalise the remaining weights. Blend precipitation, intensity, flash, eclipse and spores. The forecast label follows the dominant region. This uses the shared clock and position, so a reconnect gives the same result.
5. The [local radar](../../src/client/marches.js) clips and paints each part of the detail tile in its own local coordinates. The [world atlas](world-atlas.md) highlights the recommended land and sea path. Campaign travel is listed separately.

## Save safety and tests

The [loader](../../src/world/geography.js) recognises old 0.39 road bands and 0.40 rectangles. Preserve the [local position or pier offset](mainland-scale.md#movement-encounters-and-old-saves). Already upgraded saves cannot match an old band. Migrate before hunting-slot validation, including a monster's home, patrol and pending strike. [Party storage](../../src/server/party-store.js) handles the active profile and remaining roster slots. Downgrade only with the matching pre-upgrade checkpoint.

Start with the three executable examples in [DD-089](../requirements/DD-089-continents.md). Run `node --test tests/continent*.test.js tests/march*.test.js tests/world-atlas.test.js` for topology, navigation, streaming, visibility, migration and projection. See [the evidence](../evidence/living-0400.md) for what was exercised and the remaining device checks.
