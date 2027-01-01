---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Town districts and underground routes

[DD-086](../requirements/DD-086-districts.md) expands two settlements in each land. [DD-087](../requirements/DD-087-disposition.md) makes some creatures peaceful. The 0.39.0 layouts are original. No reference map, geometry, artwork or third-party town register ships with the game.

## Follow a district

Start with the map at Sanctuary. Walk to Lantern Ward and use **T** or tap **Enter** at its glowing sign. Follow the north street from the south gate, turn to the stall at the crossroads for supplies or walk through the east or west gate to hunt. On the north street choose the road arch to reach The Wold of Lanterns, or keep walking another 22 m to the tomb. Underground, follow a guide to any one of four camps. A guide may stop at combat. Return through the southern seal in each area.

The [world atlas](../requirements/DD-007-atlas.md) shows which pair of wards share each [countryside route](../requirements/DD-088-marches.md). In the table below the first ward opens at the western end of its road and the second opens at the eastern end. The [regional survey](marches.md#regional-survey) gives the distance between them along the road.

The same route starts at a local gate in each old town. Use the outer gate entry on the local map. A line links each gate to a side label on the continent chart so that nearby quest markers stay visible. The minimap uses the exact position. If a gate is far away, travel to that settlement first using its original travel system. Each row gives the level bands of the two settlements in order. The current character, gear and party have no effect on a band's levels.

| Land | Settlements | New wards | Underground | Bands |
| --- | --- | --- | --- | --- |
| Ashen Vale | Rookhaven / Alderwick | Lantern Ward / The Star Weald | The Wax Sepulchre / Catacombs of the Lens | 1–5 / 6–10 |
| Eirn | Widow’s Sound / Gullwatch | Tallow Quay / Breakwater | The Sunken Choir / Tombs of the Drift Fleet | 11–15 / 16–20 |
| Orsava | Cinder Steps / Veyra | Kiln Square / Prism Court | The Copper Ossuary / Catacombs of Glass | 21–25 / 26–30 |
| Norrveil | Hushwater / Skallvik | The Blue Hearth / Frostwall | Tombs of the Soundless / The Rime Galleries | 31–35 / 36–40 |
| Selka | Reedcross / Highweir | Rush Market / Lock Ward | The Reed Barrows / The Cistern Graves | 41–45 / 46–50 |
| Dhoram | Karstwatch / Garn Hold | Bellfounders’ Row / The Chain Court | The Last Toll / Catacombs of Basalt | 51–55 / 56–60 |
| Lethra | Stillglass / Halion | The Mirror Walk / Dial Square | Tombs of Noon / The Eclipse Gallery | 61–65 / 66–70 |
| Avara | Kestrel Rise / Tarnholt | Kite Market / The Sail Yard | The Long Cairns / The Hollow Loom | 71–75 / 76–80 |
| Mireth | Iverfen / Yewbridge | The Root Ward / Millers’ Green | The Peat Sepulchre / The Buried Orchard | 81–85 / 86–90 |
| Othrys | Chalkhaven / Redwatch | Ashlar Square / The Ember Ward | The Chalk Ossuary / Catacombs of the Axis | 91–95 / 96–100 |

## Geometry and travel

The original 44 room indices, 21 Vale waystones and story locations stay fixed. [The geographic register](../../src/world/boroughs.js) appends 40 spaces to [ROOMS](../../src/world/places.js). A settlement gets two adjacent bands. Even IDs are outdoor wards. Odd IDs are their [catacombs](necropolis.md). Each band is centred at x = 10,400 + 300 × ID and uses a local x axis measured from that centre. The spacing keeps adjacent doors, spells and player interest queries separate. Never reorder this table. Older builds cannot interpret a new room or slot. Keep a matching pre-upgrade backup before opening a host.

The [simulation](../../src/core/sim.js) accepts only registered cross actions within 3.5 m and southern exits within 4 m. It checks life, combat and duel restrictions on the host. A map preview can prepare the art without moving anyone. The shop uses the existing merchant inventories and price checks within 5 m. No additional item or account storage is required.

The ten [marches](marches.md#coordinates-and-crossings) occupy room indices 84–93, bringing the register to 94 entries. The [road arch](../../src/world/march-gates.js) is at local (0, −42) in every ward. Its two 1 m wide piers at X = ±5 leave a 9 m opening before collision margins. Keep the centreline clear through to the tomb at (0, −64). The arch and tomb have separate actions. The road’s return gate brings the player back to the arch. The southern ward exit still leads to the old town.

The [chart and walking controls](../../src/client/boroughs.js), [rendered masonry](../../src/render/world/boroughs.js) and [collision grid](../../src/world/land.js) share one plan per ward. Gates are 130 m apart. The east and west fields lie outside the wall with sparse trees on their edges. Only an explored room registers solid footprints. The host checks both walking and the entire projectile segment. The [route worker](../../src/world/paths.js) tries straight roads and the crossroads before a local search. Underground routes use the crypt grid. All final movement still obeys server collision checks.

The [architecture manager](../../src/render/world/architecture.js) uses the existing two-hall retention policy and one staged hall. It releases private geometry on retirement. The market keeps the sky of its original settlement. Existing outfits and the resident preparation queue serve stall keepers and street walkers. The seven ambient walks are clock-driven visual paths, with no simulation or network entities. Side buildings are street facades. Original story buildings and quest doors stay where they were.

## Encounters and saves

[Pack management](../../src/core/hordes.js) shares the [Vale timing](hunting-grounds.md#simulation-and-persistence). The server visits up to four camp centres per nearby living player at 4 Hz. Compare the actual pre-step time to the post-step time because subtracting a tick can skip a boundary. In each ward two packs spawn in the fields. Each crypt has four. The 600 slots use 1001 + 20 × room ID + 5 × camp + member, counting camps and members from zero. The initial Vale's slots stay at 1–100. A missing camp or invalid slot cannot load. A save holds only awakened enemies and any 35-second deadlines. Dropping an unoccupied pack does not reset a kill timer.

Ordinary [grouped rewards](grouped-loot.md), Dwarf extraction and public participation apply in every district. [Open combat](open-combat.md) uses the same room and line of sight. [Group bosses](raid-parties.md) retain their original encounter locations. Only the rear crypt camp can awaken a [tomb guardian](necropolis.md#guardian-of-the-rear-tomb). Its five slots pause their refills while an attempt is in progress. The world also saves these attempts and each guardian's recovery deadline.

## Disposition

Before 0.39 all regular fighters could acquire targets by proximity. In every five-member hunting pack the second and third creatures now wait. The first, fourth and fifth still attack. Nonstarter camp wraiths, alternating patrol wraiths, the Keel Wraith and the west member of each expedition pair also wait. Guards on scripted seals and boss reinforcements retain their existing orders.

The amber map dot and health bar flag an idle peaceful creature. Red signals a threat. Aimed labels spell out the stance. A successful direct hit or a damaging area spell sets alert and records a contributor. Walking nearby, another creature fighting or a Spoil mark alone never provokes it. While alert, only contributors can be selected for retaliation or hit by its melee sweep. Return beyond the 22 m home leash to stop pursuit. The creature needs another hit to re-engage. The private [contribution record](../../src/core/grouped-loot.js) separates damage totals from the current provocation. Returning home clears the latter for every attacker. If a different mage then starts a fight, the former attacker is safe and retains their earlier damage credit. Records restored from older saves acquire the new disposition by stable home role. The contributor ledger remains private.

## Checks

[District tests](../../tests/districts.test.js) · [Crossing after restart](../../tests/district-network.test.js) · [Tomb routes](../../tests/necropolis.test.js) · [All twenty road arches](../../tests/march-play.test.js) · [Browser journey](../../tests/districts-browser.mjs)
