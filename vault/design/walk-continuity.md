---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Walking between late world updates

[DD-070](../requirements/DD-070-responsiveness.md) covers the local walking pose. The [predictor](../../src/client/prediction.js) owns this pose for one connection. A stretch of late packets can leave the display running smoothly while walking comes to a stop. A healthy link should still respond immediately to fresh input.

## Desired result

When a player continues to hold a confirmed direction, ease the displayed walk through a 330 or 450 ms gap. Spend at most 300 ms of travel over up to 1,200 ms of silence. Hold at the boundary during a longer interruption. The [server](../../src/server/realm-input.js) still expires each command after 300 ms. A stale input cannot renew itself. Respect obstacles, release, reversal and explicit save pauses. Only the server determines where the player is and what a spell hits.

Compare isolated late packets and ordered catch-up bursts in the [walking tests](../../tests/responsiveness.test.js). Include gaps of 1,104, 1,168 and 1,300 ms with no new state. The prediction limit can still interrupt visible movement. Inspect [the optional report](../guide/diagnostic-reports.md#walking-and-world-updates) separately from the rendered frame intervals.

## Two clocks, one travel budget

The client uses local monotonic milliseconds for receipt and input times. It calculates speed from the interval between consecutive server world clocks in seconds. Neither calculation requires the device clock to agree with the host's clock.

1. Compare one confirmed server displacement with the acknowledged stick direction and the [terrain speed limit](../../src/expeditions/expedition-state.js). Accept a forward, aligned step spanning at most 100 ms of world time. The [public stream](../../src/server/realm-stream.js) rounds positions to millimetres. Allow two millimetres for rounding at both ends of a step.
2. Begin replay from the earlier of the oldest queued input and the latest receipt minus estimated lead. If more than 120 ms of replay is outstanding at receipt or the previous step did not qualify, retain the original 300 ms limit.
3. Keep the first 150 ms of qualifying replay immediate. For replay time `r` between 150 and 300 ms from the start, spend `300 − 150 × ((600 − r) / 450)²` ms of travel. At 300 ms, 66⅔ ms remain and the speed is 4/9 of the original. Ease linearly down to a crawl over 100 ms. For the remaining interval, hold the slow speed until 1,200 ms after receipt. The final speed fraction is `(400 / 9) / (850 + outstandingMs)`. The integral of the ramp and crawl spends exactly the remaining travel.
4. Map the frame, each change of direction and each command expiry through the same clock. A release therefore stops the projected walk immediately. Each stick sample still expires 300 real milliseconds after it was sent. The [collision solver](../../src/core/sim.js) advances in steps of at most 25 ms. Acknowledged jumps retain their original clock.

This trades some apparent speed during jitter for a shorter stationary interval. It does not conceal a prolonged outage. The client never commits a predicted position. Spell confirmations, interactions and world state continue to use server data.

## Rapid steering

The [input filter](../../src/net/control-channel.js) can send every sharp turn at 30 Hz. A full 1,200 ms interval needs 36 samples at that rate, plus any unacknowledged commands at receipt. Evicting a turn before the next state can incorrectly replay the preceding direction over its time slot. Keep up to 64 samples on the local connection. At overflow preserve the last projection until the next authoritative state while retaining the newest commands for reconciliation. A release must clear the hold indicator. Keep the existing travel budget, command expiry, sequence numbers and collision tests.

## Catch-up after a gap

The existing [short correction](sustained-play.md#walking-through-delayed-updates) handles offsets below one metre. A queue of small forward steps can exceed that threshold in a single frame. When two consecutive confirmed straight steps arrive less than 40 ms apart, allow the displayed mage to trail the projection. Require the current input and trailing offset to remain aligned. Normally keep at most 300 ms of local terrain speed, up to 1.74 m on dry ground, and settle the offset over 200 ms. The [confirmed burst exception](#confirmed-burst-recovery) requires a delayed, actively renewed walk. Each subsequent aligned state may carry the remaining correction. A larger backlog can still produce an immediate forward adjustment.

Ordinary large corrections, direction changes and transfers never qualify for this additional smoothing. The existing collision check limits the blended endpoint to walkable ground. An [explicit save pause](sustained-play.md#resuming-after-a-save) clears the prediction history and holds the last drawn pose until authoritative play resumes. A new connection gets a fresh predictor.

The input session exposes a boolean after a frame reaches its projection boundary with a live direction and nonzero replay displacement. The diagnostic can count a gap that includes such a frame. A stationary character, expired stick or save pause alone cannot set this flag. The flag cannot establish how long a player noticed a pause.

## Confirmed burst recovery

After 600 ms of silence during a confirmed, actively renewed walk, allow a short trailing offset for already confirmed straight steps arriving in a burst. Require two aligned steps and a gap below 16 ms between successive arrivals before enlarging the ordinary trailing allowance. Slower sequences still use the original 40 ms burst test and 300 ms distance cap. Once the offset fits that ordinary cap, use ordinary easing again. Use one fixed 250 ms deadline from the first returning state. Limit the visual lag to one second of terrain speed. Keep the normal cap for other corrections. Never issue movement, change the input lease or move the server character. Release and direction changes discard the extra offset. Jumps, combat, duels and siege participation exclude it. Keep the existing walkable endpoint check, hard transfer and save-pause handling. Very long outages can still jump, as can an interruption that requires immediate resynchronization. [DD-070](../requirements/DD-070-responsiveness.md) covers the exception.

## Timer delays and visible movement

The [page](../../src/main.js) retains one time for the last control poll. The normal timer runs at 30 Hz. If 50 ms have passed since a poll, a visible online gameplay frame may sample current controls once. Use the existing socket, save-pause, queue and [input filter](../../src/net/control-channel.js) checks. A steady direction still needs 160 ms between renewals. Never replay missed timer callbacks. Hiding the page clears controls. A blocked main thread cannot run either path.

[Animation](../../src/render/presentation.js) treats a predicted speed above 0.06 m/s as motion even on a high-refresh display. Keep the existing 8 mm displacement test on other actors and the three-metre transfer cutoff. The report counts a hold at the actual limit, independently of burst recovery eligibility at 600 ms. See [Phase 17](../evidence/phase-17.md) for the comparison and remaining slow movement.

## Historical 600 ms example

On 28 December 2026 the new delayed-walk, hold and reversal examples failed on the previous predictor. A separate diagonal case exposed millimetre rounding. After the changes, all 17 [responsiveness tests](../../tests/responsiveness.test.js) passed. Run `node --test tests/responsiveness.test.js` from the game checkout.

For comparison run the same `delayedWalk` fixture with the predictor from `b93078a` and the updated predictor. Start at (−5, 6), hold east, delay the first packet after 300 ms and continue sampling the direction every 33 ms. Combine 50 and 100 ms host update intervals with 0, 5 and 25 ms between queued receipts. Sample the display every 10 ms and count successive changes smaller than one micrometre. Each row covers all six combinations on open ground.

| Receipt gap | Previous stationary samples | Updated stationary samples | Previous largest single step | Updated largest single step |
|---|---:|---:|---:|---:|
| 330 ms | 3 | 0 | 0.109 m | 0.136 m |
| 450 ms | 14–15 | 0 | 1.149 m | 0.174 m |
| 600 ms | 29–31 | 0 | 1.450 m | 0.327 m |
| 1,104 ms | 80–83 | 50 | 4.728 m | 3.414 m |

Neither version reversed on this route. The shortest delay shows a slightly larger recovery step. In the longest interruption a 504 ms hold remains possible, and receiving the entire backlog at once can cause a visible correction. This is a deterministic replay. Physical devices, real network conditions and different terrain need separate checks. To roll back, restore the previous client and its matching report validator. No saved position or command format requires migration.
