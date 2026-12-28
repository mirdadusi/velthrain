---
id: DD-065
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Preserve personal loot until it expires

Keep the realm file bounded, retaining unclaimed drops and their owners. Reject invalid pages before a world becomes playable. Reuse an existing compressed page after loading only if its restored list still matches, including positions corrected by terrain migration.

Monster drops remain on the ground for up to 120 seconds of simulation time. Give the owner a countdown in the last 15 seconds. At the deadline the simulation removes the drop before collecting items. A full belt, departure or reload cannot extend it. Keep collected equipment, gold and direct rewards. Give an older untimed item one full lifetime when it first becomes active.

Apply these deadlines to each ground result from [grouped loot](DD-083-grouped-loot.md). A successful Dwarf extraction has its own 30-second collection window. Reloading preserves the exact items left to Sweep and the original deadline.

## Acceptance criteria

```gherkin
Scenario: Dormant inventory
  Given a dormant character with a stack of unclaimed scrolls
  When the host packs and restores the roster
  Then every drop keeps its original identity and owner

Scenario: A spare potion reaches its deadline
  Given a mage with a full belt and a newly dropped potion
  When the world clock reaches the two-minute deadline
  Then the spare potion is gone and the belt is intact
```

## Decisions

[Grouped drops and Dwarf salvage](../design/grouped-loot.md)

[Gameplay and transaction checkpoints](../design/progress-commit.md) · [Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[Deadline and removal](../../src/core/ground-loot.js) · [Simulation](../../src/core/sim.js) · [Pickup countdown](../../src/client/loot-label.js) · [Character selection](../../src/server/characters.js)

[party-store.js](../../src/server/party-store.js) · [drop-pages.js](../../src/server/drop-pages.js)

## Verification

[Kills, saves and network removal](../../tests/ground-loot.test.js) · [Countdown boundaries](../../tests/loot-label.test.js) · [Follow-up checks](../evidence/walking-and-loot.md)

[Steps](../../tests/return-steps.js) · [drop-pages.test.js](../../tests/drop-pages.test.js) · [roster-scale.mjs](../../tests/roster-scale.mjs) · [Test record](../evidence/safe-return.md)
