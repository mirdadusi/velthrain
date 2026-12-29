---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Spell targeting between players

[DD-084](../requirements/DD-084-open-combat.md) adds open combat in 0.39.0. In 0.38, opponents could only hurt each other in accepted duels or active sieges. Co-op casting remains the default. The new choice is available in public and invitation multiplayer.

## Playing

Press **F2** or tap **Menu → PvP**. Select **Target** beside a nearby mage. The game shows their health, the distance and a way to cancel under the map. Selecting a name spends nothing. Cast **Arc Bolt**, **Fireball**, **Frost Nova** or **Tempest** to attack. The targeted player can retaliate immediately. Their objective offers the PvP panel for five seconds after an incoming hit. Tap **Clear target** to resume hunting. Walk beyond 15 m, separate into different rooms, die or reconnect to lose selection.

| Choice | Permission | Consequence |
| --- | --- | --- |
| Ordinary cast | Default | Monsters take damage. Allies remain safe. |
| Target a player | No invitation | Real HP and mana. Defeat requires rescue or revival. |
| Challenge in the Vale | Both accept | Temporary combat resources. Both return to their previous state. |
| Challenge in the Cinder Ring or one [outdoor court](practice-arenas.md) | Both accept in the same arena | Practice, no mark. |
| Active siege | Siege roster | Opposing clan and castle scoring rules apply. |

A killing blow in open combat applies the same Cinder mark as a field duel. For 120 seconds the winner deals 25% less damage except during ring practice or a siege. A further kill refreshes the deadline. No XP, monster kill, gold, loot or siege point is awarded. An open combat victim gets five seconds of protection after revival. The killer cannot stand over a downed mage and trigger automatic rescue. Keep the existing level 1 first-kill ward within 6 m of public Sanctuary. Blocked accounts cannot attack one another. Disabling invitations alone affects formal challenges.

## Ownership and timing

The 17 m practice circles include the painted line. [Eligibility](../../src/core/open-combat.js) checks the shooter and target at selection, launch and impact. Crossing the line clears open selection. The court is still part of the surrounding road for rendering, movement and networking. Test a shot in flight in [both modes](../../tests/practice-duels.test.js).

1. The [controls](../../src/client/controls.js) attach one optional rival ID to each damaging cast. **Blink** remains directional. Signatures, rift combinations and quest casts retain their monster rules. A stale aim cannot redirect an older bolt. A selected Fireball, its explosion and any relic shards can only affect the chosen mage.
2. The [room](../../src/rooms.js) checks bilateral blocks on the authenticated socket. Blocking also removes pending shots between these players. A movement release preserves a queued tap until [the next host step](../../src/server/realm-input.js). A new cast replaces the previous cast and aim together. The server never trusts a client to specify spell power, costs or a victim’s location.
3. [Selection](../../src/core/open-combat.js) requires distinct living mages in the same room, free of accepted matches, siege service, wind crossing and beginner protection. [Casting](../../src/core/sim.js) also checks the spell range, cover, cooldown, level, resources, freeze and shields. Spells reach 15, 14, 5.8 and 13 metres respectively. A rejected selection cannot fall through to monster auto-aim.
4. Use the existing [siege formula](../../src/core/siege.js) with caster strength equal to power times rune multiplier divided by power plus 20. Frost Nova freezes for 1.2 seconds. Arc Bolt can shatter the freeze. Low bolts use the swept jump check. The projectile retains its launch direction and range. The 24 m separation bound during flight allows movement while a shot travels. Recheck room, cover and immunity before applying damage.
5. The public realm [stream](../../src/server/realm-stream.js) reserves at most one extra public mage on each side for five seconds after a valid cast. A crowded defender can see who attacked them. The 24 m limit and same-room check still apply. The projection omits the rival ID on public projectiles. Existing equipment tuples have 22 fields. A beginner's optional ward flag uses a full public row.
6. Only the existing health, resources and mark deadline enter normal saves. Player-targeted bolts, crowd priority and the killer's rescue exclusion last for the live encounter. Disconnecting while downed and returning falls back to ordinary revival rules. Roll back the client and host together using a [verified generation](release-checks.md#decide-and-operate). Older clients can receive damage without offering the new controls. Reopen online before multiplayer testing.

## Reproduction and limits

The initial executable examples failed on the Fireball and finishing blow while ordinary co-op casting passed. On 28 December 2026 three [examples](../../tests/open-combat-steps.js) and 75 focused tests passed locally. [Combat tests](../../tests/open-combat.test.js) check the outdoor Vale and every non-arena entrance in the room catalogue, spell isolation, shields, timeout, reconnect and the twelve-neighbour crowd limit. [Two disposable accounts](../../tests/open-combat-network.test.js) exercise compact and plain WebSocket clients with invitations off and a subsequent block.

Run `PVP_DEV=1 node tests/open-combat-browser.mjs` to test the working tree or `node tests/open-combat-browser.mjs` after building. The [browser route](../../tests/open-combat-browser.mjs) opens two Chrome contexts on a loopback host, walks out of Sanctuary, targets by keyboard and English menu, retaliates on a Czech touch layout and clears both targets. These local runs do not establish device performance, production capacity or real-party balance.
