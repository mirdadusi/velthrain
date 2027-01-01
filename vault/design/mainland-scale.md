---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# The mainland at 237.12 km²

[DD-090](../requirements/DD-090-scale.md) changes physical distance in Velthrain's metre grid. The area target is the player's design goal. No external game coordinates, units, terrain or artwork determine our map. Count each of the eight connected provinces once. Preserve Eirn and Othrys at their existing scale and keep the Vale campaign and interiors outside the total.

Each mainland province measures 6,500 m east to west and 4,560 m north to south. Its existing central road, three villages, two ward gates and eight hunt locations keep their local positions. The outer road is a circuit through eight trading villages. Three off-road hunting sites per village reuse its province's level progression. The game must use the same positions for visibility, collision, routing, rendering and saves.

## What the area measures

Velthrain uses one horizontal world unit per metre. The [province register](../../src/world/marches.js) gives the bounds used by movement. Multiply 6,500 by 4,560 for 29,640,000 m² per province. Eight provinces give **237,120,000 m²**, or **237.12 km²**. This is 17.15 times the previous mainland footprint of 13.824 km². Eirn and Othrys each contribute another 1.728 km² to the separate ten-region total of 240.576 km². Ignore the size of the island insets on the [atlas](world-atlas.md).

This is a plan view. Hills do not add area, and a tree, wall or building can block part of a measured cell. The sea between regions contributes nothing. Never use the rectangle enclosing the entire atlas, which includes seas and missing corners. Check ownership independently at the northwestern corner of each half-open 10 m square, then check every common edge.

## Walk the new roads

At Sanctuary choose **Map → Lantern Ward**, follow the guide and enter at Rookhaven. Go north past Mara and through the arch into The Wold of Lanterns. **Map → Central road** gives a close view of the old villages. Choose **Province → Briarwatch** to start north. Inspect the village's three hunts, or follow the guide into the square and trade. Outside the central chart the map opens at province scale. The world atlas lets you inspect a destination without moving there.

