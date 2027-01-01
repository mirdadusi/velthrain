---
id: DD-094
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Watch patrols from a safe trading road

From every central road and mainland village circuit, see a wraith and a knight walking together on selected hunting trails. Show travellers the branches to take on the local map. A mage can step off the road and fight either scout. Keep the trade route, gates and practice courts out of reach, even when another visitor pulls an enemy. Leave the existing campaign, numbered hunting formations and quest conditions intact.

## Acceptance criteria

```gherkin
Scenario: Pass an active patrol
  Given two traders at the first junction towards Rowan End
  When they watch the trail to Harrow Dell for twenty seconds
  Then one shared pair walks towards the traders and back without attacking

Scenario: Approach a patrol off the trade route
  Given two traders at the first junction towards Rowan End
  When one steps up the trail and draws the scouts into melee
  Then the fighter takes damage and the trader on the road is unharmed

Scenario: Decide whether to turn on a long guided walk
  Given a trader walking from Briarwatch to Millcross
  When the guide passes each of the three hunting forks
  Then the trader sees the Barrows, patrol and Pasture turns in order with road distances

Scenario: See warning signs while the road is quiet
  Given a view of the road from Briarwatch to Millcross
  When the traveller visits the three forks without any living scouts
  Then a broken cart, crossed blades and a cairn mark the three trails and disappear back in town
```

All ten lands have four central patrols apiece. Each of the eight mainland circuits adds eight. Use a single world population and fixed local levels in solo, invitation and public play. Wake the pair at 36 m, release abandoned survivors beyond 48 m, and retain wounds while a living visitor stays. Share the [hunting](DD-082-hunting.md) cooldown and refill protection. Release is never a defeat. Restore active patrols and dead members' waits after restart. An old world starts with every patrol slot available.

Whether playing on the original or [shorter public stream](DD-008-delivery.md), see the same pair on every step, including reversals, combat, removal and reconnect. Keep the road clearances and movement speed unchanged.

On all 64 outer legs give travellers three recognisable places to turn. Mark a hunt at the first and third forks and a possible patrol on the middle branch. Mark the existing patrol trail at each of the 40 central junctions. While following a guide on these roads, name the next marked turn and show whole metres along the planned walk in English or Czech. Clear the cue on cancellation, rerouting and departure. Keep Stop walking available on desktop and touch. A sign never promises a live enemy or changes the guide's destination. No extra enemy, obstruction, event, saved flag or network traffic belongs to these signs.

## Decisions

[Routes, safe distances and lifecycle](../design/road-patrols.md) · [Central roads](../design/marches.md) · [Island exceptions](../design/mainland-scale.md)

## Implementation

[Patrol register](../../src/world/road-patrols.js) · [Local activation and slots](../../src/core/hordes.js) · [Combat and movement](../../src/core/sim.js)

[Road junctions](../../src/world/road-forks.js) · [Walking cue](../../src/client/fork-guide.js) · [Trail signs](../../src/render/world/fork-art.js)

## Verification

[Steps](../../tests/road-patrol-steps.js) · [Route and persistence checks](../../tests/road-patrols.test.js) · [Opening spell audit](../../tests/monster-coverage.test.js) · [Milestone evidence](../evidence/world-0430.md)

[Turn examples](../../tests/fork-steps.js) · [Road checks](../../tests/road-forks.test.js) · [Desktop and touch](../../tests/forks-browser.mjs) · [Road evidence](../evidence/forks-0440.md)
