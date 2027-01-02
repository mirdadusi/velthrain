---
type: decision
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Measuring state delivery

The [delivery requirement](../requirements/DD-008-delivery.md) and [walking requirement](../requirements/DD-070-responsiveness.md) cover two different clocks. A browser can render smoothly for a second while waiting for the next authoritative position. Use elapsed intervals from each side of the connection. Subtracting a host timestamp from a browser timestamp would require synchronized clocks and still mix several sources of delay.

## Follow one packet

The [room loop](../../src/rooms.js) measures input and simulation work, then holds any reward behind the [publication boundary](progress-commit.md). The broadcast prepares each recipient's view in turn. Immediately before enqueueing a state, the [gateway](../../src/server/delivery-gateway.js) measures that socket's queue and prepares an optional top-level `dt` array. The [envelope](../../src/server/realm-input.js) adds the timing and acknowledgement in one pass. Neither enters shared rows, the player's inventory, a save or the simulated world.

| Index | Quantity | Interpretation |
|---|---|---|
| 0 | Spacing in ms | Elapsed monotonic time between this socket's consecutive state send attempts that were admitted and sent. The first state on a new socket starts at zero. A skipped state does not reset this clock. |
| 1 | Simulation in ms | Total input processing and simulation for this room since the previous room broadcast. A crowded room can combine multiple ticks. |
| 2 | Publication in ms | Time awaiting committed progress for that broadcast, including follow-up writes and the wait through any failed attempts until a successful retry. The private operator monitor still times individual attempts separately. |
| 3 | Preparation in ms | Start of this room's broadcast through completion of this recipient's projection, including work for earlier peers. |
| 4 | Queued KiB | This socket's application bytes waiting before the send, rounded up to KiB. Zero means no queue was observed at that point. |
| 5 | Skipped | One on the first successful state after queue pressure blocked a send. Zero otherwise. Combining crowded ticks by design never sets this flag. |

Durations round to whole milliseconds and saturate at 60,000. Room counters clear after each broadcast or when the room empties. After a skip they describe the latest broadcast alone, while spacing covers the skipped interval. Simulation can advance during publication. These numbers overlap and must never be added as independent costs. Timing samples stop before WebSocket framing, proxy processing and network transit. No information about the peer's wall clock or connection identity is needed.

## Read a late arrival

For example, consider `[50,2,0,3,0,0]` paired with a 1,104 ms gap at the client. The host prepared two consecutive states 50 ms apart. Check for an ordered burst, a busy browser or delayed delivery. If instead spacing reaches 1,104 ms and publication consumed 980 ms, inspect the [save monitor](realm-ops.md) before tuning graphics. If the skip bit is set, check the [queue recovery rules](delivery-gateway.md). Neither example gives a network round-trip time or identifies a unique cause.

The [client](../../src/client/delivery-report.js) compares matching intervals only during active play. A reconnect starts with a new welcome and a fresh baseline. The [optional report](../guide/diagnostic-reports.md#walking-and-world-updates) captures a bounded summary on request. The server never trusts a report to change simulation, send frequency, rewards, or admission.

## Browser event age

At handler entry compare the browser message timestamp with the local performance clock. For the peak paired gap only, report a rounded duration capped at 60,000 ms. Omit missing, zero, nonfinite or future timestamps. No timestamp enters the report. A high value can expose dispatch or handler delay after event creation. A fresh event may still follow a long wait in the browser, network or proxy before creation. This measurement is independent of host timing, decoding and the animation callback. Keep [DD-008](../requirements/DD-008-delivery.md) wire messages unchanged.

## Isolating a pause

Run the [browser fixture](../../tests/delivery-browser.mjs) with `DELIVERY_PHASES=1`. Add `DELIVERY_PHONE=1` for the 390 × 844 touch layout. This changes the viewport only. Check the control timer, direct route, unmodified relay, paused client-to-host reads, delayed host-to-client writes, deferred game handler and blocked page independently. A stalled uplink can stop the authoritative mage while host updates continue normally. A stalled downlink can leave the host walking while the screen eases to a stop. A deferred timer can miss renewals even with both directions healthy. [DD-008](../requirements/DD-008-delivery.md) preserves order on recovery. [DD-070](../requirements/DD-070-responsiveness.md) limits local replay. No diagnostic field in an earlier build can uniquely identify all seven conditions. See [Phase 17](../evidence/phase-17.md).

Run `DELIVERY_STICK=1 node tests/delivery-browser.mjs` to combine deferred polling with a blocked downlink. The portrait client releases the on-screen stick about 700 ms into the 1,168 ms hold. Record pointer-up to stop transmission on the same browser clock. Require the stop before the downlink resumes and within the original 300 ms lease, no renewed movement after release, and five stationary states after the acknowledgement. Chrome injects touch through its debugging protocol. WebKit uses mouse capture on the same control. See the [limits of these checks](../evidence/phase-18.md#releasing-the-stick).

## Compatibility, cost and recovery

Public stream 2 and invitation stream 3 use the field on state messages. Plain clients and welcomes retain their old layout. Previous clients ignore extra top-level metadata. The recipient can process a state even without timings. The gateway omits them if three times the packet's UTF-16 length plus 64 bytes might exceed 1 MiB. That allowance covers both the maximum header and a safe integer acknowledgement. The original UTF-8 envelope check still applies.

The [gateway tests](../../tests/delivery-gateway.test.js) check a 20-byte addition for `[50,0,0,0,0,0]` and the worst-case reserve. At 100 ms spacing the same field adds 21 bytes. A local comparison used the [five replay workloads](network-profile.md), 200 simulated mages and six measured broadcasts per case after 20 warm-up broadcasts. The control added only the acknowledgement. The second pass sent the same projections through the gateway with a memory socket and the synthetic tick clock at 100 ms spacing, with preparation, simulation and publication counters set to zero. All 5,998 measured messages decoded with identical authoritative world digests in each pair. The extra 21 bytes per message represented 0.85–2.31% of application traffic, about 0.336 Mbit/s at 200 recipients and ten updates per second. Actual values can require additional digits. This isolated comparison excludes transport, browser cost and production load.

Run `node --test --test-name-pattern=DD-008 tests/behaviour.test.js` and `node --test tests/delivery-gateway.test.js tests/rooms.test.js tests/progress-isolation.test.js`. The [two-socket example](../../tests/gateway-steps.js) initially failed because timing was absent. The loopback tests check private and public state, return tickets, publication through a deliberately blocked write, and recovery after an injected write error. To roll back, follow the [hosted release procedure](release-checks.md#decide-and-operate). Restoring the previous timing-free stream requires no save conversion. Deploy the report validator with the corresponding client.
