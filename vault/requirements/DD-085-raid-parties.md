---
id: DD-085
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Break a public boss's last ward as a group

On the public realm, three living mages must strike the same boss within twelve seconds and remain within 25 metres to deal damage to its final 40% of health. The host checks eligibility at each hit. Existing encounter rules still govern invulnerability, presence and rewards. A repeated cast, a spectator, a departed mage or a second character on the same connection cannot stand in for another player. One hit can remove at most 3% of the boss's full health.

Each World Hunt can return every third world day at its usual hour. Other repeatable victories extend their cooldowns in the public realm. Preserve current deadlines in saved games. Solo and invitation campaigns keep their existing fight and return rules.

When a World Hunt boss dies, immediately dismiss that encounter's surviving guards and hostile shots. Dismissal grants no loot or credit. Preserve living guards and wounds across reloads while their boss is alive. Never clear another active hunt.

[Regional hunts](DD-092-regional-hunts.md) and rear tomb wardens obey the same public ward and per-boss cleanup. Only the original Vale hunts wait indefinitely for a kill.

## Acceptance criteria

```gherkin
Scenario: Three mages break a public World Hunt ward
  Given three level three mages beside a weakened Ashwing
  When two attack while the third only watches
  Then the ward holds until the third mage strikes

Scenario: An arrival consumes a three day slot
  Given Ashwing has just fallen at the first public dawn hunt
  When two more world days pass
  Then the journal shows one day left and the next arrival happens once
```

## Decisions

[Group size, damage and return times](../design/raid-parties.md)

## Implementation

[Combat](../../src/core/sim.js) · [Participation](../../src/core/raid-party.js) · [Calendar](../../src/core/almanac.js) · [Journal](../../src/client/chronicle.js)

## Verification

[Scenario steps](../../tests/raid-steps.js) · [Group and cooldown tests](../../tests/raid-party.test.js) · [Dungeon runs](../../tests/depths.test.js) · [Guard ownership](../../tests/hunt-guards.test.js) · [World distribution](../evidence/boss-coverage.md)
