---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Walking between late world updates

[DD-070](../requirements/DD-070-responsiveness.md) covers the local walking pose. The [predictor](../../src/client/prediction.js) owns this pose for one connection. A stretch of late packets can leave the display running smoothly while walking comes to a stop. A healthy link should still respond immediately to fresh input.

## Desired result

When a player continues to hold a confirmed direction, ease the displayed walk through a 330 or 450 ms gap. Spend at most 300 ms of travel over 600 ms of silence. Hold at the boundary during a longer interruption. The [server](../../src/server/realm-input.js) still expires each command after 300 ms. A stale input cannot renew itself. Respect obstacles, release, reversal and explicit save pauses. Only the server determines where the player is and what a spell hits.

Compare isolated late packets and ordered catch-up bursts in the [walking tests](../../tests/responsiveness.test.js). Include a gap of 1,104 ms with no new state. The prediction limit can still interrupt visible movement. Inspect [the optional report](../guide/diagnostic-reports.md#walking-and-world-updates) separately from the rendered frame intervals.

## Two clocks, one travel budget

The client uses local monotonic milliseconds for receipt and input times. It calculates speed from the interval between consecutive server world clocks in seconds. Neither calculation requires the device clock to agree with the host's clock.

1. Compare one confirmed server displacement with the acknowledged stick direction and the [terrain speed limit](../../src/expeditions/expedition-state.js). Accept a forward, aligned step spanning at most 100 ms of world time. The [public stream](../../src/server/realm-stream.js) rounds positions to millimetres. Allow two millimetres for rounding at both ends of a step.
2. Begin replay from the earlier of the oldest queued input and the latest receipt minus estimated lead. If more than 120 ms of replay is outstanding at receipt or the previous step did not qualify, retain the original 300 ms limit.
3. Keep the first 150 ms of qualifying replay at normal speed. Call its end `A` and the receipt time plus 600 ms `B`. After `A`, use `u = clamp((t - A) / (B - A), 0, 1)`. The displayed travel time past `A` is `150 × (1 − (1 − u)²)` milliseconds. This slows the approach to the boundary. With no lead, 300 ms of silence uses about 233 ms of travel. At 600 ms the entire 300 ms travel budget is spent.
4. Map the frame, each change of direction and each command expiry through the same clock. A release therefore stops the projected walk immediately. Each stick sample still expires 300 real milliseconds after it was sent. The [collision solver](../../src/core/sim.js) advances in steps of at most 25 ms. Acknowledged jumps retain their original clock.

This trades some apparent speed during jitter for a shorter stationary interval. It does not conceal a prolonged outage. The client never commits a predicted position. Spell confirmations, interactions and world state continue to use server data.

## Catch-up after a gap

The existing [short correction](sustained-play.md#walking-through-delayed-updates) handles offsets below one metre. A queue of small forward steps can exceed that threshold in a single frame. When two consecutive confirmed straight steps arrive less than 40 ms apart, allow the displayed mage to trail the projection. Require the current input and trailing offset to remain aligned. Keep at most 300 ms of local terrain speed, up to 1.74 m on dry ground, and settle the offset over 200 ms. Each subsequent aligned state may carry the remaining correction. A larger backlog can still produce an immediate forward adjustment.

Ordinary large corrections, direction changes and transfers never qualify for this additional smoothing. The existing collision check limits the blended endpoint to walkable ground. An [explicit save pause](sustained-play.md#resuming-after-a-save) clears the prediction history and holds the last drawn pose until authoritative play resumes. A new connection gets a fresh predictor.

The input session exposes a boolean after a frame reaches its projection boundary with a live direction and nonzero replay displacement. The diagnostic can count a gap that includes such a frame. A stationary character, expired stick or save pause alone cannot set this flag. The flag cannot establish how long a player noticed a pause.

## Measured example

On 28 December 2026 the new delayed-walk, hold and reversal examples failed on the previous predictor. A separate diagonal case exposed millimetre rounding. After the changes, all 17 [responsiveness tests](../../tests/responsiveness.test.js) passed. Run `node --test tests/responsiveness.test.js` from the game checkout.

For comparison run the same `delayedWalk` fixture with the predictor from `b93078a` and the updated predictor. Start at (−5, 6), hold east, delay the first packet after 300 ms and continue sampling the direction every 33 ms. Combine 50 and 100 ms host update intervals with 0, 5 and 25 ms between queued receipts. Sample the display every 10 ms and count successive changes smaller than one micrometre. Each row covers all six combinations on open ground.

| Receipt gap | Previous stationary samples | Updated stationary samples | Previous largest single step | Updated largest single step |
|---|---:|---:|---:|---:|
| 330 ms | 3 | 0 | 0.109 m | 0.136 m |
| 450 ms | 14–15 | 0 | 1.149 m | 0.174 m |
| 600 ms | 29–31 | 0 | 1.450 m | 0.327 m |
| 1,104 ms | 80–83 | 50 | 4.728 m | 3.414 m |

Neither version reversed on this route. The shortest delay shows a slightly larger recovery step. In the longest interruption a 504 ms hold remains possible, and receiving the entire backlog at once can cause a visible correction. This is a deterministic replay. Physical devices, real network conditions and different terrain need separate checks. To roll back, restore the previous client and its matching report validator. No saved position or command format requires migration.
