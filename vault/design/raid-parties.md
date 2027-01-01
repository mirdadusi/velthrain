---
type: note
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Public boss fights and the final ward

[DD-085](../requirements/DD-085-raid-parties.md) applies to every public enemy whose kind is `warden`. This includes the two wing keepers and lord of each Vale dungeon, the Spire, shrines, ritual vaults, Abyss floors, all three rifts and their ascended versions, scheduled hunts, Vessa in Eirn and both boss rooms on each subsequent continent. Players can still learn the entire campaign solo or in an invitation party. The rehearsal charts have no combat rewards.

## Player route

Gather at least three eligible players. Press **H** or tap the clock to read the public rules. The boss level line shows the group size where space allows. A gold line marks 40% on the health bar even in the compact layout. Keep attacking together past that line. A blocked strike triggers a private warning with the current number of attackers. It repeats at most once per attacker and boss every six seconds.

In the Vale, use a Hunt scroll when Ashwing is alive. At level three each player can use ordinary equipment, Arc Bolt and Fireball. Clear the two summons, heal or dodge the telegraphs, and keep everyone within 25 m. In a dungeon a pair can still work the puzzle. A third player should help attack during the opening. Ringing a bell, holding a tether or operating a lever alone can earn existing quest credit but cannot open the final health ward. If a cue closes, repeat the puzzle to get another attack window.

## Strike order

1. [The simulation](../../src/core/sim.js) checks spell impact, target protection and the original encounter rules. In the Abyss the introductory protection still wins. On [expeditions](../../src/expeditions/expedition-combat.js) an attack must pass the room's quest, position and vulnerability checks. A missed or protected strike cannot register a participant. Rift players must remain eligible inside the ring.
2. [The group check](../../src/core/raid-party.js) counts distinct live characters who landed a valid attack on this boss within the last 12 seconds. The current strike counts immediately, even when the ward absorbs all of it. Recheck life, distance, duel status and encounter membership at impact. A character can refresh only their own time. Use the connected heroes already collected by the simulation. The count stops at six.
3. Scale power by dividing by `1 + 0.52 × (count − 1)`, then round and apply defense. At six or more attackers the divisor stays at 3.6. A seventh attacker increases total damage without increasing resistance. A spectator never adds resistance. Cap damage at 3% of maximum health per impact, rounded down, with a minimum cap of one point. This gives active groups time to see the attack patterns even against an overlevelled visitor.
4. For fewer than three attackers keep at least 40% of maximum health, rounded up. If the boss is already below the line, hold its existing health. For example, a 1,000 HP foe at 409 HP loses at most 9 HP to a pair. With three recent attackers it can lose up to 30. A fully absorbed strike produces no damage event and adds zero to [loot credit](grouped-loot.md). Abyss phase limits still apply to actual damage.
5. The host keeps these brief attack times in weak maps keyed by the boss and the live hero object. This avoids names or attack histories in broadcasts and persistent records. Logging out, changing character, restoring a save or replacing the world invalidates the affected touches. Strike again after reconnecting. Existing encounter contributions, boss wounds, damage totals and cooldown deadlines retain their separate save rules.

## Return schedule

All intervals are simulation time. Existing deadlines keep their original values. Starting with the next victory the [return function](../../src/core/raid-party.js) multiplies the ordinary delay by four in public worlds. Empty-room resets and ordinary monster returns use their existing clocks.

| Encounter | Solo or invitation | Public realm |
| --- | --- | --- |
| [World Hunts](../../src/core/almanac.js) | Every day, 12 min | Every third day, 36 min |
| [Rift](../../src/expeditions/rifts/rifts.js) | 1 min | 4 min |
| [Vale dungeon](../../src/core/sim.js) and [empty Abyss floor](../../src/expeditions/abyss/abyss.js) | Dungeon stays cleared until a new journey. Empty floor can reset after 2 min | Dungeon returns after 8 min. An empty floor can reset on re-entry after 8 min |
| Cave guardian | 3 min | 12 min |
| Warden and three seals | New journey | 12 min |
| [Eirn](../../src/expeditions/eirn/eirn.js) | 90 s | 6 min |
| First and second rooms in [Orsava](../../src/expeditions/orsava/orsava.js), [Norrveil](../../src/expeditions/norrveil/norrveil-encounters.js) and [Selka through Othrys](../../src/expeditions/timed-ward.js) | 60 s and 90 s | 4 min and 6 min |
| [Vault guardians](../../src/expeditions/vaults/vaults.js) | Quest ritual | Quest ritual, three attackers required for victory |

The first Ashwing and Mire Queen slots remain day 1 at 08:00 and 16:00. Nightglass starts day 2 at midnight. In the public world the next eligible slots are days 4, 4 and 5. A surviving boss consumes the next slot. A long clock jump cannot create a duplicate. The [journal](../../src/client/chronicle.js) and spawn loop use the same calendar. A new rift cooldown records the seal time so the [arch animation](../../src/expeditions/rifts/rift-art.js) starts immediately. Old records fall back to their original one-minute duration.

## World Hunt guards

[World Hunts](../../src/core/almanac.js) assign each reinforcement and its arrows the serial of the boss that summoned it. At victory [damage resolution](../../src/core/sim.js) makes surviving guards inert and expires their hostile shots before another impact. Only actual kills grant rewards. A second hunt uses a different owner. Reload keeps a wounded pair with its surviving owner and rejects orphaned units. For older saves infer the stock pair from its kind, level, home, other encounter flags and spawn order. A legacy arrow with neither a tag nor a remaining shooter expires normally.

See the [calendar and room inventory](../evidence/boss-coverage.md) and [ownership regressions](../../tests/hunt-guards.test.js).

## Verification

Run the [scenarios](../../tests/raid-steps.js), [same-level party and boundary checks](../../tests/raid-party.test.js), [dungeon journeys](../../tests/depths.test.js) and [rift socket recovery](../../tests/rifts.test.js). The nine expedition network tests use three local accounts per host. Two earn quest progression and operate the puzzle. A third casts through the same protocol. A combined run on 28 December 2026 passed 68 tests, including the nine expedition socket tours, the level 1–100 spawn audit, party combat, the calendar, both Vale dungeon journeys and rift recovery. Each of the three hunts fell to three mages at the advertised level using ordinary equipment. The two executable scenarios failed before implementation and passed afterwards. The [client fixture](../../tests/realm-client.js) follows server cue changes and repeats controls if more than one opening is necessary. A public playtest with human coordination and physical devices still needs separate evidence.

## Regional encounters

[Regional hunts](regional-hunts.md) start every four minutes with one slot per region in 36 minutes. The last ward, projectile cleanup and per-owner rules also cover rear tomb guardians. A qualifying public hit and a positive damage contribution are distinct. A fully absorbed strike counts for the ward alone.
