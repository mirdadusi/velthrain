---
type: note
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# PvP arenas · original 0.41.0 baseline

29 December 2026 · Local source revision `65c9af1` · Node 26.15.1. The [duel contract](../requirements/DD-058-duels.md), [counterplay](../requirements/DD-063-counterplay.md), [room visibility](../requirements/DD-077-zones.md) and [open combat](../requirements/DD-084-open-combat.md) define the baseline. The [outdoor proposal](../requirements/DD-091-practice.md) is a separate change.

**0.41.0 findings.** The full map reached a broken route panel inside the Cinder Ring. Two pairs accepting at once shared the same two starting marks. Damage stayed with the accepted opponents in the overlap test.

**0.42.0 result.** The [duel tests](../../tests/practice-duels.test.js) verify the original map and separate positions. The [practice catalogue](../design/practice-arenas.md) and [combined results](world-0420.md) cover the ten additional outdoor courts, including paths and boundary behavior.

## Reproduce the baseline

- **Full map.** In a fresh world, enter from the open Vale via F2 or Menu → PvP. Try M or tap the round map. The equivalent [panel call](../../src/client/expansion.js) below throws while reading `INTERIORS[i].name` at line 336. The ring occupies index 43 of `ROOMS` in this revision. `INTERIORS` only holds the two castles and two dungeons. The [canvas test](../../tests/streaming.test.js) passes because it calls `drawMap` directly. The generic `objective(w, p)` also throws reading `.boss` at line 184 if called directly. The [HUD](../../src/main.js) normally uses `duelObjective` first. Only the module calls were exercised here.
- **Shared start.** Enter with four mages, have A challenge B and C challenge D, then accept both before either countdown ends. In [begin](../../src/core/arena.js), both challengers landed at (10000, −5.5) and both recipients at (10000, 5.5). A probe expecting four distinct coordinates found two. Keep overlap in the damage regression even if the starting layout changes.
- **Access.** The [ring](../../src/world/arena.js) sits outside the ±432 m Vale. At Sanctuary the atlas had no ring route, `pathTo` returned null for the room entrance, and the normal door action was invalid. Menu entry landed at (10000, 10). Five seconds of southward movement stopped at z ≈ 16.96. The 17 m edge was walkable and the point 1 cm beyond it was blocked. Ordinary exit and scroll travel did not leave the ring. Use Duels & return.
- **Outdoor comparison.** Start at `marchPoints(room)[0]` for each of the ten marches. Step south with `{ z: 1 }` for 104 × 0.1 s in an enemy-free world. All ten ended 0.32 m from the proposed centre 60 m south, without travel. At each location a second mage 1 m away appeared as an open-combat target. No practice challenge started. None of the ten west gates offered a practice route or allowed menu travel to Cinder. This establishes that the ground was reachable before the outdoor work.

Run the failing map example from the game root against 0.41.0. A repaired panel should return a chart and usable practice controls.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createWorld, join, step } from './src/core/sim.js'
import { atlas } from './src/client/expansion.js'
const w = createWorld()
const p = join(w, 'me', 'Moss')
step(w, { me: { action: 'duel:enter' } }, 0.02)
assert.match(atlas(p, w), /id="chart"/)
JS
```

## Passing checks

**38 passed** across the three selections below. During concurrent development, changed runtime modules were read from local Git revision `65c9af1` in memory for the baseline replay. The two exploratory failures above are separate from this count.

```sh
node --test --test-name-pattern='DD-(058|063|077|084) ' tests/behaviour.test.js
node --test --test-skip-pattern='Private party checkpoints' tests/arena.test.js tests/arena-coverage.test.js tests/frost-ward.test.js tests/open-combat.test.js
node --test --test-name-pattern='The arena minimap' tests/streaming.test.js
```

The 10 Vaultbench examples and 27 simulation and projection tests cover consent, a 15 m challenge range, a 30 s offer, a 3 s countdown, a 90 s match, parries, defeat, yield, disconnect, timing, marks and bystanders. One canvas test covers minimap tracking and large chart centring. The four [new regressions](../../tests/arena-coverage.test.js) exercise these cases.

| Setup | Observed outcome |
| --- | --- |
| Two overlapping pairs and a spectator on the defenders | Arc Bolt hit B and Fireball hit D. Yield removed only the first pair’s returning shot. The second shot landed and the spectator kept full HP. |
| Injured recipient, two shots in flight, live yield and an independent JSON checkpoint | Both paths restored 34 HP, 19 MP, five spell cooldowns, potion cooldown, protection, hurt timer, facing, position, previous mark deadline and return point. No duel or shots survived the reload. Gold, XP, kills and potions matched. Leaving returned the mage to the Vale. |
| Leave during an offer, challenge across the room boundary, return and replay the old acceptance | The offer cleared, cross-room targeting and invitation failed, and the replacement offer stayed pending. |
| Field and ring matches running together | Packed and plain public views each showed only their own pair and shot, with the other mage’s duel record and bolt serial hidden. Yield in the ring left the field hit and match intact. |

All saves stayed in memory. The disk-backed party test, sockets, browser, physical devices, hosted realm and release bundle were outside this run. In 0.41.0 the field and Cinder are different modes. Their separation does not prove isolation between two outdoor practice sites.

## Proposed regression and manual matrix

| Case | Automated check | Manual pass |
| --- | --- | --- |
| Cinder map | Build the panel before drawing both chart sizes. Exercise idle, pending and accepted states. | Open and close M and the touch map in each state. Check the ring label, return controls, camera and absence of dungeon directions. |
| Walk in and out | For every western gate check the map goal, ordinary movement, no travel event, boundary at radius ±1 cm and no outdoor menu return. | Follow the local and province maps on desktop and touch. Check visible edge, clear path, exit on foot and re-entry. |
| Same arena | Place two pairs on one floor with a bystander. Test direct shots, splash, parry, yield, disconnect and stale acceptance. | Check opponent name, countdown and camera for each player, including when a second pair starts. |
| Different arenas | Run two outdoor matches, then Cinder and one outdoor match. Reject cross-site asks and stale accepts. Recheck site identity on movement and impact. End one pair with shots in flight. | Verify each pair stays local and the other continues. Check a player just outside cannot target inside, and a pending offer cannot follow a player across the edge. |
| Restoration and risk | Compare victory, yield, timeout and reconnect against pre-match state. Test an incoming targeted shot at the boundary, an active mark and outside open combat. | Start injured with cooldowns. Check no new mark, loot or XP after practice, original position after each end, and normal targeting once both players walk outside. |
