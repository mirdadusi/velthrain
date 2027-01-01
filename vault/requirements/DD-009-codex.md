---
id: DD-009
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Study attacks safely

Use **Menu → Combat Codex** or **World Hunts → Combat Codex**. Five entries pair original portrait art with rotatable 3D demonstrations. An enemy releases at the windup defined by the combat simulation. Both mage gestures use the world renderer’s timing. Half speed applies only to the demonstration. No codex page sends a cast, sets a cooldown or awards equipment.

## Acceptance criteria

```gherkin
Scenario: Learn the knight's timing
  Given two independent Ash Knight studies
  When one plays at half speed for twice as long
  Then both swords reach the same point in the windup
```

## Decisions

The [Spellbook and Codex](../guide/visual-motion.md#a-spell-you-can-tune-now) have distinct roles. A player can choose a colour and effect style for each spell in the Spellbook. A personal Codex replay can study any of the five gestures without saving an action. See [preview ownership](../design/visual-authoring.md#who-can-save-a-change).

[Shared rig](../design/ADR-002-rigs.md) · [Provenance](../../ARTWORK.md)

## Implementation

[Spellbook choices](../../src/client/expansion.js) · [Study controls](../../src/client/codex/study-controls.js) · [World effects](../../src/render/spells/spell-effects.js)

[Combat Codex](../../src/client/codex/field-codex.js) · [Portrait renderer](../../src/render/conversation.js) · [Spell gestures](../../src/core/spell-duration.js) · [Guard](../../src/render/actors/guard.js)

## Verification

[DD-020](DD-020-combat-detail.md) supplies the two executable personal-study examples with [the existing rehearsal steps](../../tests/shores-steps.js). They cover equipped gear and clock isolation. Use [the visual comparison](../guide/visual-motion.md#a-spell-you-can-tune-now) to check the world effects separately.

[Timing](../../tests/codex.test.js) · [Desktop and touch](../../tests/codex-browser.mjs) · [Appearance](../../tests/sculpt.test.js) · [Release record](../evidence/drowned-horizon.md)
