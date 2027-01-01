---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Find the place behind a picture

[Editing matrix](visual-editing.md) · [Generator index](visual-index.md) · [Event and lighting controls](visual-motion.md) · [Atlas design](../design/world-atlas.md)

Use **M** to identify the destination. A name can refer to an outdoor town, its market, its underground chamber or a march on the same continent. Use the room number below to disambiguate. All layout tables here are **source data**. Shape, placement algorithms and moving scenery are **code**. Pictures and map pins are previews of those decisions. The workshop cannot write a world.

[places.js](../../src/world/places.js) has **94 ROOMS records** plus the open Vale (`interiorAt` returns −1 there). This includes outdoor expedition and province entries. The counts below are local 0.43 plan records, before culling and batching. Preserve array order, saved IDs and the distinction between room coordinates and [physical area](../design/living-continents.md).

## Vale and older interiors

| Place and count | Authoritative controls | Visible builders and checks |
| --- | --- | --- |
| Open Vale within ±432 m, 21 WAYPOINTS | [Terrain](../../src/world/terrain.js) `height`, `naturalHeight`, `river`, `trail`, 72 roads, four SITES. [Ranges](../../src/world/ranges.js) 44 tracks, `uplift`, 12 beacons and plinths. [Frontier](../../src/world/frontier.js) four reaches, 18 posts, 19 far roads. Five [hunting grounds](../../src/world/hunting.js) with 15 trails | [Realm](../../src/render/realm.js) `landscape`, `ruins`, [waystones](../../src/render/world/waystones.js), [escarpment](../../src/render/world/escarpment.js) `mountainBelt`, [vista](../../src/render/vista.js) `panorama`. Check skyline against fog and approach markers against the floor |
| Woods, boulders and ground cover | [grove](../../src/world/grove.js) per-sector seed, `trunkRadius` 0.44 × scale and `graniteRadius` 0.79 or 0.76 × width. Calling all 72² central sectors gives 11,130 trees, 105,989 rocks and 121,839 shrubs. Excludes the outer margin, separate march plans and runtime grass | [wilds](../../src/render/world/wilds.js) `surface`, `drawPlants`, `woodTube`, `tree`, `rock`, `clump`, `litter`, `softShade`. Plant atlas, bark and stone are generated. Keep old random sampling order. Check [whole-tree fading](../design/tree-sightlines.md), rocks, trunks and walking separately |
| Water, two falls, banks and cave mouths | [fallbanks](../../src/world/fallbanks.js) `basins`, `riverbed`, `caveTrail`, [caverns](../../src/world/caverns.js) FALLS, `registerCliffs`. Ground depth and flow decide the wet region | [cascade](../../src/render/world/cascade.js) `surfaceCurrent`, `currentStrength`, `disturb`, ribbons, cliffs, spray, ledge cover. [water-sky](../../src/render/world/water-sky.js) reflection. Check [standing water](../design/puddles.md), moving water, walking behind the curtain and cave return |
| Rookhaven and Alderwick | [plan](../../src/world/plan.js) two markets of six houses each, four wards with 24 plots and 17 light entries. Plot X/Z, width, depth, storeys and facing. Combined `houses` lists have 18 and 27 entries. These lists overlap | [village](../../src/render/world/village.js) houses, stalls, barrels and lamps. [city](../../src/render/world/city.js) `frontage`, `tenement`, gates, towers, fountain, lines and observatory. Follow a door to its room before moving it |
| 0–3 Castle Veyr, Sunspire Keep, Ashen Crypt, Embervault | [palace plan](../../src/world/palace-plan.js) 20 palace floor sections, 80 edges and 14 pillars. [plan](../../src/world/plan.js) nine depth floors, 35 edges, six court standards. Two wings per dungeon | [architecture](../../src/render/world/architecture.js) gates, banners, throne, crypt and catacombs. [palace](../../src/render/world/palace.js) vault, gallery and undercroft. [skyline](../../src/render/world/skyline.js) distant silhouettes. Verify throne, bosses, exits and camera cutaways |
| 4–9 Saint Orra’s Cathedral, Meridian Observatory, Lantern Inn, Rookhaven Scriptorium, The Silk House, Brass Workshop | [BUILDINGS](../../src/world/houses.js) `floors`, `rects`, `circles`, `entryZ`, `exitYaw`. Cathedral shares [floor planning](../../src/world/palace-plan.js). Six [stories](../../src/world/stories.js), speakers and prop groups | [interiors](../../src/render/world/interiors.js) `cathedral`, `observatory`, `mechanism`, `shop`, `shelf`, `counter`, `taproom`, `armory`, `visions`. Check door, prop and speaker from both sides |
| 10–11 The Glass Hollow and Cinderdeep | [cave-floor](../../src/world/cave-floor.js) sections, widths, formations and registered rocks. Two elders in caverns | [grotto](../../src/render/world/grotto.js) `chamber`, `waters`, `spores`, `skylights`, `cutaway` and [cavern batches](../../src/render/world/cavern-batch.js). Test ceiling visibility and waterline |
| 12–17 The Pearl Ossuary, The Mirror Reservoir, The Sunken Court, The Chain Foundry, The Blood Furnace, Seat of the Underking | [Abyss plan](../../src/expeditions/abyss/abyss-plan.js) six floors, 120 halls, 252 columns, 536 edges, 30 points. Preserve `i`, `depth`, `fire`, boss, `act` and group | [Abyss art](../../src/expeditions/abyss/abyss-art.js) paving, underflow, props. [Film](../../src/expeditions/abyss/abyss-film.js) `directBoss` and `titleCard`. [Fight](../../src/expeditions/abyss/abyss.js) 4 s intro, acts at 68% and 34% health, 1.2 s transitions |
| Overlays without another room | [Vaults](../../src/expeditions/vaults/vaults.js) in rooms 0, 1, 4 with eight places each. [Three rift sites](../../src/expeditions/rifts/rift-sites.js), two hidden doors, three troves and two roadsides in [vigil](../../src/world/vigil.js) | [Vault signs](../../src/expeditions/vaults/vault-signs.js), [rift gate, vortex, tether and spikes](../../src/expeditions/rifts/rift-art.js). Compare the mark to the prompt, warning and quest state |
| 43 The Cinder Ring and ten outdoor courts | [arena](../../src/world/arena.js) ring radius 17 m and one [practice site](../../src/world/practice-sites.js) per march | [Cinder Ring](../../src/render/cinder-ring.js) bays and arches, [practice inlay](../../src/render/world/practice-art.js). Outdoor circles share the ground. Check [practice bounds](../design/practice-arenas.md) |

