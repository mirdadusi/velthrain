---
type: note
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Velthrain 0.39.0 · Towns, tombs and open combat

## Scope

This is a local candidate. The [last hosted version](hunting-0380.md#hosted-update) is 0.38.0. All checks use existing tools, local browsers and disposable saves. No public test accounts, production load, remote runners or paid services are required. The server limit remains 200.

## Playable changes

| Player outcome | Evidence |
| --- | --- |
| [DD-088](../requirements/DD-088-marches.md) adds ten continuous roads with three trading villages and eight camps apiece | A [worker and simulation tour](../../tests/march-walk.test.js) crosses both gates and reaches all 130 points. The [game tests](../../tests/march-play.test.js) check purchases, combat, cooldowns and server visibility. |
| [DD-007](../requirements/DD-007-atlas.md) explains how to reach a land from anywhere | [Paths](../../tests/world-routes.test.js) cover all 100 combinations of origin and destination. [Drawing checks](../../tests/world-atlas.test.js) compare all 130 plotted stops with their real positions and verify the walking distances. |
| [DD-086](../requirements/DD-086-districts.md) expands two settlements on each of ten lands | [District tests](../../tests/districts.test.js) cross all 40 doors, buy a potion at each market, check return positions after loading, walk the roads between all destinations and sample seven pedestrian routes per town. The first 44 room indices are unchanged. |
| [Branching tombs](../design/necropolis.md) have two independent routes to the rear | [Map, collision and rendering checks](../../tests/necropolis.test.js) flood the floor, block the central nave, check both flanks, test paths and projectiles against the same walls, and retire scenes. |
| [DD-087](../requirements/DD-087-disposition.md) separates retaliation from hunting credit | [Camp checks](../../tests/districts.test.js) cover all 120 packs and 600 additional slots. The knight ignores a bystander and a former attacker in a later fight. Damage credit remains intact. |
| [DD-085](../requirements/DD-085-raid-parties.md) changes public boss frequency and group size | [Raid checks](../../tests/raid-party.test.js) test loss of an attacker, old deadlines, missed slots and three same-level parties. Three local clients fight through each of the nine expedition journeys. |
| [DD-084](../requirements/DD-084-open-combat.md) enables deliberate PvP | [Spell tests](../../tests/open-combat.test.js) use the Vale and every non-arena entrance. [Two sockets](../../tests/open-combat-network.test.js) check blocking and real damage. [Stream checks](../../tests/region-stream.test.js) cover a protected newcomer returning to compact packets on departure. |

## Issues found in integration

A guide stopped just outside Gullwatch, and a far southern map label could clip against the chart edge. Both [arrival routes](../../tests/districts.test.js) and [all 18 expedition labels](../../tests/streaming.test.js) now have regression checks. World positions on the minimap stay exact. The trade barrier covers entry and exit. On a restart, two [public heroes](../../tests/district-network.test.js) resume on opposite sides of a tomb gate. The fixture skips the long street walk and sends all crossings over real sockets.

The initial geography placed the west boundary of the Vale road inside the last 22 m of the Catacombs of the Axis. The first new region now centres on 23,100. An early guide could turn back to a junction already passed when a player resumed walking. The [regression](../../tests/march-walk.test.js) samples each segment in both highway directions and on all outward trails.

Initial Chromium and WebKit captures showed the entrance stonework between the camera and the traveller. The [render checks](../../tests/march-art.test.js) guard 18 m of camera clearance and compare the terrain mesh with simulation height. The tower now stands 22 m away from the destination. [Chart tests](../../tests/streaming.test.js) reproduce the label overlap and check reuse of the detailed minimap across a full map visit.

## Local verification on 28 December 2026

The earlier district build `xuEpG8ax` passed 1,497 tests including 268 scenarios before the countryside extension. The new local build `zChKvMig` uses Node 26.15.1. The full suite passed 1,526 tests with no skips, including 272 executable Vaultbench scenarios. The independent guide, vault and candidate checks also passed. The source guide accounts for 915 files, including 491 runtime modules. The import audit reported no cycles or unreachable modules.

The [road browser tour](../../tests/march-browser.mjs) starts a temporary solo character at a ward arch. It checks the western passage, a nonblank WebGL frame, all 13 named options and more than 5 m of guided movement. It then places the character at the first village, buys a potion, reloads at the eastern return gate and verifies the purchase after returning to the ward. Chromium uses the Vale and English controls. WebKit uses Othrys and Czech touch input. The long-distance walking test separately steps the whole route with enemy interactions disabled. The [two-socket test](../../tests/district-network.test.js) sends two online travellers through opposite Othrys arches, restarts the server and checks their visibility and return trips.

The [atlas browser tour](../../tests/world-atlas-browser.mjs) opens the world atlas, selects all ten lands and inspects the route from the Vale to Othrys. It checks zoom, reset and closing to the previous local map without any change to the saved mage. Desktop also exercises drag. Touch journeys rotate from portrait to landscape.

The new village approaches were inspected in landscape view in Rowan End, Winterholt and Cinder Shelf. Earlier renders showed blank stone walls. Each village now has four outward-facing walls with paired lancets and a banner bearing one to three gold diamonds. The [art tests](../../tests/march-art.test.js) check all 120 walls and bound the masonry to nine batches and 36,000 triangles per region. These limits apply to the masonry alone. The minimap uses a separate 512 px tile for 128 m, refreshed after movement of more than 31 m on either axis. The wide chart remains 960 × 648 px.

The [district browser tour](../../tests/districts-browser.mjs) completed the Sanctuary walk, market, crypt, map and return in Chromium with English mouse input and WebKit with Czech touch input. A separate [two-player tour](../../tests/open-combat-browser.mjs) exercised keyboard targeting, a Fireball, touch retaliation with Arc Bolt and both releases. The [update test](../../tests/release-browser.mjs) in both engines kept a level 20 solo hero and their equipment through the 0.38.0 `CmOpTZa0` service worker, the 0.39.0 update, a rollback and a second update.

The [previous Vale browser route](../../tests/hunting-browser.mjs) passed with English keyboard and Czech touch input, including a complete Spoil and Sweep. The [hunt journey](../../tests/hunts-browser.mjs) checked all three scheduled hunts, midnight rollover, merchant training, travel, loot expiry and reload. All eight [upgrade drills](../../tests/recovery-drill.test.js) passed, including failure before admission and recovery after a later crash from a 0.38.0 baseline.

### Population and visibility

The [busy-world scenario](../../tests/march-steps.js) keeps the 200-person limit. It first places 20 mages at the old Vale hunting grounds, 120 in wards and crypts and 60 at the first 60 countryside sites. Then the first 20 move to the remaining sites. Each stage activates exactly 1,000 hunting enemies. Across both stages every one of the 1,100 distinct slots appears. Each player receives only the expected local hunting count. Plain and compact clients alternate. Each stage includes a write to JSON followed by a load back into memory. After the mages return to Sanctuary, all hunting slots go idle. This test verifies visibility and checkpoint contents without measuring live throughput or latency.

### Earlier district-only run

In a separate in-memory run, 200 simulated mages occupied 20 Vale lanes and 120 new camp approaches. For the Vale, place one hero seven metres from each waystone in each cardinal direction. For markets, stand 16 m towards the crossroads from the two field centres. For tombs, place a visitor 16 m south of each camp. Repeat the first 60 positions and advance the world half a second.

The simulation produced exactly 700 unique hunting slots, including 280 peaceful creatures. For each of 200 receivers, alternate plain and compact packets, apply the first update with [readState](../../src/net/stream.js) and count hunting enemies. Each saw the 10 or 20 belonging to its area. The [shared checkpoint](../../src/core/sim.js) restored all 700. After everyone returned to Sanctuary for half a second, every client and the host had zero remaining hunting foes. This exercise checks correctness with dispersed players. It does not measure network throughput or sustained frame time.

## Operational limits

Use [the local route](../../mobile/play/closed-test-feedback.md) and [the settlement table](../design/districts.md#follow-a-district). Side buildings are facades. The new wards, roads and crypts extend the existing story locations through gates. The extra hunting camps have no boss. Boss thresholds and the public schedule need feedback from real parties. Physical tablet performance, a new endurance run and live server capacity remain unmeasured.

Before any hosted rollout, retain a verified backup and upgrade client and server together. A 0.38 client lacks district geometry and direct PvP controls. For rollback use the paired prior build and its verified pre-upgrade data before reopening admission. Earlier hosts cannot interpret newly occupied rooms or their slot numbers. Follow the [release checks](../design/release-checks.md).
