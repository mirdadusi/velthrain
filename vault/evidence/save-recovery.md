---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Save recovery and crowded-room scheduling

**28 December 2026 · local candidate.** The [interrupted Mac observation](qualification-0372.md#interrupted-day-on-28-december) contained a gap of 877.6 ms near a 765.7 ms save. Its journal grouped gameplay, background and transaction writes together. The original process had 200 players, so it already had access to a second file. That evidence cannot establish which write was slow or explain every freeze. The fixes below address independently reproduced problems.

## What changed

| Reproduction | Outcome and protection |
|---|---|
| One public player uses a potion while a file stalls. The previous host waited for that file. | [DD-075](../requirements/DD-075-progress.md) gives any occupied public room a chance to write the same frozen bytes to one other file after 75 ms. The [store tests](../../tests/public-persistence.test.js) let each file win, delay the loser past a newer save, and fail both. Only a flushed, closed and published image can release the result. |
| A completion callback wins the race against an overdue timer. | The [commit boundary](../design/progress-commit.md) checks elapsed time on both paths from before capture. At 300 ms it discards obsolete commands. An independent party can still save when both public files are blocked. |
| The player is walking and tries to jump or cast during the pause. | [DD-070](../requirements/DD-070-responsiveness.md) holds the visible position, clears one-shot commands and samples the direction still held at the next authoritative update. Ordinary delayed packets and menu notices keep their old behavior. |
| Overdue simulation turns send a second obsolete crowded view within 50 ms. | [DD-001](../requirements/DD-001-clock.md) keeps the eight-step limit and all events. The [deterministic sweep](../../tests/traffic.test.js) covers 951 delays from 50 through 1,000 ms. It sends 1,560 views instead of 1,611 while preserving all simulation steps. This measures catch-up work only. |

## Local checks

The local 0.37.2 candidate on Node 26.15.1 passed all 1,384 repository tests, including 250 Vaultbench scenarios, with zero skips. The source map checked 863 entries. Language and vault checks passed. The [release check](../../tools/release-check.mjs) matched the frozen web entry `assets/index-DxAZjkgO.js` and source fingerprint `a719d357bd1bb66993c895ee408de3e433c3863696fb1be2018a77cdaf4fef70`. The [synthetic day](../../tests/realm-observation.test.js) occupied 10.94 MiB of the 32 MiB journal limit.

The [socket fixture](../../tests/progress-isolation.test.js) started timing when the first flush was held for about 766 ms. With only that file blocked, the lone mage received the committed potion use in 81 ms without a pause. Holding both copies produced a pause. Delivery took 776 ms in total. Each case spent exactly one potion. In the 4.38 s two-file replay the independent party saved in 98 ms, received 87 updates and had a maximum gap of 54 ms.

The [delayed file exercise](../../tests/delayed-file.mjs) used 200 local WebSocket players in a disposable mixed world for 60 seconds. It deliberately held one public file. The second pass used the final probe.

| Measurement | First pass | Repeat |
|---|---:|---:|
| File held | 4,381 ms | 4,379 ms |
| Other completed flushes including identical bytes | 10 | 11 |
| Peak time until ready to broadcast | 83.1 ms | 95.0 ms |
| Worst receiver p99 | 109.3 ms | 110.7 ms |
| Longest received gap rounded to milliseconds | 144 ms | 196 ms |
| Restored characters | 200 | 200 |
| World speed | 100.0% | 100.1% |

The first pass logged one clock warning. A window counted 100 steps over 4,829 ms of wall time. The [clock test](../../tests/realm-observation.test.js) reproduces the effect of a backward clock adjustment. The original source of that discrepancy is uncertain. The repeat used monotonic elapsed time and had no warnings, skipped deliveries, disconnects or save failures. Its longest gameplay save spent 1.3 ms capturing, 77.8 ms waiting to start the spare, 0.8 ms writing, 6.1 ms flushing and 0.9 ms publishing. These short trials exercise recovery and do not determine the live capacity.

The [browser exercise](../../tests/responsiveness-browser.mjs) used Chromium and Playwright WebKit. Each resumed held movement after a forced save pause, spent one potion and replayed no jump or spell. Both showed the local casting pose before confirmation on all ten taps at each of 0, 80 and 150 ms added round trip. Physical tablets, live Internet latency and the original tester route still need verification.

## Reading the next run

**28 December 2026 follow-up.** The merged revision `30b10a3` passed the 120-second rehearsal and two-hour stage. Both reports replayed. Two hours included ten sieges, 3,069 writes and 200 restored characters at 100% world speed, with no warnings. The worst receiver p99 was 107.4 ms and the longest gap was 161.6 ms. At the operator's request the day stage stopped after 8,127 seconds, 13 complete intervals and 1,625 heartbeats. The supervisor recorded an interruption. This run cannot qualify a day or the later [graphics build](graphics-0373.md).

The [private observation procedure](../design/day-observation.md#diagnosing-stalls) separates host work, generator delay, delivery, publication and the three save paths. Inspect the windows on either side of a long gap. The time before a winning second file starts is separate from its write. A saved reward can wait for an ordered follow-up before the client sees it.

The [reader](../../tools/day-report.mjs) recovered 82 complete ten-minute intervals and 9,848 heartbeats from the interrupted run. It returned `unqualified`. A caught termination signal records an interruption. A power cut can leave stale status, so check the PID and journal timestamps too.

Follow [DD-080](../requirements/DD-080-observation.md) on the same source fingerprint through the rehearsal, two hours and a fresh uninterrupted day. No stage can inherit a partial interval from a previous run. Keep the public limit at 200. This candidate uses disposable local worlds and adds no service cost. The [recovery guide](../guide/stability.md#follow-a-delayed-save) describes rollback of host and client together. The save format has not changed.
