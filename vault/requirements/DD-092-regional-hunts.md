---
id: DD-092
type: requirement
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Hunt a returning boss from either gate

Give each land beyond the Vale one advertised hunt per three world days. Open consecutive four-minute windows in an interleaved order. Cover every level 11–100 over ten circuits without scaling to a visitor or journey. A traveller on the trading road, at a gate or practising at court stays clear. Keep the three Vale hunts, their own calendar, scrolls and quest marks.

Use the [clearings near the middle villages](../design/regional-hunts.md#approaches) for new attempts. From either gate the ordinary guide leaving at opening must reach the 16 m approach with at least 75 seconds to spare in an uninterrupted walk. The first party still has a chance to win before the next arrives. Keep a saved 0.43 fight on its original fork until victory, abandonment or expiry. Retain the single claim for the whole window across both locations and reloads.

## Acceptance criteria

```gherkin
Scenario: The first regional window
  Given two living visitors near the middle village of Eirn before noon
  When the first world clock reaches noon
  Then they meet one level seventeen Mire Queen in Eirn while Ashwing remains in the Vale

Scenario: Both gates can reach the same clearing
  Given a guide at each gate of the nine scheduled lands
  When each guide walks at ordinary speed from the opening bell
  Then all eighteen reach the approach with at least seventy five seconds left

Scenario: A living hunt from the old road
  Given a wounded queen saved at the old Eirn fork
  When the saved party resumes there and then abandons the fight
  Then only the new clearing can start another attempt in that window

Scenario: An unfinished hunt closes
  Given the wounded regional queen has summoned two guards
  When the world clock reaches the next regional window
  Then queen and guards leave without rewards or shots and the empty road stays quiet

Scenario: Public victory survives a reload
  Given three attackers and a spectator facing the last regional ward
  When two strike and the third joins them before a checkpoint
  Then the third can finish once and neither the witness nor the reloaded slot pays again

Scenario: Two encounters cannot share an owner
  Given the Vale and Eirn both have a living boss
  When their saved combat identities collide
  Then the loader refuses the ambiguous save and accepts the original

Scenario: Recognize the returning opponent
  Given the same three opponents can appear on nine regional trails
  When the renderer chooses their armour
  Then each wears the matching Vale regalia without becoming a scroll destination

Scenario: A damaged checkpoint places a guard in another land
  Given the wounded regional queen has summoned two guards
  When the saved archer firing at the party is misplaced in the Vale
  Then recovery removes that archer and its arrow but preserves the other flank
```

A living visitor within 32 m wakes one boss if nobody living is within 5 m of its home. Retain the fight through 48 m. Reset when the last living visitor leaves the radius. Preserve a surviving encounter within the same window on restore. Ignore missed windows. At expiry cancel hostile projectiles before further impacts. The host owns the clock, damage ledger, public ward and victory. Public rewards require living participation. Apply the same cleanup and reward rules to rear guardians. Summons never pay separately in these two encounters.

## Decisions

[Regional timing, ownership and level coverage](../design/regional-hunts.md) · [Public ward](../design/raid-parties.md) · [Rolls](../design/grouped-loot.md)

## Implementation

[Rotation](../../src/core/regional-hunts.js) · [Host and solo simulation](../../src/core/sim.js) · [Ownership](../../src/core/almanac.js) · [Public visibility](../../src/server/realm-stream.js) · [Outfit selection](../../src/render/actors/expedition-cast.js) · [Framing](../../src/render/view.js)

## Verification

[Steps](../../tests/regional-steps.js) · [Regional sweep](../../tests/regional-hunts.test.js) · [Local evidence](../evidence/world-0430.md)

[Checkpoint comparison](../../tests/regional-upgrade.mjs) · [Approach and upgrade results](../evidence/hunts-0440.md#gate-approaches-in-the-implementation)
