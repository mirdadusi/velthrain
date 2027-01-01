---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# World atlas · The ten lands

[DD-007](../requirements/DD-007-atlas.md) connects the regional charts. [Living Continents](living-continents.md) and [DD-089](../requirements/DD-089-continents.md) define the borders a traveller can walk across and the ports that need a ferry. In 0.41 the [expanded mainland](mainland-scale.md) adds an outer road through eight villages per province. [DD-090](../requirements/DD-090-scale.md) defines the area measurement.

## Reading the two routes

Select **Othrys** from the **Ashen Vale** to see how the two itineraries work.

- **Roads and ferries from Ashen Vale** highlights three legs on the map. Walk east along The Lantern Way into Avara, continue over Willow Causeway into Mireth, then sail through The Chalk Passage to Othrys.
- **Expedition route** lists the five existing campaign crossings via Norrveil, Lethra, Avara and Mireth. Each step names the departure point and landing. The first departure is Stormglass Ridge.

The route highlight follows the roads and ships. The expedition list remains available for players following the story. Both begin in the current land, including when the player opens the atlas inside a ward or tomb.

Plan scheduled hunts from the [regional guide](regional-guide.md). The world atlas supplies the route to the land. Its 386 stops retain their existing identities. The local road and tomb maps supply the final approach and encounter status.

## Cartography

Eight provinces share one mainland. Norrveil and Lethra lie in the north. The Vale, Avara and Mireth span the centre. Selka, Orsava and Dhoram form the southern shore. Eirn lies to the west, with ships to the Vale and Selka. Othrys lies across the sea east of Mireth.

The mainland covers **237.12 km²**. Each of the eight 6,500 × 4,560 m provinces contributes 29.64 km². The area excludes open water, islands, the starting map and interiors. The coastline is illustrative. Measure area from playable province bounds.

The [chart](../../src/client/atlas/world-plate.js) projects the mainland at 75/2,048 chart units per metre on a 1,200 × 802 sheet. Place the Vale centre at (442.5, 380). Add the scaled difference between province centres, then the scaled local X and Z. Increasing Z points south. Adjacent edges coincide along their full length. The 5 km ruler measures the mainland. Place Eirn and Othrys in separate insets at four times the mainland scale. Each island still measures 1,600 × 1,080 m in play.

The [countryside plans](marches.md) provide 386 stops across the ten lands.

| Places on the map | Each mainland province | Each island | Total |
|---|---:|---:|---:|
| Ward gates with tombs | 2 | 2 | 20 |
| Central trading villages | 3 | 3 | 30 |
| Central hunting grounds | 8 | 8 | 80 |
| Outlying villages | 8 | 0 | 64 |
| Frontier hunts | 24 | 0 | 192 |

The [engraved markers](../../src/client/atlas/ink-marks.js) pair a ward with its tomb at each end of the gold road. Thin branches lead towards amber hunting diamonds. Ships and dashed lines mark water crossings. A bright line traces the selected route. The [details pane](../../src/client/atlas/world-atlas.js) gives the direct gate separation of 1,360 m alongside the walking distance through the three central villages. The outer road extends beyond those gates.

Trees and roads use the surveyed positions. Coastlines, shoals, rivers and mountain ranges are original illustrations. Each ferry joins two surveyed docks, with curved bends drawn for readability. Use the local map for precise navigation. The simulation owns terrain heights, collision and boarding. The illustrated coastline never changes a walkable boundary.

## Behaviour and authority

1. Open a local map with M or the minimap. Choose World atlas. Keep the existing map tab and focus when closing. Mark the current continent even from a crypt.
2. Select a land to inspect its settlements, wards, tombs, villages and hunting levels. Keep all ten labels as keyboard and touch controls over the artwork. The [viewport](../../src/client/atlas/map-window.js) supports 1× to 4× zoom. The wheel anchors the point under the pointer until the edge is reached. Drag or use arrow keys to pan.
3. Each [outlying village](../../src/world/frontier-roads.js) groups its three nearby hunts by their shared outpost index. Select any village or hunting ground by name to zoom to 4×. A ring marks its surveyed position and a caption gives the full name. **Overview** resets zoom, pan and the marker. Choosing a different land clears the marker.
4. Show each road or ship leg with its travel mode and destination. Keep the campaign departures and landings in their own list. A traveller inside a building must first reach the appropriate departure point on the surface.
5. The atlas must never provide movement, submit actions, spend resources, advance a quest or assume that a crossing is currently possible. Combat and travel permission remain the host's responsibility. Close to use normal maps, walking guides and travel controls. Keep the expedition pages for detailed objectives and rehearsals.

## Design and verification

The [route adapter](../../src/client/atlas/world-routes.js) exposes two queries. `marineItinerary` follows the [physical network](../../src/world/marches.js) of nine shared borders and three ferries. The planner assigns a weight of one to a land crossing and twelve to a ferry, so a mainland journey stays on foot. Each passage has the same ID in both directions. Trace the highway and its extension on each side, joining at the common border or following the shipping lane. `itinerary` searches the nine campaign links for the fewest crossings. The [district catalogue](../../src/world/boroughs.js) supplies ward and tomb names.

On the first draw, paint terrain and roads onto a separate canvas. Sample at most 180 entries from each province’s `groves` list. Opening the chart must leave the full forest and collision data lazy. A weak map ties that cached image to the open atlas canvas. Panning and zooming transform the sheet without repainting terrain. At 1.65× zoom the marker layer reveals the central mainland villages and camps. At lower zoom their gates are only 50 chart units apart, so the ward and tomb silhouettes take precedence. Selection and marker state are local to the client and never enter a save.

Check all 100 ordered land pairs, all 386 projected stops, all nine shared edges and the six dock positions. Sample each curved ferry leg for land crossings. Test the real movement protocol separately in both directions. In a browser, compare a selected village and hunt against the projected coordinates, exercise keyboard, portrait touch and landscape touch, then return to the previous map. Compare a character snapshot before and after the tour.

[Campaign routes](../../tests/world-routes.test.js) · [Atlas checks](../../tests/world-atlas.test.js) · [Borders and ships](../../tests/continents.test.js) · [Browser journey](../../tests/world-atlas-browser.mjs)
