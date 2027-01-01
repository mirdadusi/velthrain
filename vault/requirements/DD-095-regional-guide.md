---
id: DD-095
type: requirement
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Plan regional encounters from the journal and map

Open **H** or tap the clock in English or Czech. Read the nine scheduled hunts beyond the Vale, their lands, levels and world times. Distinguish an upcoming hunt from an open window, a victory and a change of destination. Keep the three Vale scroll controls and the public last-ward warning. No scroll or rest control starts a regional hunt.

Use **M** or the minimap on the road to find the local hunt and patrol forks. Warn travellers which route stays clear. In each tomb show how to wake its guardian, progress and the wait after victory. Keep the existing guide to the rear camp. Show time from the simulation even when an online panel stays open. Inspection alone cannot issue movement, change quests or spend items.

Compare [walking time and the deadline](../design/regional-guide.md#planning-an-approach) in the journal and on the local map. Give an advance reminder in the relevant land. When the walk leaves little time for a fight, show the next opening in that same land. A saved hunt on the previous fork keeps its marker and guide until the attempt ends.

## Acceptance criteria

```gherkin
Scenario: Plan the next hunt without travelling
  Given a fresh public journal at Sanctuary
  When the first regional hunt opens at noon
  Then all nine lands have times and only the three Vale bosses have scroll controls

Scenario: Plan for a tight approach
  Given a mage at the western Eirn gate with one minute left
  When the mage compares the local chart with the journal
  Then both show the guided walk and the next Eirn opening alongside the deadline

Scenario: Leave in time to assemble
  Given a party preparing on the road to the Lethra hunt
  When they wait at the gate through the advance reminder
  Then a single local message gives the walk estimate and the countdown

Scenario: A rescue walk loses its saved fight
  Given a guide already walking to a restored southern fork
  When that attempt retires during the walk
  Then the old walk stops with directions to reopen the map and the new approach needs no interaction key

Scenario: Follow the right road
  Given a traveller beside each western march gate
  When the traveller reads the encounter guides on the local charts
  Then every land identifies patrols and only lands beyond the Vale offer the regional walk

Scenario: Learn the rear chamber rule
  Given a visitor in each of the twenty crypts
  When each visitor opens the local map before fighting
  Then each map pairs the inner tomb route with a guardian and five intact seals
```

## Decisions

[Regional guidance](../design/regional-guide.md) · [Atlas authority](../design/world-atlas.md)

## Implementation

[Journal](../../src/client/chronicle.js) · [Calendar and status](../../src/client/regional-guide.js) · [Layout](../../src/client/chronicle.css) · [Roads](../../src/client/marches.js) · [Tombs](../../src/client/boroughs.js) · [Chart](../../src/client/chart.js) · [Combat display](../../src/main.js) · [English](../../src/i18n/en/world.json) · [Czech](../../src/i18n/cs/world.json)

## Verification

[Scenarios](../../tests/regional-guide-steps.js) · [Route and calendar tests](../../tests/regional-guide.test.js) · [Desktop and touch journey](../../tests/regional-browser.mjs) · [Local results](../evidence/world-0430.md)

[Approach and upgrade results](../evidence/hunts-0440.md#gate-approaches-in-the-implementation)