The [outer roads](../../src/world/frontier-roads.js) use a separate deterministic seed. Starting at the northern stop, each road leads clockwise to another village with three hunting forks between the two. The four legs beginning at the north, northeast, east and southeast stops serve the upper five levels of the region. The remaining four serve the lower five. The central villages and [level bands](marches.md#villages-and-hunting-bands) remain in place.

| Province | Circuit in metres | Villages clockwise from north |
| --- | ---: | --- |
| Vale | 15014 | Briarwatch · Millcross · Larkstead · Thornebridge · Hartwick · Fenlea · Oakrest · Foxden |
| Orsava | 14831 | Saffron Well · Brickglass · Vermilion Ford · Ashspire · Sunvault · Claymere · Cinderwatch · Sandwake |
| Norrveil | 14849 | Snowfall · Ivory Harbour · Driftwood Holt · Blue Tarn · Elkstead · Frosthaven · Icewind · Silverpine |
| Selka | 14919 | Grey Heron · Mosswick · Nine Reeds · Fordwater · Sedge End · Duckmere · Barley Lock · Hazelbrook |
| Dhoram | 15261 | High Foundry · Rookstone · Coalbridge · Anvilwick · Ember Vale · Brassgate · Old Bell · Cragford |
| Lethra | 14941 | Pale Spire · Starglen · Moonrise · Quartz Hollow · Nightfall · Glasspool · Duskbridge · Bright Scar |
| Avara | 14581 | Eagle Nest · Westwind · Saddleford · Hayfield · Lark Hill · Red Kite · Goldmead · Stormbreak |
| Mireth | 14812 | Sallowfen · Heronwake · Greenwater · Old Cypress · Moss Gate · Reedwatch · Drowned Oak · Watermill |

To reproduce the circuit length, sum the distances between consecutive points on the eight roads joining the outposts. Round once to the nearest metre. Leave out the hunting forks and the roads to the centre, passes and ports. There are 64 new trading villages and 192 new five-member camps. Each square has four houses and a stall 6 m east and 7 m north of the centre. Enter trade within 5 m of the centre. A house has a solid footprint. No new interior is implied by a facade.

## Movement, encounters and old saves

The mainland grid starts at the Vale centre (75000, 0). Add 6500 per column east and 4560 per row south. The [survey](marches.md#regional-survey) lists all centres. The east or south neighbour owns a shared edge. Use both coordinates, including when a party spans the four corners. A crossing keeps ordinary movement. At the coast a local guide stops at the pier and the host checks the boarding command.

The [route planner](../../src/world/paths.js) splits cross-border walks. Between provinces, prefer fewer ferries and then fewer crossings. Within a province, the road graph now has loops. Count metres with Dijkstra's algorithm. A breadth-first search could favour a long detour with fewer turns. Cache one destination tree per plan. Keep the existing clear short walk and contact handling near solids. Keep both ward gates at local X ±680. Walking speed remains 5.8 m/s on level ground.

[Encounter slots](../../src/core/hordes.js) for the new camps start at 3001 + 120 × province index + 5 × camp index + member, with indices starting at zero. Skip the island blocks. Leave 2001–2400 for the central roads. Only query the visitor's 96 m cell. Each intersecting cell knows about the pack's 48 m pursuit circle. At 18 m a group can activate if its members are ready. Keep the 35-second return deadlines even when the last visitor leaves. See [hunting grounds](hunting-grounds.md#simulation-and-persistence).

The [position migrator](../../src/world/geography.js) recognises the 0.39 road bands and 0.40 rectangles before validating saved slots. Translate relative to the former centre without rescaling the point. For records within 4 m of a moved 0.40 pier in the Vale, Selka or Mireth, preserve the offset from that pier instead. The new band is disjoint from both previous bands. Check active and dormant heroes, pack homes, attacks, targets and dropped items. A second load must not move any record. Retain the matching old checkpoint for a rollback.

## Work per view

The [lost waymarks](discoveries.md) give the quieter corners four places to visit per mainland province. Keep their client-side stars on the province map and radar. The world overview, surveyed roads, collision and encounter grids stay unchanged.

The [circuit patrols](road-patrols.md) add two melee opponents on each leg's middle branch. They reuse the local catchment and deadlines, with no simulation beyond pursuit range. A [trail sign](road-patrols.md#reading-the-next-turn) at each of the three turns uses the same survey as the walking guide. One local mesh suffices even where the road changes direction.

For the [atlas](world-atlas.md), keep each graded road or point as a span of 32 m rows in every column it intersects, in survey order. Clear the old core's trees and rocks against the same 12 m approach corridors before publishing the grove list. Keep the random draw order fixed. Survey and scenery passes reuse one scratch list per plan so their scattered queries leave the traveller's local cells alone.

Local height and route queries resolve the exact cell from the column. Reuse 32 × 32 slots per plan, tagging each slot with its absolute cell so a wrap cannot return the wrong road. A slot serves one synchronous lookup at a time. Both the atlas and detailed caches belong to the current JavaScript context and expire with it. They never enter saves.

Keep the same 5 m terrain grid. [Height pages and nearby features](../../src/world/marches.js) are shared by gameplay and presentation. Each sampled province reuses an 8 × 8 ring of 32 × 32 sample pages, 16 bits per height. A page tag distinguishes the absolute location when a slot wraps. This caps height values at 128 KiB per plan. It does not bound total memory. Local collision buckets use a row stride of 256 and the world grid uses 4096 to avoid collisions between unrelated cells.

[Rendering](../../src/render/world/marches.js) keeps up to 36 terrain meshes per cached province. A 150 m tile has 30 × 30 cells and at most 1,800 triangles. Nearby trees and rocks come from 128 m bins queried up to 300 m away on either axis when entering a new 20 m cell. Regional plans still store deterministic placements. The [scene manager](../../src/render/world/architecture.js) can prepare four adjoining regions at a corner. Include that case when measuring frame time and memory on devices.

## Verification

Run the [executable examples](../requirements/DD-090-scale.md#acceptance-criteria) before changing any dimensions. Use the [measurement record](../evidence/mainland-0410.md) to repeat the cell survey, routes, merchant checks, pack checks and migration exercises. Check [atlas and local work](../evidence/world-scale-0430.md) separately, including the first walk after surveying.
