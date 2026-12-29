---
type: note
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Boss coverage · 0.41.0

## Expected behavior before testing

[DD-085](../requirements/DD-085-raid-parties.md) and the [raid design](../design/raid-parties.md) define combat and return times. [DD-017](../requirements/DD-017-expeditions.md) preserves local encounter rules. [DD-090](../requirements/DD-090-scale.md) distinguishes the starting map, mainland, islands and interiors. The [previous spawn survey](monster-coverage.md) counted 41 first-journey encounters. Verify that baseline from live spawns and report distribution separately from correctness. No minimum boss count per province is specified.

```gherkin
Scenario: Locate the actual encounter
  Given a fresh journey and an eligible visitor
  When the last local trigger is used
  Then each intended boss appears once in its playable room at its authored level

Scenario: Cross a calendar boundary
  Given an active campaign just before a scheduled event
  When the clock crosses its opening and closing times
  Then hunts persist until slain and raiders leave at the end of their window

Scenario: Finish a public fight
  Given a vulnerable public boss below its last ward
  When two eligible mages strike and a third joins them
  Then the first two cannot finish it and the third can

Scenario: Revisit a defeated encounter
  Given an isolated checkpoint after victory
  When the world resumes and reaches the next eligible time
  Then victory persists until the correct slot, reset or renewed player action
```

Use [the focused tests](../../tests/boss-coverage.test.js) for these examples. The [0.42.0 verification](world-0420.md) covers the correction.

## Findings and correction