## The nine expeditions

[regions](../../src/expeditions/regions.js) assigns 25 room records. Each location links its plan. Open the corresponding [expedition folder in the index](visual-index.md#expeditions). For a name such as **Selka**, read `selka-art.js` for assembly, `selka-water.js` for water, `selka-obstacles.js` for solids, `selka-map.js` for the chart, `selka-ui.js` and CSS for panels, and `selka.js` for actions. Six later expeditions have dedicated terrain and hall files. All periods are world seconds.

| Rooms in order | Plan entries / exterior resident rows | Specific generators and clocks |
| --- | --- | --- |
| 18 [Eirn](../../src/expeditions/eirn/eirn-plan.js) | 12 ports / 5 | `shoreWidth`, `shoreHeight`, `tideLevel`, 144 s. Sea, vessels, villages, outcrops, cathedral, capstan, logbook and rope. Custom `townFolk`. The nave is in the coastal area |
| 19–21 [Orsava](../../src/expeditions/orsava/orsava-plan.js), Kiln of Mirrors, The Inverted Court | 14 stops / 14 | Glass, cities, masonry, temples. [Obstacles](../../src/expeditions/orsava/orsava-obstacles.js) `desertHeight`, `hallWidth`, `shadowRoute` with 3.4 amplitude and 0.18 time factor. [sunSpeed](../../src/expeditions/orsava/orsava.js) reads a 4 m half-band. Keep canopy, shade and chart aligned |
| 22–24 [Norrveil](../../src/expeditions/norrveil/norrveil-plan.js), The Tilted Abbey, The Black Meridian | 16 beacons / 15 | Fjord height and width in obstacles. Firs, ice, sky, cities, masonry, abbey and meridian. [NORTH_DURATIONS](../../src/expeditions/norrveil/norrveil-encounters.js) sing/chord 5/2.5 s, surface/wake/dive 4/3/10 s |
| 25–27 [Selka](../../src/expeditions/selka/selka-plan.js), The Drowned Mill, Root Vault | 17 reeds / 12 | Valley, gears, roots, water, cities and halls. Low until 75, rising to 90, flood until 120. `waterLevel` falls over final 5 s. `flooded` compares height + 0.12 |
| 28–30 [Dhoram](../../src/expeditions/dhoram/dhoram-plan.js), The Hanging Choir, Black Crucible | 17 bells / 12 | Gorge, bridges, slag, works, cities, halls and [collar](visual-editing.md#compare-two-different-collars). `stormSpans` Z 170/0/−240. Three strikes per 96 s |
| 31–33 [Lethra](../../src/expeditions/lethra/lethra-plan.js), Vault of Parallax, Crown of Night | 18 dials / 14 | Lake, instruments, cities, kite wharf and halls. `eclipseAt` reaches totality from 140 to 180 |
| 34–36 [Avara](../../src/expeditions/avara/avara-plan.js), The Sky Gaol, Basilica of Sails | 24 lines / 13 | Steppe, cities, road, guilds, rigging, sails, reed pier, halls and flight. `windAt` warns at 80, gust 90–120. Ride 6 s. Keep `airLift` and landing paired |
| 37–39 [Mireth](../../src/expeditions/mireth/mireth-plan.js), The Inverted Grove, The Royal Nursery | 26 roots / 14 | Air, canals, cities, cypress, graft, lanterns and halls. `fogAt` warns at 95, fog 105–150. Inspect `falsePool`, beds and `sheltered` |
| 40–42 [Othrys](../../src/expeditions/othrys/othrys-plan.js), The Falling Forge, The Broken Axis | 24 stations / 14 | Connecting ports, highlands, cities, instruments, ironwork, halls and starfall. Warning 132, fall 144–180. `impactsAt` and `landingsAt` share 4.5 m radius and 0.25 s stagger |

[Expedition art](../../src/expeditions/expedition-art.js) places roots at `centers[zone]`. Subtract that X once. Its resident rows select rig, stop or local X/Z, and two orbit radii. Indexed stops supply positions. Waymark rings, gem and halo depend on action, distance and sometimes water level. Orsava and Norrveil supply custom waymarks. Eirn has its own assembly.

### Read a warning on the clock

For the twelve rooms below, find `rooms[].steps` in the linked encounter file. `phase` and `at` select the action and station. Numbers give the ordered `seconds` limits, followed by the `strike` window. [timedWard](../../src/expeditions/timed-ward.js) supplies a two-second warning and three-second rest. [Warning strips](../../src/expeditions/expedition-warning.js) take centre/width pairs and Y, Z and length. Keep these aligned with the hazard test.

| Encounter file | First room | Second room |
| --- | --- | --- |
| [Selka](../../src/expeditions/selka/selka-encounters.js) | 6, 4 → 5 | 5, 4, 4 → 6 |
| [Dhoram](../../src/expeditions/dhoram/dhoram-encounters.js) | 5, 3, 3 → 4 | 5, 4, 3 → 5 |
| [Lethra](../../src/expeditions/lethra/lethra-encounters.js) | 6, 4 → 4 | 5, 4, 3, 3 → 5 |
| [Avara](../../src/expeditions/avara/avara-encounters.js) | 6, 4 → 5 | 5, 4, 4, 3 → 5 |
| [Mireth](../../src/expeditions/mireth/mireth-encounters.js) | 5, 4, 3 → 4 | 6, 4, 3, 3 → 6 |
| [Othrys](../../src/expeditions/othrys/othrys-encounters.js) | 5, 3, 3 → 5 | 6, 5, 4, 4, 3, 3 → 6 |

**Preview exercise.** Open the local [bridge lab](http://127.0.0.1:4177/tools/learning-lab.html). Reset, adjust Orbit and Elevation, then use **Step 50 ms** to follow a warning through impact. Compare **Find shelter** and **Run clock**. Reset to undo. Dhoram strikes at 72, 80 and 88 s. The exposed strip is less than 5 m either side and within 15 m along the span. This simplified exercise tests timing and position. Review actual [bridge art](../../src/expeditions/dhoram/dhoram-bridges.js) separately. Atlas rehearsal has a [private clock](../../src/client/atlas/rehearsal.js) and simulated partner. A successful rehearsal cannot establish live multiplayer timing.

## Districts and marches

The number preceding each settlement is the market room. The crypt to its right has the next ID. The last column counts **march plans only**, independent of town rooms. [District data](../../src/world/boroughs.js) owns tint, settlement, entrances, market stock and ID. [March data](../../src/world/marches.js) owns `provinces`, `cells`, elevations, grove inputs, bends, names, `survey` and `marchHeight`.

| Land and march ID | Ward → crypt | Roads / buildings / trees / rocks |
| --- | --- | --- |
| Vale · 84 The Wold of Lanterns | 44 Rookhaven · Lantern Ward → The Wax Sepulchre<br>46 Alderwick · The Star Weald → Catacombs of the Lens | 46 / 58 / 2647 / 735 |
| Eirn (island) · 85 Saltwind Strand | 48 Widow’s Sound · Tallow Quay → The Sunken Choir<br>50 Gullwatch · Breakwater → Tombs of the Drift Fleet | 12 / 26 / 106 / 52 |
| Orsava · 86 The Copper Waste | 52 Cinder Steps · Kiln Square → The Copper Ossuary<br>54 Veyra · Prism Court → Catacombs of Glass | 46 / 58 / 1206 / 758 |
| Norrveil · 87 Boreal Reach | 56 Hushwater · The Blue Hearth → Tombs of the Soundless<br>58 Skallvik · Frostwall → The Rime Galleries | 46 / 58 / 2077 / 926 |
| Selka · 88 The Alder Delta | 60 Reedcross · Rush Market → The Reed Barrows<br>62 Highweir · Lock Ward → The Cistern Graves | 46 / 58 / 3131 / 660 |
| Dhoram · 89 Riven Crags | 64 Karstwatch · Bellfounders’ Row → The Last Toll<br>66 Garn Hold · The Chain Court → Catacombs of Basalt | 46 / 58 / 1320 / 971 |
| Lethra · 90 The Silver Divide | 68 Stillglass · The Mirror Walk → Tombs of Noon<br>70 Halion · Dial Square → The Eclipse Gallery | 46 / 58 / 1550 / 730 |
| Avara · 91 Kitegrass Downs | 72 Kestrel Rise · Kite Market → The Long Cairns<br>74 Tarnholt · The Sail Yard → The Hollow Loom | 46 / 58 / 1421 / 727 |
| Mireth · 92 The Mosswater Basin | 76 Iverfen · The Root Ward → The Peat Sepulchre<br>78 Yewbridge · Millers’ Green → The Buried Orchard | 46 / 58 / 3145 / 607 |
| Othrys (island) · 93 The Scarp of Crowns | 80 Chalkhaven · Ashlar Square → The Chalk Ossuary<br>82 Redwatch · The Ember Ward → Catacombs of the Axis | 11 / 26 / 98 / 76 |

* **20 wards** yield 660 buildings, 180 roads, 480 trees, 1,460 wall entries and 40 camps in `wardPlan`. [Ward art](../../src/render/world/boroughs.js) uses `palettes`, `roofline`, `market` and `roadArch`. Change the plan for a footprint, the builder for an awning.
* **20 crypts** yield 1,060 rectangles, 2,060 walls, 1,600 edges, 460 fixtures and 80 camps in [necropolis](../../src/world/necropolis.js). [Crypt art](../../src/render/world/necropolis.js) builds galleries, coffins, arches, medallions and a royal tomb. Keep the route from the door to the rear clear.
* **Ten marches** yield 20 gates, 30 villages, 80 camps, 391 roads, 80 trails, 34 extensions, 64 outposts, 192 hunt entries, 267 circuit entries, 516 buildings, 3,569 grove records, 16,701 trees, 6,242 rocks and 23,593 wall entries. Wall records can represent other listed objects. The eight mainland plans share an area. Eirn and Othrys have no outer circuit, outposts or outer hunts. Check [gates](../../src/world/march-gates.js), [outer roads](../../src/world/frontier-roads.js) and [migration](../../src/world/geography.js).
* [March art](../../src/render/world/marches.js) uses a 6×6 pool of 150 m ground cells with 5 m sampling, `roadBed`, `fieldMaterial`, `neighbourhood`, `escarpment`, `sound`, `quay`, `gateMonument`, `pineCrown`, `verge`, `scatter` and `approachWall`. Compare a border, island shore and approach to town. For 0.43 patrols, regional hunts and rear tombs see [live events](visual-motion.md#world-time).

## Local 0.44 additions

The package changed during the survey. These additions share existing province rooms. Read them separately from the 0.43 counts and the [0.42 hosted record](../evidence/world-0420.md#hosted-update).

| Family | Layout and authoring controls | Visible result and exception |
| --- | --- | --- |
| 32 discovery sites · [DD-096](../requirements/DD-096-discoveries.md) | [Local coordinates and shape order](../../src/world/discoveries.js) for tower, arch, well and beacon in eight mainland provinces. [Builder](../../src/render/world/discoveries.js) `landmark`, `waymarks`, `gilt`, `oak`, `lamp`, `room.tint`. The silhouette sits at X −6, Z +1 relative to the journal point, Y scale 0.65. The eight-segment star follows terrain at the true destination. Visibility uses a 20 m cell centre within 240 m | [Journal and routes](../../src/client/discoveries.js), [styles](../../src/client/discoveries.css), [chart](../../src/client/chart.js) and bilingual world strings. Living visitor within 8 m, local storage or session fallback. Keep IDs stable. No island marks, solid wall or stat reward |
| 232 signed turns · [DD-094](../requirements/DD-094-road-patrols.md) | [Survey](../../src/world/road-forks.js) uses fork and first bend for yaw. 104 patrol turns, 64 cart and 64 cairn turns. [Pointer and footprints](../../src/render/world/fork-art.js) use local +Z, rose for patrol. Three reused designs per mainland, patrol only on islands | One sign within 64 m, no cast shadow. [Guide](../../src/client/fork-guide.js) uses 12 m for the place label and remaining path distance for the upcoming turn. Check both directions, rerouting and combat suppression |
| Nine regional clearings and return times · [DD-092](../requirements/DD-092-regional-hunts.md) | [regionalSite](../../src/core/regional-hunts.js) now chooses `sites` near the middle villages or legacy `forks` for restored active encounters. Preserve `regionalFork` while that hunt lasts | Compare [calendar](../../src/client/regional-guide.js), local map, walking destination and actual boss. Use `regionalLocal` and `regionalReturn` for future windows |

For a live comparison follow the [tester route](../evidence/world-0440.md#tester-route). On arrival, `regionalArrival` formats the remaining time. If a restored hunt moves, `retireForkWalk` clears the obsolete guide. Verify the prompt and map together. For crowded encounters trace [public projection](../../src/server/region-stream.js), [delta selection](../../src/net/scene-delta.js) and [packed hit and cast fields](../../src/net/packed.js) before attributing a missing visual to the shader. Compare the same sequence on two clients and after reconnect.

## Mark up a building without changing a save

Use [the Blender panel](blender-sync.md) for all twelve widths together, instrument motion and shared finishes. The study selector includes the six building interiors and forty districts. Individual placement, obstacle edits and separate inlay sizes stay in code.

Stand at Meridian Observatory and take a top and side view. Mark four larger compass diamonds on a copy. [The inlay exercise](handcraft.md#3-give-meridian-observatory-four-compass-marks) identifies the 96 divisions and 12 diamonds. Ask for four larger and eight smaller marks, leaving all centres and heights fixed. Only the decorative box widths and depths change. Re-enter and walk to each instrument. Undo by discarding the trial or restoring those two dimensions.

For anything solid, also mark the desired collision edge and approach path. The [land grid](../../src/world/land.js) uses a 0.3 m actor radius, `walkable`, `hitsWall` and `clearShot`. A GLB in a viewer cannot test those. Require contact from both sides, a clear shot through the doorway, valid exit and return, labels in both camera modes and the same result for a second player. Check the [source-specific tests](../guide/world-testing.md) before accepting a move.
