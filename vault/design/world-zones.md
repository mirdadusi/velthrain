---
type: decision
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Who owns a mage at a doorway?

## Decision

Keep one writer for each running world. Make location a property of the simulation and derive network views after each committed step or batch. This lets two mages arrive together even when one connection is slow. The [paired replay](network-profile.md) measures the current single-process design. Moving a dungeon to another process would require a durable transfer protocol, independent failure recovery and measured evidence of a bottleneck.

| Responsibility | Code | Lifetime |
|---|---|---|
| Accept a command for a mage | [MageOwners](../../src/server/realm-ownership.js) and [host](../../src/rooms.js) | One connection within an open world |
| Simulate travel, combat and rewards | [Game step](../../src/core/sim.js), [siege](../../src/core/siege.js) and [commit](../../src/server/progress-commit.js) | The world and its checkpoint |
| Select public actors | [Zone index](../../src/server/world-zones.js) and [public projection](../../src/server/realm-stream.js) | One broadcast |
| Encode the receiver's view | [Public rows](../../src/net/scene-delta.js), [private fields](../../src/net/hero-snapshot.js), [invitation view](../../src/net/party-stream.js) | A continuous series of deliveries |
| Admit a state to a socket | [Delivery gateway](delivery-gateway.md) | One send decision at a time |

## A party enters the Ashen Crypt

1. Authentication or the invitation key identifies a mage. Existing admission checks validate the account and room. After any required save, the room claims one connection for that mage. A stale close must match the exact connection to release it. Deferred commands check membership again.
2. The server validates the entrance and updates coordinates. The first arrival populates the instance once using the existing world flags. The second arrival sees the same enemies. Each invitation code identifies a separate world with its own progress. A public doorway never creates a separate copy per arriving party.
3. The [geographic catalog](../../src/world/places.js) determines which actors can share a scene. The outdoor Vale uses one key. Each interior, arena, expedition room and Abyss floor uses its own catalog entry. Buckets are local to the world. The server visits enemies in simulation order and only creates public rows that a viewer requests.
4. Above 64 players, search six-metre cells within that space. Keep the existing twelve ordinary neighbours, plus priority roles and the owner's action effects. A duellist, a nearby friend, the trade partner, a lantern carrier or a siege fighter must still belong to that space. A siege participant receives their local roster beyond the twelve. Preserve the realm announcement for spectators.
5. The public receiver sees the current area's actors, all of its interior enemies and appropriate outdoor markers. A bolt or batched effect still on the road stays there after the caster crosses. A level earned in the same batch keeps its flash at the original location and delivers the unlock notice to the departing owner. Online totals, hunt and raid counts, clan roster and world time remain global. The [friends list](ADR-001-realm.md#friend-presence) separates presence from location. Invitation clients retain their whole-party view.

The [hunting grounds](hunting-grounds.md) are outdoors. Public clients above the crowd threshold receive nearby packs through the regular 48 m visibility rule. [Public world projection](../../src/server/region-stream.js) strips the full set of respawn deadlines from both the welcome and subsequent frames.

For a [regional hunt](regional-hunts.md), the room shares simulation time and the last cleared slot. Keep the live slot private. An active 0.43 fork adds just its land number to the calendar until retirement. Clear it once on continuing frames and omit it on new ones. Apply the 48 m public cell filter to wardens on the marches even below the crowd threshold. Preserve Vale landmarks and the existing interior rules. A [registered witness](../../tests/regional-network.test.js) at a distance can plan the next hunt without receiving the battle.

Each crypt also owns a [guardian encounter](necropolis.md#guardian-of-the-rear-tomb). The [room encoder](../../src/server/region-stream.js) removes the full tomb register from shared frames, then selects the current crypt's single entry by settlement index. It uses the same cached room comparison as expedition clocks. Crossing into another crypt replaces that entry. Leaving for a ward clears it. Verify [both public formats and missed frames](../../tests/tombs.test.js).

## Looking up a busy march

Many road forks can share one mainland stream. When a march has at least 64 foes and requests more than four different cells, build an ordered [spatial index](../../src/core/battle-grid.js) for the remainder of this broadcast. Insert positions with a 48 m margin. Filter candidates with the same inclusive circle about the six-metre cell centre. This keeps roster order across grid lines. One crowded cell needs no extra index. Discard the index after delivery. Use the existing full-room rules indoors and landmark exceptions in the original Vale.

## Isolated travellers

For [DD-077](../requirements/DD-077-zones.md), stop a crowded search when all mages in the zone are already included. After the first nine fine cells, a sparse scene may use the [ordered grid](../../src/core/battle-grid.js) as an upper bound on the number of potential neighbours. Build it on demand, once per zone per broadcast. It must include every point within 48 m of the cell centre. A larger bucket merely means continuing the normal ring search. Never substitute bucket order for distance scores, previous visibility, complete-ring cutoffs or priority actors. Keep the private receiver outside this cache. Check the [road example](../../tests/zone-steps.js) and [independent full sort](../../tests/realm-stream.test.js) through a change in occupants.

## Failure and return

The [broadcast token](../../src/net/continuity.js) identifies one projection cycle. Compare the receiver's last token and mage identity with the expected predecessor. On a gap the public stream sends a reset and the invitation stream sends a full world. Tokens are local and unlinked. They retain no snapshots and never go to disk. Ordinary crossings can use removal and addition deltas, including explicitly clearing the old continent's clock.

An omitted projection can occur before a socket write. After a successful write, ordered WebSockets handle transport delivery. When the connection breaks, the next one begins with a fresh welcome. No transfer or retry applies gameplay commands a second time. Rebuild the current potion count and remaining drops from the owner. Never replay skipped loot effects. A [blocked progress commit](../requirements/DD-075-progress.md) still gates publication.

Earlier full-world public clients use the same zone filter on welcome. The original shared patch path is used only when all players are outdoors and the population is small. A change to scoped full frames invalidates that older patch baseline. Invitation clients keep their separate protocol.

## How to verify

[DD-077](../requirements/DD-077-zones.md) exercises the gate spell, a missed pickup and an encounter clock. Check [identity and instance separation](../../tests/realm-ownership.test.js), [gateway pressure](../../tests/delivery-gateway.test.js), [presence](../../tests/presence.test.js) and [two browsers](../../tests/commons-browser.mjs). See [measurements and limitations](../evidence/networking-0350.md) before considering a public capacity change.
