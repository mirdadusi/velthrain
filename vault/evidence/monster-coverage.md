---
type: note
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Monster health from level 1 through 100

[DD-073](../requirements/DD-073-field-combat.md) asks whether a mage can erase a same-level opponent with a single opening spell. Among 9,086 sampled spawns, the geared opening could remove 5,075 full health bars on revision `b0ecf32`. With the [new encounter budgets](../design/field-combat.md) that count falls to 18. All 18 belong to entry encounters at levels 1 and 2. All 915 boss samples survive. A separate [rendering check](monster-render.md) covers appearance.

## Reproduce the measurement

Run `node --test tests/monster-coverage.test.js tests/elite-combat.test.js tests/rifts.test.js tests/ascent.test.js tests/age.test.js tests/abyss.test.js`. For the earlier comparison run the same [level sweep](../../tests/monster-coverage.test.js) against the earlier source tree. Its non-starter assertion fails there on 5,057 samples.

- The sweep opens real encounters and advances the world clock through the three hunts, a road ambush and both town raids. It stages positions, quest flags and previous victories to reach each spawn. Solo journeys 1–25 increase enemy levels by four each time. It stops counting an enemy once its level exceeds 100.
- The opening roster, including regular rifts, is compared between solo and public simulation. It counts once in the table. The public Ascended Crown then runs at every opener level from 25 through 100. Its two regular waves contribute eight targets per level. Each boss goes in the boss row, including those from Ascended attempts.
- The test measures actual spell damage on an isolated target at six metres at each mage level. Level 1 uses Fireball. Levels 2–100 use Tempest. The basic profile has the original staff and no upgrades. The geared profile uses Potency, Arcana, power masteries and the fire school where unlocked. It carries the starting staff at level 1, Emberwood at 2–3, Spire of Rime at 4–6 and fully honed Dawnspike with training from 7. A direct shard is included. This deliberately gives low-level mages early access to strong equipment.
- A risk means that the measured damage reaches the sampled enemy's full HP. This isolates opening damage from movement, misses and group scaling. Counts include repeated encounters across journeys, with 41 boss encounters on the first journey and 29 distinct boss names. Some regions reuse bosses.

## Results

The two right columns count full health bars within reach of the geared opening. The level range gives the lowest and highest spawns sampled per row. Individual locations can skip levels.

| Group | Levels | Samples | Earlier | Revised |
| --- | ---: | ---: | ---: | ---: |
| Camps and patrols | 1–100 | 3,075 | 9 | 9 |
| Seals | 2–100 | 375 | 370 | 4 |
| Castle guards and captains | 4–100 | 146 | 98 | 0 |
| Dungeons and wings | 4–100 | 538 | 538 | 0 |
| Caves | 5–99 | 184 | 184 | 0 |
| Vaults | 3–99 | 144 | 144 | 0 |
| Abyss floors | 4–100 | 1,031 | 1,031 | 0 |
| Eirn | 16–100 | 65 | 65 | 0 |
| Orsava | 19–100 | 124 | 124 | 0 |
| Norrveil | 21–99 | 120 | 120 | 0 |
| Selka | 26–100 | 150 | 150 | 0 |
| Dhoram | 32–100 | 170 | 170 | 0 |
| Lethra | 38–100 | 186 | 186 | 0 |
| Avara | 44–100 | 168 | 168 | 0 |
| Mireth | 50–100 | 126 | 126 | 0 |
| Othrys | 56–100 | 110 | 110 | 0 |
| Road and town raids | 4–100 | 382 | 382 | 0 |
| Regular rift waves | 1–99 | 469 | 469 | 5 |
| Ascended Crown waves | 25–100 | 608 | 608 | 0 |
| Bosses across all locations | 1–100 | 915 | 23 | 0 |
| **Total** | **1–100** | **9,086** | **5,075** | **18** |

Even the basic staff could remove 766 health bars before the change, including 304 Ascended enemies. It can remove 17 now, all in the opening encounters. A real level 100 Tempest and a direct Dawnspike shard take 4,957 HP from a wave archer's 6,240 HP. Saving and loading preserves its remaining 1,283 HP.

## Hunting grounds in 0.38

