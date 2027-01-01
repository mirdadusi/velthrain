---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Hunting grounds in the Ashen Vale

[DD-082](../requirements/DD-082-hunting.md) adds repeatable, outdoor fights for every character level. Players can hunt alone, pull a few enemies at a time or fight a whole pack together. These grounds use the existing wraiths, knights and archers. Each ground is part of the continuous Vale and has one population per world.

The [atlas](../requirements/DD-007-atlas.md) also leads to [districts](districts.md) and [regional roads](../requirements/DD-088-marches.md) in all ten lands. Their camps reuse the same population rules. Use the [village and hunting table](marches.md#villages-and-hunting-bands) to choose a level band along the road. The five Vale waystones remain the direct route to practice at any level.

## Choosing a fight

Use the World Map from a waystone or use a Scroll of Passage outdoors, subject to normal combat restrictions. A player can also follow the roads on foot. Each stone marks four lanes. Negative Z is north. Walk six metres from the stone along a lane to bring its pack into range. The lowest-level wraith stands at the front. Pull it towards the stone to practise a single fight, or approach the rear ranks to take on several enemies.

| Travel ID | Ground | Centre X, Z | North | East | South | West |
| ---: | --- | --- | --- | --- | --- | --- |
| 16 | Cindermead | −182, 384 | 1–5 | 6–10 | 11–15 | 16–20 |
| 17 | Bracken Run | −384, 92 | 21–25 | 26–30 | 31–35 | 36–40 |
| 18 | Redwind Steppe | 384, 135 | 41–45 | 46–50 | 51–55 | 56–60 |
| 19 | Pale Fells | 174, −384 | 61–65 | 66–70 | 71–75 | 76–80 |
| 20 | Crown of Frost | −174, −384 | 81–85 | 86–90 | 91–95 | 96–100 |

The level bands are recommendations. A high-level companion or another solo journey leaves them unchanged. At a stone, ordinary refuge rules apply within four metres. An enemy already chasing a mage may still follow. Entering by road can take a traveller through a pack before reaching the stone.

## How the landscape is built

The square outdoor boundary grows from ±344 to ±432 metres. Its footprint grows from 473,344 to 746,496 square metres, about 58% more. The first existing castle centre stays at X=580. The change needs no shift of saved coordinates or travel IDs. The older map migration still runs only on saves from before the previous expansion.

[The ground catalogue](../../src/world/hunting.js) supplies the waystones, road links, meadow contours and names. [Terrain sampling](../../src/world/terrain.js) eases the ground under each 35 m clearing into the surrounding hills. [Grove generation](../../src/world/grove.js) keeps the old rim and original road distances when sampling previously reachable sectors. The order of random draws matters because each tree can generate several shrubs. Filtering the new trails after sampling only removes blockers. Rendering and collisions use the same tree and rock positions. Sectors entirely inside a clearing skip tree and rock generation while retaining decorative grass.

[Waystone models](../../src/render/world/waystones.js) share the same [beacon positions](../../src/world/ranges.js) as collision tests. The [map](../../src/client/chart.js) retains a 2,244 px square raster. It adjusts the scale and spacing of decorative marks to cover the larger area. [Terrain streaming](terrain-streaming.md) keeps the same tile resolution, quality choices and cache limits. Waystone selection can prepare the target without keeping five extra regions resident.

## Simulation and persistence

In the Vale the centre of a lane is 24 m from the stone. The [candidate lookup](../../src/world/hunting.js) must include the 72 m tangent so the [pack check](../../src/core/hordes.js) gets to decide the true 48 m limit. Narrowing that search by using a strict comparison lost a wounded pack on the outer edge. See [all twenty directions](../../tests/hunting-pursuit.test.js) and the [regional distribution](../evidence/monster-coverage.md).

[The game step](../../src/core/sim.js) runs [pack management](../../src/core/hordes.js) at quarter-second boundaries of simulation time. It runs after defeat handling so a kill has already scheduled the slot's return. The same code runs locally for solo games and on the authoritative host for parties and the public world.

1. For each living visitor near a ground, check four lane centres 24 m from the stone. The nearest visitor determines whether a pack is within 18 m. A visitor can be close enough to obstruct slots in at most one lane.
2. Keep living enemies while someone remains within 48 m of the lane centre. Returning before then preserves their wounds and pursuit. Beyond that distance the simulation releases the abandoned survivors without awarding a kill or rolling loot. The next visit creates fresh survivors. Clearing an unoccupied pack does not reset a defeated slot’s timer.
3. Fill missing slots only when their world-time deadlines have passed and all living players are more than nine metres from that home. For a visitor in a district or march, check only the camps in that room. Each formation has five slots shared across all visitors.
4. A death sets the slot deadline to the current world time plus 35 seconds. The next eligible check can be up to a quarter second later. A new monster receives a fresh combat ID. The Vale waystone slots equal the monster's fixed level from 1 through 100. Other slots use the level band assigned to their camp. Existing [combat](field-combat.md), [experience](level-100.md) and [grouped rewards](../requirements/DD-083-grouped-loot.md) apply. A spawn or release consumes no loot roll.
5. The checkpoint stores live enemies with their slots and an optional map of return deadlines. A slot may be occupied, waiting or unused. Validate unique slots, levels, kinds, homes and deadlines on restore. Reject simultaneous living and pending copies of a slot. An earlier save starts without deadlines. A new journey clears them. The [public projection](../../src/server/region-stream.js) omits this map while invitation parties retain their full-world protocol.

| Population | Areas | Packs per area | Possible slots | Slot assignment |
| --- | ---: | ---: | ---: | --- |
| Vale grounds | 5 | 4 | 100 | 1–100 |
| [Wards](districts.md#encounters-and-saves) | 20 | 2 | 200 | First 10 of each even district's block |
| [Crypts](necropolis.md) | 20 | 4 | 400 | All 20 of each odd district's block |
| [Marches](marches.md) | 10 | 8 | 400 | 2001–2400 |
| [Outer roads](mainland-scale.md) | 8 | 24 | 960 | 3001 + 120 × region index through 3120 + 120 × region index, skipping islands |

These are 412 stationary packs with 2,060 possible homes worldwide. The ranges have gaps. Resolve each stored ID to a real home before accepting it. The [march checks](../../tests/march-play.test.js) exercise all 400 central slots and reject slot 2401. The [outer roads test](../../tests/mainland-scale.test.js) covers the other 960 slots. A 96 m cell lists overlapping 48 m pursuit circles to limit nearby checks. The number of homes gives no estimate of concurrent player capacity.

The twenty [rear crypt packs](necropolis.md#guardian-of-the-rear-tomb) hold defeated slots until the attempt ends. On victory, all five wait 35 seconds from the guardian's defeat. If the last living visitor leaves the 48 m radius first, original deadlines remain in force.

The [moving patrol register](road-patrols.md#population-and-recovery) adds 208 distinct scout slots beginning at 5001. This raises the shared map's maximum from 2,060 fixed-group waits to 2,268 waits across both systems. Patrol pairs wake at 36 m and share the 48 m release radius.

## Local verification and limitations

Run `DD_REQUIREMENT=vault/requirements/DD-082-hunting.md npm run test:bdd`. The two examples first failed on the missing waystones. The public pair and the later solo journey then passed. Run `node --test tests/hunting.test.js tests/highlands.test.js tests/long-roads.test.js tests/monster-coverage.test.js tests/terrain-pressure.test.js tests/realm-stream.test.js` to repeat the checks.

- [Traversal and persistence](../../tests/hunting.test.js) cover the old edge, all lanes, three terrain detail settings, a real spell kill, a checkpoint, travel away, occupied respawns and invalid records. The western sample of 33 sectors had 51 trees and 291 rocks. The same sized sample farther inland had 189 trees and 871 rocks. This is a local comparison. Terrain varies across the Vale.
- A simulated 200-mage world populated all 20 lanes with 100 foes. A crowded receiver saw its own 20 and none after leaving. The five central tiles each retained 3,528 full-detail triangles, 1,126 reduced and 608 light. The [spell audit](../evidence/monster-coverage.md) checks all 100 slots.
- In a local Node 26.15.1 arm64 run, 10,000 repeated calls to the pack scan at a quarter-second boundary after a matching warm-up averaged about 0.6 microseconds with 200 heroes at Sanctuary and 10 microseconds with ten heroes per active lane. This isolates an already populated scan. It excludes creation, combat AI, network, storage and rendering costs. It cannot certify live capacity, device frame rates or an endurance target.

## Find a pack in the game

The [hunt journal](../../src/client/chronicle.js) opens with **H** or the clock. [Route selection](../../src/client/hunting-guide.js) chooses the ground whose inclusive range contains the hero level. Divide the offset within that range by five and round down for the lane. The recommendation opens the map. Players choose and confirm a waystone using the existing travel controls. This preserves the combat lock and cost of a Passage scroll. The game keeps place names unchanged in Czech and translates the range and bearing.

Public pack rewards require a living contributor within 25 m. A successful Spoil mark also qualifies its owner while active. Spectators at the stone and defeated players receive nothing. The [group calculations](grouped-loot.md) run after determining eligibility. Private parties retain shared rewards. [UI tests](../../tests/hunting-ui.test.js) check all 20 recommendations and [browser checks](../../tests/hunting-browser.mjs) cover the actual map and north approach.

The [journal styles](../../src/client/chronicle.css) give boss art a separate container from the small circular mage thumbnails. Each portrait occupies the card width on desktop or the first column on a phone. Keep its time badge away from the title, even when the map recommendation and drop table share the panel. The browser test checks the three time badges after resizing to portrait phone and back to landscape tablet.
