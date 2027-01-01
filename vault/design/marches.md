---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Roads across the ten lands

[DD-088](../requirements/DD-088-marches.md) gives every land a stretch of open countryside between its two [wards](districts.md#follow-a-district). Each region is called a march. You can cross it on foot, stop to trade or turn off the road to hunt. The [world atlas](world-atlas.md) in [DD-007](../requirements/DD-007-atlas.md) shows how the lands connect. Switch to the local map to walk a route.

From each western gate, the 60 m path south reaches a [practice arena](practice-arenas.md). Use **Map → Practice arena** to follow it. The walking guide uses a separate destination so existing village and trail indices remain stable. The regional survey includes the cleared court. The trails column still measures only hunting forks.

## Scale and activity

In the Vale, enter Lantern Ward from Rookhaven. Walk north to the road arch and use the passage to The Wold of Lanterns. Follow the main road through Rowan End, Brockford and Heather Cross. The eastern gateway leads to The Star Weald in Alderwick. Walking past the ward arch instead takes you towards the tomb. Each arch crossing is an explicit action. Between the two countryside gates, all three villages and eight camps share one continuous outdoor space.

The central chart spans 1,600 × 1,080 m on all ten roads. Gates stand 1,360 m apart and bends add 157 to 334 m. The [expanded mainland](mainland-scale.md) extends eight regions to 6,500 × 4,560 m each. Their footprint is 237.12 km². Eirn and Othrys retain the original dimensions, giving 240.576 km² for the ten marches. [Living Continents](living-continents.md) connects nine land borders and three ferries. The [campaign crossings](continents.md) remain available.

## Regional survey

All distances are in metres. The main road follows the centreline through the three villages. The trails column sums the eight routes from their respective forks to the camps, including the final unmarked 52 m on four trails. The local map lists straight-line distance to a marker. A walking guide may cover more ground.

| Land | March | Room | Centre (X, Z) | Main road | Trails | Terrain Y | Trees | Rocks |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| Vale | The Wold of Lanterns | 84 | (75000, 0) | 1564 | 3006 | -4.0 to 13.6 | 2647 | 735 |
| Eirn | Saltwind Strand | 85 | (58750, 0) | 1590 | 3129 | -3.0 to 10.3 | 106 | 52 |
| Orsava | The Copper Waste | 86 | (75000, 4560) | 1594 | 3255 | -5.0 to 16.7 | 1206 | 758 |
| Norrveil | Boreal Reach | 87 | (75000, -4560) | 1627 | 2912 | -6.9 to 23.0 | 2077 | 926 |
| Selka | The Alder Delta | 88 | (68500, 4560) | 1573 | 3156 | -2.8 to 9.5 | 3131 | 660 |
| Dhoram | Riven Crags | 89 | (81500, 4560) | 1582 | 3040 | -7.6 to 25.0 | 1320 | 971 |
| Lethra | The Silver Divide | 90 | (81500, -4560) | 1517 | 3162 | -4.7 to 15.7 | 1550 | 730 |
| Avara | Kitegrass Downs | 91 | (81500, 0) | 1558 | 3059 | -3.7 to 12.6 | 1421 | 727 |
| Mireth | The Mosswater Basin | 92 | (88000, 0) | 1600 | 3058 | -2.8 to 9.5 | 3145 | 607 |
| Othrys | The Scarp of Crowns | 93 | (97750, 4560) | 1694 | 3159 | -7.4 to 26.0 | 98 | 76 |

To repeat the survey, iterate `marches` in the [geography module](../../src/world/marches.js). For each `marchPlan(room)`, sum horizontal distances along `roads[0]` and separately along the original `trails`. Round each total once to the nearest metre. Measure `marchHeight` on the 5 m grid of 1,301 × 913 mainland or 321 × 217 island vertices. Count the accepted trees and rocks after placement. Each mainland plan has 58 building facades, 11 stalls and four gate piers. Each island has 26 facades, three stalls and four piers. The table excludes outer roads and border branches from road lengths. See the [outer circuit table](mainland-scale.md#walk-the-new-roads) for the other villages.

## Villages and hunting bands

Coordinates below are local (X, Z). East increases X and north decreases Z. Each band applies to four camps with one five-member pack per camp. Both northern and southern trails from a fork offer the same levels.

| Land | Western stop | Middle stop | Eastern stop | West camps | East camps |
| --- | --- | --- | --- | --- | --- |
| Vale | Rowan End (−348, −135) | Brockford (−12, 85) | Heather Cross (342, 140) | 1–5 | 6–10 |
| Eirn | Hookhaven (−346, 110) | Netters’ Rest (26, 165) | Driftwick (356, −130) | 11–15 | 16–20 |
| Orsava | Ocher Well (−343, 45) | Glassford (10, −160) | Emberwash (316, 90) | 21–25 | 26–30 |
| Norrveil | Birch Cradle (−341, −110) | Winterholt (−5, −155) | Pinewake (330, 160) | 31–35 | 36–40 |
| Selka | Sedgebridge (−339, 150) | Tern Mill (−21, −105) | Lockmere (345, 35) | 41–45 | 46–50 |
| Dhoram | Winchford (−337, −170) | Bellstone (17, 40) | Cinder Shelf (359, −120) | 51–55 | 56–60 |
| Lethra | Moonwell (−334, 80) | Rimeglass (1, −130) | Silverwick (319, −70) | 61–65 | 66–70 |
| Avara | Thistle Fold (−332, −70) | Windpost (−15, 165) | Longacre (333, −40) | 71–75 | 76–80 |
| Mireth | Rushbank (−330, 160) | Yewford (23, 55) | Lower Willow (347, −170) | 81–85 | 86–90 |
| Othrys | Chalkford (−328, 65) | Anchor Hill (7, −175) | Parapet End (362, 140) | 91–95 | 96–100 |

The [merchant check](../../src/world/march-gates.js) measures five metres from the village centre. The visible stall occupies a 6 × 3 m plot seven metres north of that point. Stand in the street in front of it. Villages alternate between the two existing merchant inventories. The [host](../../src/core/sim.js) resolves shop stock and checks purchases at the player's actual position.

[Pack management](../../src/core/hordes.js) uses `2001 + 40 × march index + 5 × camp index + member` for the central roads, starting at zero. The second and third creatures [wait for a damaging hit](districts.md#disposition). The 400 central and 960 outer slots contribute to the [world total](hunting-grounds.md#simulation-and-persistence) of 2,060 fixed homes. A kill leaves a 35-second deadline that survives a save. Public players share the encounter. Nearby enemies enter the [regional stream](../../src/server/region-stream.js). Campaign bosses keep their locations. [Scheduled regional hunts](regional-hunts.md#approaches) use clearings near the middle villages in the nine lands beyond the Vale. A restored 0.43 attempt stays on its southern fork until victory, abandonment or expiry.

The [four patrols per central road](road-patrols.md#distribution-and-safety) share the local cell lookup. They move close enough for a passing trader to see them. Their target and strike radii leave the road clear. At each central junction the [trail sign](road-patrols.md#reading-the-next-turn) points to the patrolled side. The guide names that turn and counts down along the road.

## Coordinates and crossings

The [room register](../../src/world/places.js) has 94 entries. The campaign and district entries retain indices 0–83. Marches use 84–93 in the order above. Subtract (room.cx, room.cz) to obtain local coordinates. The mainland uses [−3250, 3250) by [−2280, 2280) and islands use [−800, 800) by [−540, 540). Add the centre to return to the world. Brockford has world X 74988 and Z 85. Reserve the previous bands for [save migration](living-continents.md#save-safety-and-tests).

The [gate table](../../src/world/march-gates.js) maps each ward's local (0, −42) to either (−680, 0) or (680, 0) in the corresponding march. The action number after `march:` is twice the ward index on departure and one higher on return. The [simulation](../../src/core/sim.js) checks the action against the actual end within 3.5 m. Death, active combat, a duel or a finished journey prevent crossing. The [multiplayer host](../../src/rooms.js) blocks [registered crossings](../../src/expeditions/expedition-actions.js) during active trades. Opening the atlas or selecting a walking guide grants no travel permission.

At each road end, use the centre of the round stone platform to return to the ward. The high arch stands 22 m beyond the platform so the default camera has a clear view on arrival. Both art and collision use `monumentX` for its piers, at local X = ±702 and Z = ±14. Keep the interaction point, map marker and arrival at X = ±680 and Z = 0.

A save can refer to an absolute position, pack home and return deadline. Preserve room and camp order, the survey seed and the sequence of random draws that determine positions. Moving a village can change later obstacles and strand a saved character. Plan and test a migration before changing existing geography. Retain the matching earlier save when testing a downgrade.

## Navigation and collision

1. The [local chart](../../src/client/marches.js) samples elevation every 10 m on the central road, 40 m across a mainland province and 4 m on the nearby radar. Keep the two gates, three villages and eight camps in order. Separate controls expose the eight new villages, 24 new hunts and [passes and ferries](living-continents.md). The guide aims within 1.5 m of a stop. The radar can paint parts of four regions on one detail tile.
2. The [route worker](../../src/client/world-worker.js) uses [pathTo](../../src/world/paths.js) to reject walks across water and convert each leg to the correct local coordinates. Join mainland legs at their common boundary point. A clear short walk can go directly. Otherwise join the endpoints to the road network. Dijkstra's algorithm minimises horizontal metres between junctions. Reuse the last destination tree. At each fork both polylines must share the same point object.
3. For an endpoint against a wall, try a short step away from the surface. If the nearest junctions are hidden, the planner tries up to 48 intermediate points at radii of 5, 14 and 33 m. A failed search can return `null`. This bounded search permits a longer route or a failed guide from a difficult spot. Try walking into open ground first.
4. The plan uses separate 32 m buckets for terrain grading and local collision. Circular footprints cover trunks and rocks. Rounded rectangles cover buildings, stalls and piers. `marchWalkable` allows 0.3 m for the traveller. Shortcut checks expand obstacles by 0.64 m to leave room for steering around bends.
5. The [world collision grid](../../src/world/land.js) registers the same walls in world coordinates on first use. The host checks movement and projectile segments. Elevation affects the rendered surface, while these obstacle tests use the horizontal plane. A hidden tree crown leaves a visible stump and the same solid footprint.

## Rolling terrain and rendering

The [height sampler](../../src/world/terrain.js) delegates to `marchHeight`. Each 5 m vertex combines regional ridges, folds and hummocks. Level to Y = 0.1 m within 20 m of original roads, 12 m of outer roads, 32 m of gates and camps, 68 m of original villages and 64 m of outer villages. Blend back into the hills over 85 m. The outer 55 m of each province blend to the same height as its neighbours. Each sample stores millimetres relative to that level, offset by 32768 in a 16-bit unsigned array. Zero marks an unsampled vertex. See [page reuse](mainland-scale.md#work-per-view).

A square is split along its northeast to southwest diagonal. Within a cell, let `a` and `b` denote the fractions travelled east and south. For `a + b ≤ 1` the heights at the northwest, northeast and southwest corners carry weights `1 − a − b`, `a` and `b`. Beyond the diagonal the southeast, southwest and northeast weights are `a + b − 1`, `1 − a` and `1 − b`. Changing this split on only one side makes feet and scenery float or sink.

The [landscape renderer](../../src/render/world/marches.js) recycles a 6 × 6 window of 150 m meshes per cached province. Each full mesh holds 30 × 30 cells and the window contains at most 64,800 terrain triangles. Edge normals sample the same grid. Prepare terrain up to 340 m away. Prioritise the first 265 m and fill at most one farther tile per update during ordinary travel.

The road mask uses 36 one-channel layers of 122 × 122 texels, including a one-texel guard band on each side. The 535,824 bytes cover just the mask values. Blend forest ground with paving along a 7 m main road and 4 m trails. Widen into village squares. Visibility of the road paint has no effect on travel. [Ward buildings](../../src/render/world/boroughs.js) supply regional palettes, roofs and stalls.

Make the arrival visible from either direction. Timber frames, window lights and regional cloth mark the outward faces of the first and last buildings. From west to east, the banners bear one, two or three gold diamonds. These surface details share existing materials and leave street clearance unchanged. The local minimap can show a 64 m diameter. Its 128 × 128 m cached tile at four pixels per metre leaves 32 m on each side for travel. Refresh when either axis exceeds 31 m of displacement and round the tile centre to the nearest metre.

The [architecture manager](../../src/render/world/architecture.js) stages `marchArt` in steps. It can discard unfinished geometry when a traveller turns back. Keep private geometry, materials and textures under the builder's disposal hook. Instanced spruce crowns and trunks follow camera range. Grass uses a moving 5 × 5 grid of 20 m cells with at most 72 planes per cell. Only newly entered cells need fresh placements. These are rendering choices and do not create server entities.

## Verification and limits

Run `DD_REQUIREMENT=vault/requirements/DD-088-marches.md npm run test:bdd` for the [walking and map scenarios](../../tests/march-steps.js). Repeat the focused checks with `node --test tests/marches.test.js tests/march-walk.test.js tests/march-play.test.js tests/march-art.test.js`.

- [Geography](../../tests/marches.test.js) covers bounds, gate and merchant clearance, routes, and starting against an obstacle.
- [Guided walking](../../tests/march-walk.test.js) runs the worker and simulation through the 130 destinations with enemies removed to isolate navigation. A live fight may interrupt a walk.
- [Game rules](../../tests/march-play.test.js) cover crossings, trade classification, merchant prices, shared packs, checkpoint recovery and visibility to nearby players.
- [Public crossings](../../tests/district-network.test.js) verify two separate logins in the same Othrys region after a restart. The [simulation scenario](../../tests/march-steps.js) tests 200 dispersed viewers across two sets of occupied sites and a return to Sanctuary.
- [Art tests](../../tests/march-art.test.js) compare geometry with height samples, check camera clearance at arrival and check cleanup after normal and cancelled preparation. They do not measure frame times on a physical tablet or establish server capacity.
