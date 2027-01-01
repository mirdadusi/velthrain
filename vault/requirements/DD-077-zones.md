---
id: DD-077
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Follow the party across a doorway

A public world has one authoritative mage per active identity. Entering a castle, dungeon, building, cave, arena or expedition changes who sees the mage. Only players in that space see its combat. Flying spells stay where they were fired. If a player levels up immediately before crossing, deliver their unlock notice once even when both actions share a broadcast. Nearby friends, trading and siege priorities cannot expose another interior. Keep realm announcements, journal counts, online totals and the owner's private progress available throughout travel.

Players who enter the same dungeon in one world share its guardians and rewards under the existing combat rules. A separate invitation world owns its own encounters. Retain the full party roster across doors. Never apply a reward a second time to rebuild a view. A connection that misses a transfer must recover current actors, gear and loot with the next update. A previous connection cannot remove its replacement.

All [hunting grounds](DD-082-hunting.md) belong to the same outdoor space. Keep the normal crowded-cell filter for visible enemies. Exclude the full set of respawn deadlines from public updates.

The public [regional calendar](DD-092-regional-hunts.md) and last victory are shared. A receiver on another part of the mainland must not see the fight, summons or shots, even with only two visitors online.

Keep [rear tomb](DD-093-tombs.md) seals, guardians and recovery times local to the current crypt. Leaving a crypt clears its progress from the public view. Preserve each tomb's authoritative progress independently.

On a busy mainland, share the candidate search across nearby views. Keep every foe through 48 m from the centre of the viewer's cell, in source order. Distant patrols must not be rescanned for every observer. Interior rooms retain their own visibility rules.

For [scattered travellers](../design/world-zones.md#isolated-travellers), avoid searching empty rings around every isolated cell. Preserve the twelve shared neighbours, stable ties, the 48 m edge and all personal priorities. Rebuild the search when the world advances.

## Acceptance criteria

```gherkin
Scenario: Stand alone on a long road as a second mage approaches
  Given a hundred isolated groups of two travellers
  When each group looks around before a mage reaches the exact outer boundary
  Then isolated groups check at most nine fine cells each and the arrival remains visible

Scenario: Spread out across one mainland
  Given sixteen road observers sharing a march with a distant pack
  When each cell receives the enemies on its own visibility boundary
  Then each view keeps the exact local order without testing the distant pack in every cell

Scenario: Enter the crypt together while a friend waits outside
  Given two mages at the crypt gate and a witness on the road
  When both mages enter and leave a spell at the gate
  Then they see one shared set of crypt guardians and only the witness sees the road spell

Scenario: Catch up after a missed doorway update
  Given two mages at the crypt gate and a witness on the road
  When one receiver misses entry and collection of a potion
  Then the next view restores the crypt and the reward once without replaying pickup

Scenario: Reuse an unchanged room clock after a neighbour joins
  Given two receivers watching the same expedition room
  When a hidden fight changes and one receiver loses its baseline
  Then omit the unchanged encounter for the continuous receiver and refresh it for the other
```

See [world ownership and visibility](../design/world-zones.md), [public frames](DD-002-frames.md) and [delivery](DD-008-delivery.md).

## Decisions

[World ownership and visibility](../design/world-zones.md) · [Packed stream](../design/ADR-003-delivery.md)

## Implementation

[Owners](../../src/server/realm-ownership.js) · [Zones](../../src/server/world-zones.js) · [Continuity](../../src/net/continuity.js) · [Public realm](../../src/server/realm-stream.js) · [Invitation parties](../../src/net/party-stream.js)

## Verification

[Crossing](../../tests/zone-steps.js) · [Invitation and return](../../tests/realm-ownership.test.js) · [Clock example](../../tests/region-steps.js) · [Encounter updates](../../tests/region-stream.test.js) · [Network measurements](../evidence/networking-0350.md)