The [additional sweep](../../tests/monster-coverage.test.js) activates all 20 lanes in one public simulation. The [100 fixed slots](../design/hunting-grounds.md) add one enemy at every level to the earlier 9,086 samples. One basic opening and two geared openings could remove a full health bar. All 98 opponents above level 2 survived both profiles. The earlier comparison table excludes these new encounters.

## Boss reinforcements

The [summon check](../../tests/monster-coverage.test.js) covers another 520 enemies separately from the 9,086 above. It isolates each eligible boss just above 55% health and lands a real Arc Bolt to trigger the pair of reinforcements. The Spire Warden, two dungeon lords, two cave bosses, three vault bosses and three world hunts all summon. The count follows each reinforcement's level through 100, even when its boss has already passed 100.

| Source | Levels | Reinforcements | Basic one-cast risks | Geared one-cast risks |
| --- | ---: | ---: | ---: | ---: |
| Spire | 5–97 | 48 | 2 | 48 |
| Dungeons | 5–97 | 96 | 2 | 96 |
| Caves | 5–98 | 92 | 2 | 92 |
| Vaults | 5–100 | 140 | 2 | 140 |
| World hunts | 5–97 | 144 | 4 | 144 |
| **Total** | **5–100** | **520** | **12** | **520** |

Every reinforcement has less HP than the regular pack minimum for its kind and level. The basic opener can defeat only the level 5 wraiths and archers. The geared opener can defeat every reinforcement individually. For example, a level 100 summoned wraith has 2,338 HP, compared with 6,080 for a regular wraith. The design allows a mage to clear reinforcements quickly and turn back to the boss. The measurement assumes a direct hit on each target in isolation. One cast may miss a flank or deliver its direct shard to a different target.

The test compares first-journey public and solo summons. It then leaves one of each pair untouched and wounds the other to half health. Two consecutive reloads preserve both enemies' IDs, kinds, levels and current and maximum HP in current saves and simulated older saves with the reinforcement marker removed. Public checkpoints exclude active heroes.

## Playability and limits

The [rift tests](../../tests/rifts.test.js) still complete all three regular rifts with original equipment at the entry level within the existing 45-second test window. The [Ascended tests](../../tests/ascent.test.js) finish at levels 25, 55 and 99 within 60 seconds after a checkpoint. Those windows are test limits. The game retains its normal warnings and cooldowns. [Town defense](../../tests/age.test.js) uses two active level 17 mages. [Abyss checks](../../tests/abyss.test.js) allow the mage to regenerate naturally during introductions while verifying that neither combatant takes damage.

The sweep compares HP with two measured openings. It does not simulate 9,086 complete duels. The measurements exclude combos, party bursts, armour-breaking effects and special vulnerability windows. See the [combat design](../design/field-combat.md) for what changes on a reload. Repeat field play with testers to judge encounter pace and warning readability.

## Ordinary spawns in 0.41.0

### Expected behavior and boundary examples

Count living enemies emitted by the [simulation](../../src/core/sim.js), excluding wardens and summoned reinforcements. Separate the first journey's campaign and scripted waves from persistent hunting slots. A scripted fight needs its actual entry action or clock event. A quiet road or unopened room can legitimately have no enemies. Follow [DD-073](../requirements/DD-073-field-combat.md), [DD-082](../requirements/DD-082-hunting.md), [districts and disposition](../design/districts.md), [central roads](../design/marches.md) and [outer roads](../design/mainland-scale.md).

- **Geography.** Given a fresh world, when a mage visits each campaign area and all 25 expedition rooms, then ordinary guards appear in their own areas and their homes are walkable. Record gaps by area and level. Repeated entries must respect existing survivors.
- **Distribution.** Given all ten lands, when visitors approach each marked formation, then the five Vale grounds, 20 wards, 20 crypts, ten central roads and eight mainland circuits yield 100, 200, 400, 400 and 960 distinct homes. Eirn and Othrys have no circuit. Expect two wraiths, two knights, one archer and two peaceful members per formation. Distant and mixed-level visitors share fixed bands.
- **Activation.** Given an empty formation, when a living visitor moves from just outside 18 m to exactly 18 m, then the next quarter-second check wakes it once. A dead visitor cannot wake it. A wounded survivor remains at exactly 48 m and is released beyond it without a kill.
- **Death and return.** Given a real killing hit, when the visitors leave, reload and return, then the slot waits 35 seconds of world time. At the deadline a living visitor exactly 9 m from home still blocks it. Once clear, a fresh full-health enemy can return on the next eligible check. Changing areas must preserve other timers.

