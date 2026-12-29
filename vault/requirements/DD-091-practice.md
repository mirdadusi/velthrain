---
id: DD-091
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Walk into a practice arena in every land

Keep the original Cinder Ring and the ordinary open-world rules. Provide one outdoor practice circle on the western approach in each of the ten marches. Mark it on the local map and ground. Reach it from a ward gate by ordinary movement. Two nearby mages in the same circle may accept a practice duel. A bystander cannot interfere or receive a hit. Return both combatants to their original resources and positions after practice, with no reward or mark. Do not let a traveller use the menu return from an outdoor court.

## Acceptance criteria

```gherkin
Scenario: Walk to practice from the west gate
  Given a traveller at each western march gate
  When each traveller walks south for sixty metres
  Then each reaches a distinct practice circle without a travel event

Scenario: Two outdoor duels at once
  Given two pairs in different outdoor circles
  When both pairs accept a challenge and the first yields
  Then the first pair is restored without a mark and the second match continues
```

Walking or using Blink across the boundary cancels a pending challenge immediately. An accepted duel restores both players and clears their shots on the crossing step, regardless of which participant moves last.

## Decisions

[Practice rules and checks](../design/practice-arenas.md) · [Open combat](../design/open-combat.md)

## Implementation

[Shared court geometry](../../src/world/practice-sites.js) · [Duel rules](../../src/core/arena.js) · [Challenges](../../src/client/arena-ui.js) · [Walking guide](../../src/client/marches.js) · [Ground markers](../../src/render/world/practice-art.js)

## Verification

[Outdoor acceptance tests](../../tests/practice-steps.js) · [Duel isolation and exit tests](../../tests/practice-duels.test.js) · [Local evidence](../evidence/world-0420.md) · [Four local network clients](../../tests/practice-network.test.js)
