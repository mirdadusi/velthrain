---
id: DD-008
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Compact combat delivery

Allow older and current clients to see the same fight. The client can request compact effects on the existing stream. Only the player who earned a drop may see it. Receiving no change must preserve the owner's visible loot. Sending an empty list must remove it. Losing a baseline forces a complete refresh.

On a compact connection, a reward or equipment change should carry only the changed private fields alongside the normal motion and combat values. Keep every changed field, including nested upgrades and simultaneous rewards. Reconstruct the same exact owner as a complete refresh. Send the complete owner after a skipped send, a new connection, a change of hero, or a change to the set of fields the receiver can see. Keep the existing format for plain clients. Compact readers can reuse unchanged personal status timers. A timer clearing to zero and the end of an echo must reach the owner. Movement, health, combat, mana, spell and potion controls remain available in every update.

Isolate a slow reader in public and invitation games. Stop sending state at 256 KiB queued. If the queue drains to 64 KiB or less, send a fresh view with the latest processed movement acknowledgement. Never replay skipped attacks or send another player's private rewards. If the queue stays above the recovery threshold for five seconds, disconnect only that reader. Cap each welcome and state at 1 MiB including any acknowledgement. Entry requires a complete welcome on a writable connection.

When a modern public or invitation client receives a delayed update, let it compare the observed gap with the time between its own host sends. Distinguish room simulation, progress publication, preparation and queue pressure. Do not send a timestamp or another player's queue information. Preserve plain legacy messages and drop optional timings before they could exceed the envelope limit.

A current public client can opt in to [short position updates](../design/ADR-003-delivery.md#position-updates-on-the-marches). On a quiet road, reduce the encoded cost of a moving pair by at least half compared with the same two ordinary motion tuples. Preserve every landing, turn, target, visible enemy and combat state at the same cadence and precision. The client must reconstruct every owner field from the same private baseline, even when only a cooldown changes. Preserve existing readers and restore a complete view after a gap. Keep invitation games and saves independent.

A [battle reader](../design/ADR-003-delivery.md#changing-battle-records) must receive changes to a continuing siege without repeating a fixed roster just because a timer ticks. Preserve all roster changes, danger warnings, opposing mages, shots and public clocks. The current reader must see the same state as the previous packed reader. Restore the complete record when continuity is lost. After a local room switch, expose only the correct paired encounter.

The [paired measurement](../design/delivery-timing.md#browser-event-age) may include browser event age at handler entry without extending any WebSocket message or changing congestion control. Keep the ordered stream intact while handling a delayed burst.

Keep ordered acknowledgements and honor release across the [separate uplink, downlink and scheduling trials](../design/delivery-timing.md#isolating-a-pause). Fresh downstream states can show a stationary mage when the last input expires. Never renew a command solely because the client continues receiving updates.

## Acceptance criteria

```gherkin
Scenario: Share the siege clock without repeating the army
  Given two generations of packed readers in one full siege
  When the preparation clock advances with a fixed roster
  Then they see the same fight and the battle reader spends less than a quarter on the world update

Scenario: Return to a changing battle after a gap
  Given two generations of packed readers in one full siege
  When the roster changes in place and the battle reader misses a send
  Then the roster arrives once before the gap and again in a complete replacement after the gap

Scenario: Follow moving mages and their missiles
  Given two generations of packed readers in one full siege
  When a visible mage moves and an arc bolt flies
  Then the player and projectile rows shrink together and reconstruct the earlier view

Scenario: Watch a moving pair over a smaller connection
  Given ordinary and position-aware readers watching the same Harrow Dell patrol
  When the shared pair walks and the owner stays still
  Then both readers see identical frames while movement costs less than half and the idle owner sends no fields

Scenario: Lose a motion update before a turn
  Given ordinary and position-aware readers watching the same Harrow Dell patrol
  When the position-aware reader misses an update while the owner casts
  Then only that reader gets a fresh patrol and complete private controls

Scenario: Recover the owner's unchanged loot after a missed send
  Given a compact receiver with one potion on the ground
  When an unchanged update is followed by a transport reset
  Then the potion survives the delta and the reset sends it again

Scenario: An item is collected between frames
  Given a compact receiver with one potion on the ground
  When the last potion leaves the ground
  Then the client receives an explicit empty drop list

Scenario: A reward and a forge upgrade arrive together
  Given a compact receiver with one potion on the ground
  When the owner earns gold and upgrades armor in the same frame
  Then the owner sees both changes without receiving unchanged weapons again

Scenario: One slow reader drains while another remains blocked
  Given three compact readers watching the same fight
  When two readers fall behind and one drains after a pickup
  Then one stays current, one gets a private reset and only the stalled reader disconnects

Scenario: A compact reader distinguishes a missed send from a delayed arrival
  Given a compact socket with a baseline sent at zero
  When only that socket drains after a delayed publication
  Then its next state identifies the skipped send and separates room work from queue pressure
```

## Decisions

[Wire format](../design/ADR-003-delivery.md) · [Slow readers](../design/delivery-gateway.md) · [State timing](../design/delivery-timing.md) · [Owner visibility](DD-002-frames.md)

## Implementation

[Handshake](../../src/rooms.js) · [Delivery gateway](../../src/server/delivery-gateway.js) · [Shared projection](../../src/net/scene-delta.js) · [Compact records](../../src/net/packed.js) · [Private updates](../../src/net/hero-snapshot.js) · [Receiver](../../src/net/stream.js)

## Verification

[Position and recovery](../../tests/motion-stream.test.js) · [Road comparison](../../tests/patrol-profile.mjs) · [Mixed clients](../../tests/packed.test.js) · [Private update tests](../../tests/owner-updates.test.js) · [Queue limits](../../tests/delivery-gateway.test.js) · [Recovery scenario](../../tests/gateway-steps.js) · [Executable scenarios](../../tests/horizon-steps.js) · [Paired replay](../evidence/owner-0334.md) · [Hosted results](../evidence/drowned-horizon.md)

[Battle scenarios](../../tests/battle-steps.js) · [Clock, collision and reset checks](../../tests/battle-stream.test.js) · [0.44 measurements](../evidence/performance-0440.md)
