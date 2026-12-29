---
id: DD-087
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Peaceful creatures

A peaceful creature ignores proximity, including another monster starting a fight. Only a successful damaging hit may provoke it. It retaliates against attackers, disengages beyond its leash and needs a new hit to fight again. A previous attacker who has withdrawn remains safe when another mage starts a new fight. Keep aggressive enemies in the same hunting party and communicate the difference before a cast.

## Acceptance criteria

```gherkin
Scenario: Walk past an undisturbed knight
  Given a mage approaching the north pack at Cindermead
  When the mage steps within striking distance without casting
  Then the vanguard pursues and the second knight waits
```

## Decisions

[Design](../design/districts.md#disposition)

## Implementation

[AI](../../src/core/sim.js)

## Verification

[Steps](../../tests/district-steps.js) · [Regression tests](../../tests/districts.test.js)
