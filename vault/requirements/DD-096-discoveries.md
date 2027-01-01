---
id: DD-096
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Find the lost waymarks

Give each mainland province four distinct wilderness landmarks beyond its ordinary routes. A player can choose one from the local map, recognise it in the landscape and recover a short piece of local history. Keep island scale, towns, trade, collision, bosses and campaign progression intact. A visit belongs to this browser's exploration journal and confers no currency, item, experience or power.

## Acceptance criteria

```gherkin
Scenario: Choose an unmarked corner from the province map
  Given a reader in each of the ten marches
  When each reader inspects the wilderness guides
  Then each mainland offers four named routes and neither island offers one

Scenario: Remember a story after leaving
  Given a living mage outside the ruined watchtower
  When the mage approaches within eight metres and returns after a reload
  Then the local journal remembers the story once without changing the saved mage

Scenario: Trace the whole mainland
  Given an empty exploration journal on a device with storage blocked
  When the explorer visits one place per province and then all thirty-two
  Then the three achievements unlock in order and last for this session
```

## Decisions

[Landmarks and local ownership](../design/discoveries.md) · [Mainland scale](DD-090-scale.md)

## Implementation

[Sites](../../src/world/discoveries.js) · [Book and map routes](../../src/client/discoveries.js) · [Nearby scenery](../../src/render/world/discoveries.js)

## Verification

[Steps](../../tests/discovery-steps.js) · [Routes, storage and art](../../tests/discoveries.test.js) · [Browser check](../../tests/discovery-browser.mjs) · [Measurements](../evidence/discoveries-0440.md)
