---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 16 · Delayed updates and movement recovery

1 January 2027 · Local development branch. This work includes the [Phase 15 renderer](phase-15.md). The [hosted release](rollout-0450.md) uses revision `tVsQAa3L`. The trials below are isolated simulations with disposable accounts. No tester record is part of the test suite.

[Delivery](../requirements/DD-008-delivery.md) · [Responsiveness](../requirements/DD-070-responsiveness.md) · [Movement design](../design/walk-continuity.md#confirmed-burst-recovery) · [Browser measurement](../design/delivery-timing.md#browser-event-age) · [Private review procedure](../guide/diagnostic-reports.md#browser-event-age)

## Where a delay can occur

1. The [gateway](../../src/server/delivery-gateway.js) stamps the interval just before handing a state to WebSocket. The public compact stream requests uncompressed states. The server library sets TCP_NODELAY on the upgraded socket. Congestion handling still skips at 256 KiB and resumes at 64 KiB with a refreshed view. This sample cannot see bytes queued downstream.
2. A read-only check of the configured Caddy route found a path prefix removal and a reverse proxy to a loopback listener. There was no explicit route buffer or flush override. The later socket check had no established game connection to measure. A quiet sample cannot establish conditions during an earlier interruption. No live proxy or socket option changed.
3. The [game handler](../../src/main.js) measures the age of the arriving browser event before decoding. The optional report stores only its rounded duration on the largest paired gap. A large value localizes time after event creation. A fresh event is inconclusive because the browser may create the event only once it can dispatch it.

## Reproduce the comparison

Use an isolated checkout with the installed dependencies and a local npm build. Run one engine at a time. Set `WEBKIT_BIN` to an existing Playwright WebKit launcher to repeat the Chrome route. Run `DELIVERY_PHASES=1 node tests/delivery-browser.mjs`, then repeat without the flag to exercise the existing High and Ultra sequence. The [fixture](../../tests/delivery-browser.mjs) creates five independent 1376 × 900 touch pages at fixed quality 1, each with a fresh account. It checks ordered acknowledgements, stopping after release and absence of uploads.

Direct and pass-through cases keep traffic flowing. The third case holds downstream TCP chunks for 1,168 ms while the relay continues to read the host. The fourth defers delivery of already-created browser messages to the game. The fifth deliberately occupies the isolated page thread. The relay uses loopback TCP and no TLS. It does not emulate Caddy internals or measure the public network. There was no local Caddy binary or running Docker service. No software was installed.

### Isolated results

One run per case with client revision `DJGdRF6E` on a desktop M2 Pro. Values are milliseconds. Event age is absent when there was no paired gap of at least 250 ms. Frame maximum covers the gameplay session. The last column pairs the largest interval between inbound TCP chunks with the largest interval between writes toward the browser during the test window. These are separate maxima.

| Engine and test | Longest client gap | Event age at peak | Frame maximum | Relay in / out |
| --- | ---: | ---: | ---: | ---: |
| Chrome 159 direct | 59 | — | 17 | — |
| Chrome relay | 57 | — | 17 | 53 / 53 |
| Chrome forwarding held | 1,177 | 0 | 17 | 53 / 1,170 |
| Chrome game handler delayed | 1,173 | 1,124 | 17 | 54 / 54 |
| Chrome page busy | 1,179 | 0 | 1,150 | 53 / 53 |
| WebKit 27.2 direct | 60 | — | 53 | — |
| WebKit relay | 57 | — | 45 | 55 / 55 |
| WebKit forwarding held | 1,188 | 0 | 42 | 52 / 1,170 |
| WebKit game handler delayed | 1,170 | 1,120 | 47 | 53 / 53 |
| WebKit page busy | 1,188 | 0 | 1,173 | 52 / 52 |

Every induced long gap ended in an ordered burst, even when the page itself stalled. The host send interval at each peak was 48–50 ms. Only the deliberately delayed game handler produced a high event age here. A fresh event and interrupted frames can reflect a busy browser. A fresh event with smooth frames leaves transport, proxy buffering and browser scheduling before event creation unresolved. A real user comparison should keep the device, route, build and graphics fixed while varying one browser or connection. Use only existing unmetered connections and voluntary reports. Never publish raw diagnostics.

## Recovery during ordinary walking

Run `node --test tests/responsiveness.test.js`. The existing deterministic walker sends filtered stick commands, advances server movement in 25 ms steps and samples the displayed position every 10 ms. Start at (−5, 6), hold east, confirm 300 ms of travel, delay the next update by 1,168 ms and drain in order. Compare the same fixture against the [previous predictor](https://github.com/mirdadusi/velthrain/blob/62b04ba/src/client/prediction.js). Values below are the largest forward movement in metres in one 10 ms sample.

| Host interval | Arrival spacing during catch-up | Previous | Phase 16 |
| --- | ---: | ---: | ---: |
| 50 ms | 0 ms | 3.737 | 0.276 |
| 50 ms | 5 ms | 0.580 | 0.371 |
| 50 ms | 25 ms | 0.153 | 0.153 |
| 100 ms | 0 ms | 3.448 | 0.276 |
| 100 ms | 5 ms | 1.160 | 0.311 |
| 100 ms | 25 ms | 0.450 | 0.450 |

The first attempt made a 25 ms sequence worse at the 100 ms host interval, increasing its largest step to 0.666 m. Restricting the extra correction to closely grouped arrivals restored the prior result. The displayed mage still holds for about 568 ms after reaching the existing 600 ms limit. No extra movement is predicted during that hold. At 1,500 ms even the revised 50 ms synchronous case can move about 1.70 m in one sample. An authoritative stop or combat correction can also be immediate.

The new executable examples first failed on a 3.31 m adjustment in a separate eleven-step walk and a missing event age. The [tests](../../tests/response-steps.js) now verify that catch-up starts from the held pose and that the browser duration stays separate from host spacing and decode. The new duration is optional and available in English and Czech. Use a matching diagnostic reader. For rollback, revert the client and reader together and retain existing report expiry. No save format or gameplay message changed.

## Verification and release boundary

The development build passed 1,907 Node tests, including 365 executable examples. All four vault checks, the 1,025-entry guide and the offline workshop catalogue passed. The [full-size report](../../tests/diagnostic-report.test.js) remained under the 24 KiB cap with maximum event age. The [diagnostics journey](../../tests/diagnostics-browser.mjs) verified the Czech and English previews, voluntary submission to the disposable server, review, deletion and disabled intake.

Both engines passed the normal delivery sequence and the five isolated cases. The [responsiveness journey](../../tests/responsiveness-browser.mjs) exercised ten taps at each of 0, 80 and 150 ms added round-trip delay per engine. All 60 displayed the local gesture before the one matching confirmation. Both resumed a held direction after a temporary save pause without sending a stale jump or action.

The comparison did not use a physical phone, a public player session, a packet capture or a hosted load test. Existing 0.45.0 submissions lack the new browser duration. The relay result cannot locate a past outage. This is a local development build only.
