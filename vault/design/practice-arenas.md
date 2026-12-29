---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Practice in the open world

[DD-091](../requirements/DD-091-practice.md) extends [formal duels](../requirements/DD-058-duels.md) and [open combat](open-combat.md). The [0.41 baseline](../evidence/arena-coverage.md) explains the old map failure and why pairs used to start on top of each other.

## Find a partner

From Sanctuary open the local map, follow Lantern Ward to Rookhaven and enter. Take the road arch north of Mara. On arrival in The Wold of Lanterns walk **60 m south** to Lantern Court or tap **Practice arena** on the map. In another land, start at its western road gate. The PvP menu also offers a walking guide when outside that land's ring. On the eastern side of a province it is a long walk.

The gold line is the boundary. Meet inside it within 15 m, press F2 or open PvP, choose a partner and wait for acceptance. Solo players can explore but need another online player for a match. Walk out to return to open combat. If a participant crosses during the fight, both return to their starting state. Leave again after the match has ended. The original Cinder Ring still offers menu travel from the Vale and a return to the saved location.

| Land | Practice arena | Centre in world metres (X, Z) |
| --- | --- | --- |
| Vale | Lantern Court | 74320, 60 |
| Eirn | Saltwind Circle | 58070, 60 |
| Orsava | Vermilion Court | 74320, 4620 |
| Norrveil | Rime Court | 74320, −4500 |
| Selka | The Reed Ring | 67820, 4620 |
| Dhoram | Anvil Court | 80820, 4620 |
| Lethra | Quartz Circle | 80820, −4500 |
| Avara | Kitegrass Court | 80820, 60 |
| Mireth | Heron Circle | 87320, 60 |
| Othrys | Chalk Court | 97070, 4620 |

## One shared location

The [catalogue](../../src/world/practice-sites.js) supplies a site at (−680, 60) relative to each [march](../../src/world/marches.js). Its approach starts at (−680, 0). Append to the existing road branches so border and ferry indices stay stable. Grade a 24 m disc and clear natural obstacles after the old survey. This preserves saves, town locations and camp IDs. The [inlay](../../src/render/world/practice-art.js) uses 584 triangles in existing material batches. The local terrain mask holds the paving. Light, mesh and per-frame work do not scale with the number of fights.

The [local map](../../src/client/marches.js) uses the separate named practice destination on both scales. The marker becomes a PvP button on arrival. The [map panel](../../src/client/expansion.js) handles the original Cinder Ring explicitly. Its full room index cannot address the four-entry castle and dungeon table.

## Who can fight

The [location check](../../src/world/arena.js) keeps the Cinder room separate from the outdoor circles. A player exactly 17 m from the centre is inside. An outdoor visitor retains the surrounding road's scene, collisions and visibility. Resolve one nearby circle from the character's current province. The [target filter](../../src/core/open-combat.js) checks both players before a cast and at impact. A shot aimed outside cannot follow its target inside.

The [host](../../src/core/arena.js) validates range, availability, court and invitation serial again on acceptance. Record the site on the match so changing sites cannot transfer an offer. Reserve a free pair of marks per active duel. The first pair takes the painted marks 11 m apart. Further pairs use offsets along 15 columns and seven rows. The farthest start is inside the ring because 14² + 8.5² is less than 17². These positions separate the initial formations. Players can cross paths during combat. Each shot retains its match ID and can hit only that opponent.

The [simulation](../../src/core/sim.js) resolves a step out of practice before processing a cast in the same step. The three-second countdown, 90-second match, restoration of actual stats and expiring projectiles follow the [Cinder guide](../guide/cinder-ring.md). A practice victory awards no spoils, XP or Cinder mark. Keep an existing mark on its original clock. A shared account checkpoint uses the actual roster and never writes a temporary duel resource refill. Only the original ring accepts menu return.

Blink moves a mage during spell resolution. Check the boundary again at landing, before projectile processing, even for the last player to move. A pending invitation ends without reversing the walk or the spell cost. After acceptance, restore both snapshots. [Four tests](../../tests/practice-duels.test.js) exercise both states and player orders.

## Verification

Run the [testing strategy](../guide/world-testing.md). Focused [duel tests](../../tests/practice-duels.test.js) check starts, boundary shots, save restoration and victories across all lands. The [map](../../tests/practice-map.test.js), [art](../../tests/practice-art.test.js) and [browser](../../tests/practice-map-browser.mjs) exercises cover the journey through the UI.
