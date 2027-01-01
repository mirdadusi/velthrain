---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Grouped drops and Dwarf salvage

[DD-083](../requirements/DD-083-grouped-loot.md) applies to ordinary combat, including the [hunting grounds](../requirements/DD-082-hunting.md). Existing distance, participation and survival requirements decide who gets a roll. The solo simulation and multiplayer host use [one set of tables](../../src/core/grouped-loot.js). Clients request actions and display results. They cannot choose a target ID, roll, item, damage total, level, multiplier or deadline.

The vanguard can die only 20 m from a waystone. Proximity alone would pay an idle visitor for every kill. For public hunting grounds, check survival and the existing 25 m radius, then look up that exact character in the defeated enemy's damage ledger or check their active Spoil mark on that enemy. Perform this check before quest progress, XP or rolls. The [level 96 regression](../../tests/grouped-loot.test.js) covers a living attacker, a successful marker, a level 1 bystander, a dead contributor and an expired mark. Private parties retain proximity sharing.

## Reading the odds

The [moving road patrols](road-patrols.md) use the same public contribution check per scout. Proximity to the junction alone earns nothing. A retreat beyond 48 m by the last living visitor releases survivors without consuming a roll or completing a Spoil mark.

There are 1,000,000 possible points, numbered 0 through 999,999. A trigger succeeds strictly below the chance in points. At 1%, 9,999 wins and 10,000 misses. A success consumes a second independent draw across the cumulative item shares, even when only one item is possible. Each column in this table rolls separately. Spoil has its own qualifying step.

| Enemy rank | Gold | Gear | Potion | Scroll | Spoil extraction | Tier 3 / 2 / 1 within gear |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Normal | 100% | 18% | 28% | 10% | 60% | 2 / 18 / 80% |
| Veteran | 100% | 30% | 40% | 18% | 70% | 8 / 47 / 45% |
| Elite | 100% | 52% | 60% | 32% | 85% | 25 / 55 / 20% |
| Boss | 100% | 100% | 100% | 75% | 100% | 75 / 25 / 0% |

A normal foe has a 0.18% base chance of selecting a tier 3 weapon in one throw. Multiply 18% by 2% by 50%. The weapon and armor shares split each tier evenly. The [receipt](../../src/core/rewards.js) converts a duplicate to the matching piece when missing, otherwise to 8, 20 or 45 gold. No reroll occurs. Owned items include the player's pending pickups and any earlier results from this kill. The Spire Warden reserves his direct armor award. After all ordinary rolls, unpenalized first and second non-boss kill lessons supply a still-missing tier 1 weapon or armor respectively.

The potion selection is always a single healing potion. Scrolls divide 45%, 35% and 20% among Recall, Passage and Hunt. Base gold equals (6 + 2 × enemy level) times 1, 1.5 or 2.25 for ordinary ranks. Bosses use 120 + 5 × enemy level. A coin roll selects 75%, 100% or 125% of that base with shares of 25%, 50% and 25%, rounded to whole coins. Gold receipts respect the one-billion purse cap.

## Multiplier and level penalty

[Server startup](../../server.js) reads `VELTHRAIN_LOOT_RATE` for the public realm and invitation parties. The default is 1×. A host can set a decimal rate from 0 through 5, for example `VELTHRAIN_LOOT_RATE=2.5`. Zero suspends all random drops. [Room admission](../../src/rooms.js) rejects invalid settings before opening the store. A restored room adopts the current host setting. Removing the variable restores 1× on restart. Solo worlds start at 1×. No seed setting exists. [Socket tests](../../tests/commons.test.js) check both modes and reject client rate overrides.

Each purchased Attunement training rank adds 10% to the personal factor up to 1.5×. There are no purchases with real money. A 2.5× rate gives two full throws and one half-chance throw for **each** group. A 40% group therefore has chances of 40%, 40% and 20%. It can yield zero through three items. At least one succeeds with probability 71.2%. The internal selection shares never change.

Use the actual HP removed by each accepted attack, after armor, group scaling and phase limits. Track totals by account ID and permanent character name. Select the greatest total once at defeat before distributing XP. Equal totals favor the first contributor. The finisher cannot replace a stronger contributor by landing an overkill hit. Use the leader's current level, retaining their departure level through a disconnect or a character switch.

| Leader advantage | Ordinary including elite | Boss including wardens |
| --- | --- | --- |
| Full odds | Through +8 | Through +2 |
| Reduced odds | Subtract 90,000 points per level past +8 | Subtract one twelfth of full odds per level past +2 |
| Zero | +20 or more | +14 or more |

