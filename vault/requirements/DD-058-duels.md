---
id: DD-058
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Issue formal challenges and train in the Cinder Ring

A formal challenge requires acceptance. Its spells cannot hit a bystander. Finishing a field duel carries a temporary cost across all mages of the winning account. [Open combat](DD-084-open-combat.md) uses direct targeting outside the ring. It cannot interrupt an accepted duel.

## Acceptance criteria

```gherkin
Scenario: Practice
  Given two mages training in the ring
  When the second accepts and the first lands the last blow
  Then both return to their original health with no mark or reward

Scenario: Field victory
  Given two mages challenging each other outside the ring
  When the second accepts and the first lands the last blow
  Then only the winner receives a two-minute mark
```

## Decisions

[DD-091](DD-091-practice.md) extends practice to the ten marches. Keep the original Cinder map and return control usable. Concurrent pairs start at distinct positions and cannot strike one another. See the [outdoor design](../design/practice-arenas.md).

[Implementation guide](../guide/cinder-ring.md)

## Implementation

[core/arena.js](../../src/core/arena.js) · [world/arena.js](../../src/world/arena.js) · [client/arena-ui.js](../../src/client/arena-ui.js) · [render/cinder-ring.js](../../src/render/cinder-ring.js)

## Verification

[Steps](../../tests/ring-steps.js) · [arena.test.js](../../tests/arena.test.js) · [arena-network.test.js](../../tests/arena-network.test.js) · [ring-browser.mjs](../../tests/ring-browser.mjs) · [Measurements](../evidence/cinder-ring.md)