### First-journey census

At revision `65c9af1`, all 412 advertised formations woke. The [coverage tests](../../tests/monster-coverage.test.js) placed level 1 and 100 visitors together at the 18 m boundary of every formation, one land per isolated public world. Each pair saw one shared host pack. Every slot had its expected ID, room, kind, level and disposition, a walkable home within 5 m of the marker and a clear shot from the approach. All 2,060 survived a public checkpoint round trip. In a separate world, ten visitors swapped distant central camps and then converged in Othrys. The host had 50, 50 and five hunters in successive samples. Each decoded public view showed just its own five.

The table counts **2,060 hunting homes plus 345 ordinary campaign and event spawns**. These 2,405 observations span separate visits and clock windows. They cannot all be present at once. The Vale campaign column includes one road ambush, both alternating town defenses and the three regular rifts. Other lands use their original expedition rooms. Bosses, their reinforcements, repeat visits, later journeys and the optional Ascended replay are excluded. The earlier health study counts a different set of encounters.

| Land | Campaign | Vale lanes | Wards | Crypts | Central | Circuit | Wraiths | Knights | Archers | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vale | 268 | 100 | 20 | 40 | 40 | 120 | 210 | 238 | 140 | 588 |
| Eirn | 3 | 0 | 20 | 40 | 40 | 0 | 41 | 41 | 21 | 103 |
| Orsava | 6 | 0 | 20 | 40 | 40 | 120 | 94 | 88 | 44 | 226 |
| Norrveil | 6 | 0 | 20 | 40 | 40 | 120 | 88 | 94 | 44 | 226 |
| Selka | 8 | 0 | 20 | 40 | 40 | 120 | 92 | 92 | 44 | 228 |
| Dhoram | 10 | 0 | 20 | 40 | 40 | 120 | 88 | 93 | 49 | 230 |
| Lethra | 12 | 0 | 20 | 40 | 40 | 120 | 94 | 94 | 44 | 232 |
| Avara | 12 | 0 | 20 | 40 | 40 | 120 | 88 | 94 | 50 | 232 |
| Mireth | 10 | 0 | 20 | 40 | 40 | 120 | 88 | 93 | 49 | 230 |
| Othrys | 10 | 0 | 20 | 40 | 40 | 0 | 40 | 45 | 25 | 110 |
| **Total** | **345** | **100** | **200** | **400** | **400** | **960** | **923** | **972** | **510** | **2,405** |

Hunting alone supplied 824 wraiths, 824 knights and 412 archers. Exactly 824 waited for a hit. Each level has one waystone home, six district homes and four central homes. Levels 11–20 and 91–100 therefore have 11 homes each. The remaining levels have 23 each because their mainland circuits add 12. Every level has an encounter. Each level always occupies the same formation position, so only one hunting kind appears at that exact level. For example, all level 100 hunting foes are knights.

### What the player can encounter

The Vale opens with 146 ordinary enemies. The 19 camp members, 112 patrol members and 15 seal guards use levels 1–4 and 7–20. Levels 5 and 6 are absent from this opening roster. The two castles contribute 3 each, the dungeons 10 and 12, the caves 4 each, the three vaults 2 each and the six Abyss floors 6, 7, 9, 6, 7 and 9. The ambush and sieges add 4, 6 and 6. The rifts add 5, 7 and 8. The Spire and scheduled World Hunts produce no ordinary opening pack. Summoned adds are measured separately above.

[Region labels](../../src/world/places.js) at the 146 opening homes assign 66 to the unnamed heartland, 11 to Frostvein Pass, one to The Whitewater, six to Rimewatch, ten each to The Gloaming and Blackbriar Wood, 11 to Hollowpine, seven to Saffron Reach, eight to Fen of Bells, ten to The Red Scar and six to Stormglass Ridge. The distant reaches mix levels. Saffron Reach has 9, 11, 12 and 16, Fen of Bells 13, 14 and 16, The Red Scar 15–18 and Stormglass Ridge 17, 19 and 20. The [travel hints](../../src/world/frontier.js) give approximate bands. If presented as exact levels, clarify the differences or revise the hints.

