---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Moving encounters beside the trade routes

[DD-094](../requirements/DD-094-road-patrols.md) preserves the [quiet trade route](../evidence/monster-coverage.md#what-the-player-can-encounter) while giving travellers a way to see a fight before committing. Look up a patrol on the local map. For example, on the western approach to Rowan End, stop at the fork to Harrow Dell. Two figures walk towards the junction and back. Follow them up the branch to fight, or carry on to the village.

## Distribution and safety

The [register](../../src/world/road-patrols.js) adds a pair between each neighbouring gate or village on the [central roads](marches.md#villages-and-hunting-bands) and beside the middle hunting fork of each [mainland leg](mainland-scale.md#walk-the-new-roads). This gives 40 central and 64 outer patrols, or 208 possible enemies. Eirn and Othrys have no circuit. Leave the final southern branches unpatrolled. A saved [regional hunt](regional-hunts.md) from 0.43 can stay there until that fight ends. New fights use the clearings by the middle villages. Keep the existing 412 five-member packs and their locations. The camp name identifies the trail. The patrol walks only the short approach.

A wraith and knight walk side by side, a metre either side of the trail. They follow the [existing patrol clock](../../src/core/sim.js), heading 14 m towards the junction in the first ten seconds of each 20-second cycle and returning in the next ten at 1.65 m/s. A nearby mage can attract either within 8.5 m. Both are hostile melee opponents. They use their branch's fixed level band, ordinary field health and attacks. Their melee attacks produce no projectiles. Existing kind-based quest credit still applies. These patrols have no campaign post, seal or hunt credit.

Counting from the western gate, the wraith's level is the minimum for that branch plus 0, 2, 1 or 3. On the outer circuit, add 0, 1, 2 or 3 clockwise from the north, then repeat from the south. The knight is one level higher. For example, the last northern trail in Othrys has a level 99 wraith and level 100 knight. Only the home can spawn a foe. A traveller waiting at the turnaround sees both arrive from 14 m away. A visitor already standing on the home must step clear for that slot to refill.

Home positions are at least 30 m from the nearest trade segment, including the central highway, village circuits, spokes and gate approaches. AI cannot target beyond 22 m from home. Even a 3.2 m knight sweep aimed at the limit cannot hit the middle 7 m of the road. Staying on the road protects against these patrols even if a companion attacks. This leaves other game rules, including open PvP, unchanged. [Court and gate checks](../../tests/road-patrols.test.js) measure the exclusion distances independently.

The [public sender](ADR-003-delivery.md#position-updates-on-the-marches) can share smaller movement messages. It still sends each changed position to everyone in range. A client sees the pair approach, turn and fight at the original rate. Verify both stream formats using the [same observers](../../tests/patrol-profile.mjs).

## Reading the next turn

The [mainland circuit](mainland-scale.md) has three branches per village leg. Leave a damaged cart at the first, crossed blades with rose cloth at the middle patrol trail and a cairn at the third, in clockwise order. Give all three a trail pointer. Going counterclockwise reverses the order. The four central forks in every land each serve two trails. Point to the branch in the [patrol register](../../src/world/road-patrols.js). The islands have only these four. Do not scatter additional encounters or obstacles along the safe route. These visual warnings persist through a patrol's cooldown and never affect line of sight.

Derive [turn locations](../../src/world/road-forks.js) from the surveyed road vertices. On layouts with an area title, display the trail name within 12 m of the junction. Boss names take priority. The [walking cue](../../src/client/fork-guide.js) looks ahead on the current guide in the current land. Measure the distance from the mage to the next waypoint plus the remaining segments to the marked junction. Show a rounded metre count, the trail name and its type under the existing stop action. The pointer describes an optional detour. The player still chooses whether to stop. A fresh route or land recalculates the remaining segments once. Consuming a waypoint just selects the next distance. Clear the cue when the route ends or becomes invalid. No path search belongs in a frame update.

Build [three reusable signs](../../src/render/world/fork-art.js) at most per loaded landscape with the local masonry kit. Keep shadows, lighting, textures and collision unchanged. Choose the wider verge at oblique junctions by projecting each placement onto the adjacent road segments. The closest two junctions are over 302 m apart. Index each in its own 64 m cell and eight neighbours. A single lookup gives at most one candidate. Display it within 64 m of the junction. Release its geometry with the landscape. Use [the road checks](../../tests/road-forks.test.js) for route, geometry and disposal costs. [Road evidence](../evidence/forks-0440.md) separates simulated detours from pending player observations.

## Population and recovery

[Pack management](../../src/core/hordes.js) uses the same quarter-second check, local 96 m cell and per-world map of return deadlines as [fixed groups](hunting-grounds.md#simulation-and-persistence). Only visiting a march or checking one of its saved slots needs its register. A living visitor within 36 m of the midpoint between the two homes can wake an absent pair. A player within 9 m of a home blocks that slot. Keep an existing pair through 48 m inclusive. When the last living visitor leaves, remove survivors with no kill, XP or loot. A death starts a 35-second wait. Public rewards require the same living participation within 25 m as a hunting pack. Invitation parties retain ordinary sharing.

Each road enemy stores a scout slot and an ordinary patrol endpoint. Starting at zero, use 5001 + 24 × region + 2 × route + member. Reserve routes 0–3 for central approaches and 4–11 for mainland legs clockwise from north. Reject unused island slots, duplicates, wrong homes, levels, kinds or endpoints, and simultaneous living and pending records. The 112 earlier Vale patrol members retain their own post IDs and day-change replacement. No new required save field is added. A new journey clears the usual return map. Use the paired previous save when rolling back.

Run `node --test tests/road-patrols.test.js tests/monster-coverage.test.js tests/march-play.test.js` and the [executable examples](../../tests/road-patrol-steps.js). The [milestone evidence](../evidence/world-0430.md) distinguishes staged positions in isolated worlds from device testing. These checks cannot establish tablet draw distances or human encounter difficulty.