**0.42.0 result.** The [guard tests](../../tests/hunt-guards.test.js) and repeated hunt checks now require zero remaining guards after each of three victories in both modes. The [ownership rule](../design/raid-parties.md#world-hunt-guards) removes the slain boss's pair and its hostile shots. The calendar and location distribution are unchanged.

**0.41.0 reproduction.** Run `node --test --test-name-pattern='Repeated World Hunt' tests/boss-coverage.test.js`. At each of three successive slots, approach to 1.5 m, set the boss just over 55% HP, land one aimed Arc Bolt, stage the last HP and finish with aimed bolts. Leave the two summons alive. Round-trip the world and advance to the next slot. In both solo and public simulations, each hunt left **2 → 4 → 6** living reinforcements, with repeated homes on the same flanks. Ashwing's homes were (65.5, −18.9) and (72.5, −18.9). Each slot still had one boss. Reload retained the same guard IDs.

In 0.41.0 [summoning](../../src/core/sim.js) marked reinforcements without a hunt owner. The [next arrival](../../src/core/almanac.js) checked for a living boss only. Guards could therefore accumulate indefinitely.

**Distribution and design gaps.** On the first journey there are 41 boss encounters with 29 names. The Vale accounts for 24 (59%), Eirn for one and each of the other eight lands for two. Nineteen are level 10 or below. No fixed boss covers levels 17–19 or 62–100. The Ascended Crown offers a single scaling encounter through 100. The 12 encounters from Selka onward deliberately reuse names with different mechanics, consistent with [Far Shores](../requirements/DD-018-far-shores.md) and later campaign plans.

All three scheduled bosses are level 3–9 within 82 m of Sanctuary on the **original Vale**. Both recurring defenses are there too. If each public hunt dies promptly, the next starts 4, 4 and then **28 minutes** later. No scheduled hunt or defense was found in the other nine lands. The [march design](../design/marches.md#villages-and-hunting-bands) explicitly keeps bosses in campaign locations. The eight connected provinces, two island marches, 20 wards and 20 catacombs host ordinary formations. The 20 rear tombs have no dedicated dungeon lord. These are potential content gaps, with no geographic quota or high-level schedule required by [DD-082](../requirements/DD-082-hunting.md) or DD-090.

## Calendar on the original Vale

Times use simulation seconds from day 1 at 06:45. One game hour lasts 30 s. Coordinates are observed world X,Z in metres. The three hunt locations are journal labels. Raid coordinates denote the center of the formation, with actual homes within 4 m.

| Site | Encounter and level | First appearance | Window and return |
| --- | --- | --- | --- |
| Eastwatch (69, −20) | Ashwing 3 | D1 08:00, +37.5 s | Until killed. Next public slot D4 08:00 |
| Mistfen (−1, 72) | Mire Queen 6 | D1 16:00, +277.5 s | Until killed. Next public slot D4 16:00 |
| Starfall Pass (−25, −78) | Nightglass 9 | D2 00:00, +517.5 s | Until killed. Next public slot D5 00:00 |
| Broken axle (40, 24) | Two Poachers and two Highwaymen 4 | D1 12:00, +157.5 s | Every day 12:00–15:00 |
| Rookhaven east gate (−13, 9) | Six Moonbound 8 | D1 21:00, +427.5 s | Odd days 21:00–00:00 |
| Alderwick west gate (61, 24) | Six Moonbound 11 | D2 21:00, +1,147.5 s | Even days 21:00–00:00 |

[Hunts](../../src/core/almanac.js) recur at fixed slots every 720 s in solo or invitation campaigns and 2,160 s in public. A survivor consumes a slot. Killing it immediately afterwards waits another interval. Long jumps produced no duplicate. [Defenses](../../src/world/vigil.js) end at victory or exactly 90 s after opening. Each gate has two archers, two knights and two hollows. One defender can win. For public credit, hit a raider in this event, stay alive and within 25 m of a kill and 22 m of the last for completion. Victory survives reload and prevents another wave in the same window.

## Player and reset rules

Each `warden` below, including wing keepers and every hunt, uses the [public ward](../../src/core/raid-party.js). Three distinct living, eligible, non-dueling mages must land valid strikes on the same boss within the last 12 s and stay within 25 m to damage the final 40%. A hit is capped at 3% of full health. Protected hits cannot prime the ward. Short-lived participation must be earned again after reconnecting. Solo and invitation campaigns permit one attacker. Boss levels describe the first journey, with +4 per subsequent campaign journey. Only the rifts below impose numeric entry minimums. Other levels describe the foe. All paired delays below give campaign / public seconds.

## Vale campaign and rooms

| Location and actual home X,Z | Boss and level | Trigger and return |
| --- | --- | --- |
| Black Spire (10, −48) | The Warden 5 | Clear Thorn Abbey, Drowned Choir and Cinder Hollow. New journey / 720 s restores the seals. Clear them again to summon |
| Ashen Crypt, gate (−212, 196) | West Sister Hush 5 (734, −17), east The Bell Keeper 5 (786, −17), north The Bone Prior 6 (760, −62) | First entry creates all three. New journey / 480 s after lord dies |
| Embervault, gate (194, 199) | West The Kiln Saint 8 (824, −17), east Vorr the Smith 8 (876, −17), north Lord of Cinders 9 (850, −62) | Same as Ashen Crypt |
| The Glass Hollow, Veilfall (1480, −26) | Istriel, the Hollow Queen 7 | Enter cave out of combat. 180 / 720 s |
| Cinderdeep, Wyrmwater (1570, −26) | Veyrath, the Cinder King 16 | Same as Glass Hollow |
| Saint Orra’s Cathedral (940, −70) | The Voiceless Cantor 5 | The Choir Below ritual |
| Castle Veyr (580, −70) | Sir Halven the Forsworn 8 | The Traitor’s Standard ritual |
| Sunspire Keep (670, −70) | Aster, Keeper of Noon 13 | A Debt of Sunlight ritual |
| Ashen Crypt, The Pearl Ossuary (1800, −136) | Vesper, Bell of Tides 5 | First Brine floor |
| Ashen Crypt, The Mirror Reservoir (1900, −136) | Liora of the Black Lake 7 | Second Brine floor |
| Ashen Crypt, The Sunken Court (2000, −136) | Orren, the Drowned King 9 | Third Brine floor |
| Embervault, The Chain Foundry (2100, −136) | Varro the Gaoler 10 | First Cinder floor |
| Embervault, The Blood Furnace (2200, −136) | Inara, Heart of the Forge 12 | Second Cinder floor |
| Embervault, Seat of the Underking (2300, −136) | Kharon, the Underking 15 | Third Cinder floor |
| Lantern Scar (−4, −31) | Orven the Bellkeeper 1 | Level 1, near Sanctuary |
| Briar Maw (−155, 55) | Sythra the Thornweaver 7 | Level 7, near Hollowpine |
| Crown of Winter (−75, −156) | Veyrith the Pale 14 or 25–100 ascended | Level 14, near Frostvein Pass |

- Dungeon wings are optional. West removes 30% of outgoing lord damage, east increases damage received by 35%. The public reset recreates the whole dungeon. Caves repopulate at expiry when occupied or on the next entry when empty. Side relics gate shrine use during the truce.
- [Vaults](../../src/expeditions/vaults/vaults.js) use four ordered clues and the Hall of Oaths to awaken one shared Undercroft guardian. Nearby living participants at vow stage 5 advance to the choice. Another eligible ritual can summon again. No timed respawn.
- [Abyss](../../src/expeditions/abyss/abyss.js) floors use the corresponding gate or unlocked stair. Deeper gate entry needs the previous clear. Clear guards, break two seals and use the dais. Opening protection lasts 4 s, with 1.2 s pauses at 68% and 34%. After victory wait 120 / 480 s, empty the floor and re-enter to reset its seals.
- [Rifts](../../src/expeditions/rifts/rifts.js) open within 3.5 m of the site, 6 m south of the listed boss home. Two packs precede wave three. Each wave waits 2 s. Keep an eligible living mage within 14 m or the attempt closes. Reopen after 60 / 240 s. Ascension needs the Crown mark and level 25. Helpers need at least max(25, opener level − 10). The scaled variant shares the same site.

## Expedition inventory

These are [campaign rooms](../../src/expeditions/regions.js), separate from the marches and the reward-free Atlas rehearsals. Q is the local personal quest stage required to awaken. After a successful eligible kill the tested character advanced one stage. The first and second rooms per land recover in 60 / 240 and 90 / 360 s respectively. Eirn uses 90 / 360 s. Use the altar again after recovery. An empty fight resets after 45 s without a victory delay.

| Land and room (X,Z) | Boss and level | Awakening and opening in seconds |
| --- | --- | --- |
| Eirn, Salt Cathedral nave (2600, −63) | Vessa, the Brine Bride 20 | Q4 after capstans and log, Q6 for replay after returning the ring. Bridal Altar, correct bell opens 14 |
| Orsava, Kiln of Mirrors (3100, −43) | The Many-Faced One 21 | Q3, turn each mirror twice, copper lock. Always vulnerable, reflected spell warns for 2.4 |
| Orsava, The Inverted Court (3300, −43) | Azra of the Second Sun 23 | Q4, solar cage. Hold the selected anchor through the 7 s turn for 14 |
| Norrveil, The Tilted Abbey (3800, −45) | The Hollow Cantor 23 | Q3, Moon → Sun → Star, lectern. Always vulnerable, 5 s song and 2.5 s chord |
| Norrveil, The Black Meridian (4000, −45) | Hadrun, Eater of Stars 25 | Q4, relay lantern to North, star well. Surface 4, wake 3, strike during dive 10 |
| Selka, The Drowned Mill (4700, −42) | Vessa, the Brine Bride 27 | Q2 wheel altar. Inlet 6, drain 4 → strike 5 |
| Selka, Root Vault (4900, −42) | Hadrun, Eater of Stars 31 | Q5 cedar shrine. Ford 5, gate 4, ford 4 → strike 6 |
| Dhoram, The Hanging Choir (5500, −42) | The Hollow Cantor 33 | Q2 organ. Low 5, high 3, low 3 → strike 4 |
| Dhoram, Black Crucible (5700, −42) | Inara, Heart of the Forge 37 | Q5 casting bed. Vent 5, quench 4, vent 3 → strike 5 |
| Lethra, Vault of Parallax (6500, −42) | The Many-Faced One 39 | Q2 lens. Moon 6, sun 4 → strike 4 |
| Lethra, Crown of Night (6700, −42) | Azra of the Second Sun 43 | Q5 dais. East 5, west 4, east 3, west 3 → strike 5 |
| Avara, The Sky Gaol (7400, −42) | Varro the Gaoler 45 | Q2 winch deck. Lower 6, brake 4 → strike 5 |
| Avara, Basilica of Sails (7600, −42) | Vesper, Bell of Tides 49 | Q5 choir deck. Starboard 5, port 4, starboard 4, port 3 → strike 5 |
| Mireth, The Inverted Grove (8300, −42) | Liora of the Black Lake 51 | Q2 pool. Lamp 5, veil 4, lamp 3 → strike 4 |
| Mireth, The Royal Nursery (8500, −42) | Orren, the Drowned King 55 | Q5 garden. Cut 6, bind 4, cut 3, bind 3 → strike 6 |
| Othrys, The Falling Forge (9300, −42) | Inara, Heart of the Forge 57 | Q2 anvil. Stamp 5, turn 3, stamp 3 → strike 5 |
| Othrys, The Broken Axis (9500, −42) | Kharon, the Underking 61 | Q5 axle. Wind/lock pairs 6/5, 4/4, 3/3 → strike 6 |

From Selka onward, [timed controls](../../src/expeditions/timed-ward.js) start on awakening. Each cue gives the stated maximum time. In a pair, another eligible mage answers. Solo can use the local lever. A missed answer allows an unassisted retry. A missed sequence gives 2 s warning then 3 s rest. Stay alive in the chamber at the required quest stage for credit. Control contribution alone cannot open a public ward.

## Reproduction and limits

Standalone checkout, 0.41.0 base `65c9af1`, local Node 26.15.1. Run from the repository root.

```sh
node --test tests/boss-coverage.test.js
node --test tests/raid-party.test.js tests/defense-credit.test.js tests/depths.test.js tests/abyss.test.js tests/almanac.test.js
node --test --test-name-pattern='DD-(011|013|015|017|018|047|082|085)' tests/behaviour.test.js
node --test tests/monster-coverage.test.js
```

The initial survey ran 149 checks across the boss (86), related combat (51) and monster (12) suites. Another 22 existing Vaultbench examples passed. The baseline boss survey recorded the accumulation diagnostically. The current test asserts that none remain.

The [tests](../../tests/boss-coverage.test.js) use actual simulation actions, live coordinates, slot boundaries, isolated JSON checkpoints and separate public roster restoration. Fixtures stage travel, quest prerequisites, earlier waves, the last Abyss act, the last ticks of abandonment and final HP. They use level 100 for most finishing blows. This measures lifecycle and eligibility. Full-route difficulty, human timing, devices, network reconnects, invitation hosting and on-disk recovery remain outside this run. No runtime edits, build, external service or player saves were used.