The following room counts use the [expedition register](../../src/expeditions/regions.js) in entry order. The road columns give the minimum horizontal distance in metres from a village route to **any** local camp centre. The test projects each centre onto each road segment, then places a visitor at the closest point. The circuit measurement includes the eight village-to-village legs and excludes hunting forks. A dash means no circuit or expedition.

| Land | Original room counts | Ordinary levels in those rooms | Central road gap | Circuit gap |
| --- | --- | --- | ---: | ---: |
| Vale | — | — | 187 | 277 |
| Eirn | 3 | 16, 18 | 199 | — |
| Orsava | 2 / 2 / 2 | 19–21 | 279 | 305 |
| Norrveil | 2 / 2 / 2 | 21–23 | 170 | 277 |
| Selka | 4 / 2 / 2 | 26–28, 31 | 283 | 258 |
| Dhoram | 6 / 2 / 2 | 32–35, 37 | 174 | 280 |
| Lethra | 8 / 2 / 2 | 38–43 | 243 | 299 |
| Avara | 8 / 2 / 2 | 44–49 | 185 | 305 |
| Mireth | 6 / 2 / 2 | 50–52, 54–55 | 181 | 312 |
| Othrys | 6 / 2 / 2 | 56–58, 60–61 | 244 | — |

**Quiet routes are reproducible.** None of the ten central roads or eight outer loops reaches the 18 m activation radius. Even a complete village circuit of roughly 14.6–15.3 km can wake zero packs. This is consistent with [DD-088](../requirements/DD-088-marches.md). Point players towards hunting forks when they ask where monsters are. Preserve a safe route if changing density. Expedition guards use their own levels. For example, Othrys has ten scripted foes at levels 56–61 with gaps, while the nearby districts and central road cover 91–100. Orsava's six original enemies are all wraiths and Norrveil's six are all knights.

### Lifecycle on 0.41.0 and correction in 0.42.0

The [0.42.0 check](world-0420.md) now passes. All twenty candidate tangents include the exact outer edge. The [two-visitor check](../../tests/hunting-pursuit.test.js) covers walkable exits and the original [Bracken Run test](../../tests/monster-coverage.test.js) retains the same wounded enemies through 48 m.

**0.41.0 reproduction.** Run `node --test --test-name-pattern='Bracken Run' tests/monster-coverage.test.js`. At X = −384 the north lane centre is Z = 68. Approach from the stone at Z = 86.01 and then 86, which yields zero and five enemies. Wound the second enemy. At Z = 20.01 all five IDs and their HP remained. At Z = 20 the pack disappeared. The old [Vale lookup](../../src/world/hunting.js) excluded the precise 72 m tangent before the [pack scan](../../src/core/hordes.js) could test the [48 m limit](../design/hunting-grounds.md#simulation-and-persistence).

- A dead mage alone woke no pack. With each vanguard staged at one HP, a real Arc Bolt killed slots 1, 1001, 1021, 2001 and 3001. Each deadline equalled the hit time plus 35 seconds. Travel and five successive solo saves retained all outstanding deadlines. For slot 3001 the first eligible check at 9 m left the slot empty. At 9.01 m the next check created a fresh full-health ID. A new journey cleared remaining deadlines and the opening lane retained levels 1–5.
- With vacancies staged, a nearby visitor blocked the public camp refill at 90 seconds. At 180 seconds it filled only in public play. Patrol vacancies in both modes waited through an occupied day change and filled at the next clear one. Reboarding all nine expeditions preserved survivors. Each vacant approach slot refilled after the 180-second room timer with its original kind, home and level.
- **Original 0.41.0 baseline.** Local Node 26.15.1, in-memory worlds only. The original run of `node --test tests/monster-coverage.test.js` passed 11 of 12 with the 48 m regression red. The focused run of `node --test --test-name-pattern='DD-0(73|82|86|87|88|89|90)' tests/behaviour.test.js` passed 19 of 19. Positions, quest progress, clock intervals and room vacancies were staged. The census exercises live spawning and encoded public views. It does not measure continuous play, rendering, network transport or production population.
