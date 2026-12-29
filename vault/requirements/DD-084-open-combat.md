---
id: DD-084
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Target one nearby player in the world

In multiplayer a mage can select another nearby mage and cast directly at them without an invitation. Include towns, buildings, all continents and underground areas. The selected mage loses real health. Preserve normal co-op targeting until a player explicitly selects a rival. Keep practice in the Cinder Ring, accepted duels, beginner protection, blocks and siege rosters intact.

## Acceptance criteria

```gherkin
Scenario: A targeted spell outside the ring
  Given three mages inside the Ashen Crypt
  When the first selects the second and casts Fireball without an invitation
  Then only the selected mage loses real health

Scenario: An ordinary co-op spell
  Given three mages inside the Ashen Crypt
  When the first casts Frost Nova without a selection
  Then neither of the other mages takes damage or freezes

Scenario: An open world finishing blow
  Given three mages inside the Ashen Crypt
  When the first defeats the second with a targeted bolt
  Then the winner gets a two minute Cinder mark and no spoils
```

## Decisions

[Practice](DD-091-practice.md) protects everyone in each outdoor court, including spectators, from open attacks. Recheck both ends of a shot at impact. Ordinary targeting resumes outside the court. See the [combat boundary](../design/practice-arenas.md#who-can-fight).

[Open combat](../design/open-combat.md) · [Duel rules](DD-058-duels.md)

## Implementation

[Combat](../../src/core/sim.js) · [Target eligibility](../../src/core/open-combat.js) · [Panel](../../src/client/arena-ui.js) · [Input](../../src/server/realm-input.js)

## Verification

[Steps](../../tests/open-combat-steps.js) · [Rules](../../tests/open-combat.test.js) · [WebSocket](../../tests/open-combat-network.test.js)