Round the boss factor to the nearest point. Each trigger threshold is the floor of base points × level factor × throw fraction. A normal enemy at +9 gives a full gear threshold of 163,800 and a half throw of 81,900. At +19 the remaining factor is 1%. A zero factor grants no random gold or items. [XP](level-100.md), story grants, seal rewards, rift completion and guaranteed boss equipment follow their own rules. A rift wave never rolls these tables.

## Spoil and Sweep

1. A living Dwarf outside duels, sieges and protected practice uses **Spoil** within 8 m. The host chooses the closest living non-rift monster outside its protected introduction. One mark per Dwarf can be active. A valid attempt starts a five-second cooldown even if it misses.
2. Skill starts at 1 and rises every ten levels, reaching 10 at level 91. The land chance is 70% plus three percentage points per extra skill rank, less five points per level the foe exceeds the Dwarf. Clamp the result to 5–95%.
3. Defeat the target within 60 world seconds while eligible for that encounter's kill credit. Use the Dwarf's level when Spoil landed for extraction. A high-level ally can suppress all ordinary rolls and still leave a successful extraction. Each winning throw selects base gold of 6 + 2 × enemy level (50%), potion (25%), Recall (12.5%), Passage (7.5%) or Hunt (5%).
4. **Sweep** within 4 m of the fall within 30 seconds. Only the marker receives those exact results. Full stacks stay available for the time remaining. Repeated Sweep requests cannot restore transferred items. Death, changing away from Dwarf, restarting the journey or expiry removes the mark. A vanished target clears by the next whole second.

## State, cost and verification

[The simulation](../../src/core/sim.js) holds damage records only for enemies that have taken damage. A weak map keeps them out of actor projections. Checkpoints copy them into a separate validated list and restore the map before play. [Account deletion](../../src/server/account-deletion.js) copies only the remaining players' contributions into the staged world. An unsuccessful save leaves the live ledger intact. Old worlds have no history for damage dealt before migration.

The saved 32-bit generator advances on every draw. Rejection sampling gives each point the same number of 32-bit inputs. Fractional rates use four decimal places and integer arithmetic. The new draw order changes future outcomes from an old seed. Already awarded items are preserved. [Ground items](progress-commit.md#unclaimed-items-on-the-ground) retain their 120-second deadline. Public rooms keep one spare stack per consumable. A pending Sweep stays on the owning character with its original deadline across checkpoints. Public observers receive neither the marker's pending items nor their personal notices. Private invitation parties retain their shared inventory view. The [party projection](../../src/net/hero-snapshot.js) omits both the random seed and the contribution ledger from welcomes, full frames and deltas.

[Tests](../../tests/grouped-loot.test.js) check table boundaries, all 10,000 pairs of levels from 1 to 100, a 65-player reward burst, character switching, failed deletion, a full pack, reconnects and expired markers. [The executable scenarios](../../tests/grouped-loot-steps.js) use real projectile hits to show the stronger ally suppresses normal loot while the finishing Dwarf can still Sweep. [The distribution test](../../tests/rewards.test.js) samples 10,000 kills per rank. These are deterministic local checks. Production throughput and long-term currency inflation require separate measurement.

## From the clock to the remains

The [hunt journal](../../src/client/chronicle.js) displays base group chances, personal and host factors combined, the two level windows, and the extra table in rank order. The [Dwarf prompt](../../src/client/hunting-guide.js) shares **T**, touch and gamepad A with other interactions. A door or conversation takes priority over an optional mark. The game shows an eligible target’s level and mark chance. The host resolves the nearest valid target when the action arrives.

Before changing lineage, the [mirror](../../src/client/mage-choice.js) warns a Dwarf with an active mark or pending item about losing it. A zero-gold settlement can still trigger a save. Only a positive value creates floating gold text.

The [scene](../../src/render/view.js) tracks a successful mark by enemy ID. On extraction the marker moves to the saved remains and displays the time left even after the body fades. Collectible Sweep takes precedence over a portal at the same spot. When only full stacks remain the portal becomes usable again immediately. Consuming a potion or scroll can make Sweep available again before expiry. [Dungeon tests](../../tests/hunting-ui.test.js) exercise both lords and [browser tests](../../tests/hunting-browser.mjs) use a real spell and both input paths.

## Regional encounters

[Regional hunts and rear guardians](regional-hunts.md) apply the same public contribution gate as hunting packs within 25 m. A dead, duelling or spectating mage receives nothing. An active Spoil mark qualifies its owner for the roll but never opens the ward. Keep private proximity sharing. Their resettable summons cannot be marked or farmed for kills. Standard boss XP, group odds, rate, penalty and inventory caps remain unchanged.
