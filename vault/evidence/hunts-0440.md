---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Regional hunt markers · local visual checks

[DD-092](../requirements/DD-092-regional-hunts.md) · [DD-095](../requirements/DD-095-regional-guide.md) · [Hunt design](../design/regional-hunts.md) · [Journal design](../design/regional-guide.md)

The [regional hunt tests](../../tests/regional-hunts.test.js) and [guide tests](../../tests/regional-guide.test.js) passed for the local revision with nine middle clearings and a legacy fork path. The sampled nearest trading road was 85.6 m from a clearing. A restored active 0.43 encounter kept its previous location and guards until retirement. The journal and walking target changed together on expiry. An idle world could not select the old route by setting a calendar flag. The [network replay](../../tests/regional-network.test.js) covered three attackers, a distant witness and restart.

For visual review compare a future appointment, an active hunt and the first update after retirement. Check the [two gate estimates](../../src/client/regional-guide.js), destination, selected marker, boss accent, labels and camera framing together. The normal and restored routes have different travel estimates. Test both languages and a narrow display. The simulations do not establish legibility, actual human walking times or hosted latency.

29 December 2026 · [Visual audit](../design/visual-authoring.md#what-was-checked) of a local 0.44.0 working copy based on `b884343`. Run `node --test tests/regional-hunts.test.js tests/regional-guide.test.js tests/regional-network.test.js` to repeat these checks. This record covers the isolated Node run only.

## Gate approaches in the implementation

These are separate local development checks on 0.44.0. In [0.43](world-scale-0430.md), a mage leaving any western gate at opening would miss the whole 240 s window. The [first failing walk](../../tests/regional-steps.js) took 300.1 s in Eirn. The old fork also started another attempt after abandonment, and the [journal examples](../../tests/regional-guide-steps.js) lacked the walk estimate, return and reminder.

The [new sites](../../src/core/regional-hunts.js) keep the same nine-slot rotation and one victory per window. Coordinates are relative to the land centre. Times are seconds. The guide starts at the gate at opening, uses normal collision and steering every 100 ms and stops within 16 m of the marker. Remaining time assumes the slower walk and no interruptions.

| Land | X, Z | West | East | Time left |
| --- | ---: | ---: | ---: | ---: |
| Eirn | 81, 254 | 150.5 | 149.6 | 89.5 |
| Orsava | 0, −62 | 149.0 | 155.3 | 84.7 |
| Norrveil | 0, −57 | 149.9 | 163.4 | 76.6 |
| Selka | −63, −196 | 146.9 | 151.3 | 88.7 |
| Dhoram | −36, 129 | 148.0 | 150.9 | 89.1 |
| Lethra | −9, −32 | 146.2 | 147.6 | 92.4 |
| Avara | 0, 65 | 159.9 | 140.9 | 80.1 |
| Mireth | −54, −27 | 138.5 | 162.3 | 77.7 |
| Othrys | 90, −257 | 162.0 | 155.6 | 78.0 |

The local estimate uses the guide's route length to its stop, normal speed of 5.8 m/s and 45 ms per intermediate turn. Round up to seconds. It matched every rounded gate walk. The journal stores those gate estimates so inspecting another land never loads it. All 56 uninterrupted approaches from outer villages took 245.1–710.1 s. The local estimates were within one second in this simulation. A reminder on the same road allows the walk plus 60 s to assemble. Outside combat and menus the client checks about every five world seconds during the last 20 minutes before opening. It suppresses repeats for that slot in local memory. Reloading the client can show a reminder again.

## Combat and clearance

The [regional sweep](../../tests/regional-hunts.test.js) opened all 90 levels in both solo and public play. All nine clearings passed 16 radial checks of 18 m each. The nearest trading road was 85.6 m away. Every post passed the 95 m checks for villages, camps, gates and practice centres and the 90 m check for patrol centres. In a separate staged, protected trial at each site, both flanks moved and attacked. The bosses and archer guards fired shots. All sampled actors stayed within 18 m and their projectiles within 38 m of the centre during these eight-second trials. Abandonment left no guards or owned shots.

Each first opening also ran with a full-health opponent and same-level, equipped automated mages using normal spell costs and cooldowns. Nine solo fights from 10 m took 9.75–13.50 s. Nine three-mage public fights from both guided endpoints took 7.25–8.80 s. Each party staged at the slower arrival time, assuming coordinated departures. Each participant survived and earned one kill. These times exclude the initial 250 ms activation step. They do not measure encounters or pauses during the walk, equipment acquisition, human reaction time or competition for the single victory.

## Compatibility

The [upgrade drill](../../tests/regional-upgrade.mjs) used a read-only local copy of 0.43.0 to write synthetic checkpoints in memory for all nine sites in solo, invitation and public modes. All 27 cases preserved the original home, wounded boss, guards, recorded damage and any in-flight guard shots. Reloaded public fights required three fresh hits from different contributors. Each checkpoint was also resumed in 0.43 as a control with the same staged last ward. Kill counts, XP, gold and scroll receipts matched. Neither version's claimed save allowed a second payment at either home. Expiry removed the old encounter without rolling loot.

The public calendar sends an optional land number only for a restored fight at the old fork. Six continuing-view cases covered packed and ordinary frames after victory, expiry and abandonment. Each sent one null to clear the old marker. No later delta or new baseline contained the field. The independent [four-account loopback check](../../tests/regional-network.test.js) exercised two restarts, including a distant witness. A rollback to 0.43 requires the matching earlier host and checkpoint with later accepted changes reconciled.

## Reproduce the development checks

```sh
node --test --test-name-pattern='DD-09[25]' tests/behaviour.test.js
node --test tests/regional*.test.js tests/languages.test.js tests/raid-party.test.js tests/hunt-guards.test.js tests/road-patrols.test.js
node tests/regional-upgrade.mjs "$LOCAL_043_SOURCE"
node tests/regional-browser.mjs
```

The first selection passed 14 examples and the second passed 54 tests. Set `LOCAL_043_SOURCE` to a trusted local 0.43 source directory before the drill. The [browser journey](../../tests/regional-browser.mjs) ran against an initial local production preview using Chromium with English desktop and Czech touch emulation. Both passed the fresh timetable, advance notice, tight approach, old fork, guided new hunt, reload, patrol and tomb steps. This preceded the final copy, turn allowance and stale walk adjustments. The last executable example covers cancellation of a pending rescue walk when the restored attempt ends, and the timing and spacing hint when already in range. The [camera check](../../tests/regional-guide.test.js) sampled 108 terrain sight lines across both arrivals, two pitches and three aspect ratios. It does not assess foliage, text contrast or comfort.

## Tester route

1. Press **H** or tap the clock. In Czech open **Devět zemí · Časy a stezky**. Compare the west and east estimates for Eirn with the time to noon. On its road check for a reminder before opening. Try a mainland outer village early enough to meet the party.
2. Press **M** or tap the minimap. Choose **Regional hunt** or **Lov v regionech**. Follow the route to the clearing. With one minute left at the western Eirn gate, both panels should show a walk of about 2:31 and the next Eirn opening on day four at noon.
3. Meet from both gates. Stay within 32 m with everyone over 5 m from the marker. Observe the camera and both flanks. In public, have two attackers try the last ward, then bring in a third living attacker. Confirm one victory and no separate guard reward. Only use isolated test accounts.
4. On an isolated copy of an active 0.43 fight, compare the southern fork before and after reload. Leave the 48 m area together. Check the marker and start a fresh guide to the clearing. Compare both languages and orientations on an actual tablet and phone. Physical-device checks, human timing and live-host behaviour remain open.
