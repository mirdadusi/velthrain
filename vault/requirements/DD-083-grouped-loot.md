---
id: DD-083
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Hunt with independent loot groups and Dwarf salvage

On defeat, roll each standard group separately for each eligible mage. Select exactly one item from every successful throw. Use one million points per roll and keep each group's shares equal to one million in total. Extra throws preserve the base chance. Scale only the final partial throw by the fraction left over.

Use the highest individual damage total to set the level penalty for everyone. Allow eight levels of advantage against ordinary foes and two against bosses. A gap of twenty against ordinary foes or fourteen against a boss stops standard loot. Keep quest progression, XP and guaranteed story awards independent.

A Dwarf can mark one nearby foe with Spoil. Success depends on skill and level difference. At defeat make a separate extraction check using the Dwarf's level. Only the owner can Sweep the result, once and before its deadline.

A public hunting-ground kill requires a living mage within 25 m who damaged that exact monster or has a successful unexpired Spoil mark on it. A bystander at a waystone, a dead contributor and a mage with an expired mark receive no XP, quest progress, gold or items. Solo and invitation parties retain their proximity rules.

Use these contributor rules for [regional and rear tomb bosses](DD-092-regional-hunts.md). Exclude their resettable guards from rewards and Spoil.

[Road patrols](DD-094-road-patrols.md) award ordinary personal drops. Apply the hunting-ground participation check to each scout separately.

## Acceptance criteria

```gherkin
Scenario: Fractional throws preserve group odds
  Given a group with a forty percent chance at two and a half times the rate
  When all three throws reach the last winning point for a full throw
  Then only the two full throws produce items

Scenario: Carry a Dwarf through an ordinary hunt
  Given a Dwarf who marked a foe before a much stronger ally dealt most damage
  When the Dwarf finishes the foe and sweeps twice
  Then the party receives no standard loot and the Dwarf collects one extraction
```

## Decisions

[Chance tables, combat credit and Sweep](../design/grouped-loot.md)

## Implementation

[Rolls and Spoil](../../src/core/grouped-loot.js) · [Inventory and salvage](../../src/core/rewards.js) · [Simulation](../../src/core/sim.js) · [Host configuration](../../src/rooms.js) · [Player controls and odds](../../src/client/hunting-guide.js)

## Verification

[Scenario steps](../../tests/grouped-loot-steps.js) · [Probability, combat and checkpoint tests](../../tests/grouped-loot.test.js) · [Prior reward checks](../../tests/rewards.test.js) · [Public and private socket tests](../../tests/commons.test.js) · [Input and journal tests](../../tests/hunting-ui.test.js)

[Hunt journal and timing prompts](../../src/client/hunting-guide.js) · [Overlapping dungeon exits](../../tests/hunting-ui.test.js) · [Keyboard and touch](../../tests/hunting-browser.mjs)
