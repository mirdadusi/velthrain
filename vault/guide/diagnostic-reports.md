---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Investigating a tester’s performance report

Ask the tester to open **Settings → Game diagnostics** during the affected session. In Czech the path is **Nastavení → Diagnostika hry**. The report is available to solo and online players. **How to play** also offers diagnostics from the menu, where there are no active-play samples. The tester can inspect the complete data, copy a snapshot or close the panel. Where submissions are enabled the tester can choose a problem category, check the one-time consent box and press **Send to developer**. Changing the category clears consent. Keep the receipt code if follow-up or early deletion is needed.

The [one-minute local test](frame-time.md#read-the-longest-interval) has a separate clock. Its longest interval, prior work, WebGL time, browser timestamp age and matched GPU value stay on the device. [Phase 19](../evidence/phase-19.md) also keeps the average and p95 of the wait after game work and of timestamp age local. Compare these with the frame interval before attributing a pause to the network. They do not appear in the report. Refer to the same run and measurement method when comparing numbers. The reporting clock can differ from actual callback entry, particularly after a delay.

## What is in memory

[The recorder](../../src/client/frame-report.js) overwrites the oldest of 60 summaries. Each covers roughly a second of active frame intervals. The newest can be partial. A long frame belongs to one interval and can extend it. For each interval, the client combines frame count, elapsed time, worst frame, frames taking at least 250 ms, mean game loop time, mean draw and triangle counts, last buffer dimensions and the weather effects tier. The chart caps each bar at 60 fps. The raw counters preserve higher rates. Session percentiles at 1023 mean at least 1023 ms. Individual timeline durations saturate at 60,000 ms.

The [snapshot](../../src/client/diagnostic-report.js) adds startup, renderer preparation, current graphics settings, public build versions, session totals and the longest gap and count of gaps of at least 250 ms between world updates. Menus and hidden tabs break active-play timing continuity. Loading a new world, reconnecting with a fresh baseline or returning home clears play and menu statistics. Startup and first renderer preparation describe the current page. Zero can mean no measurement yet. Closing the page clears the entire buffer. A hard crash before opening the panel leaves no saved report.

## Reading a freeze

Look in `session.rendering` or run the private [review command](../../src/server/diagnostic-review.js) with `show`. Earlier builds and sessions without recorded shader work, tier changes or freezes can omit this group. A session can show a slow shader preparation even if no frame reached the freeze threshold. The separate [local profiler](frame-time.md) still stays on the device.

Session totals report the number of shader preparation requests, observed readiness completions and graphics tier changes, with the largest duration of each. The `freezes` list contains up to eight recent active-play gaps of at least 250 ms, oldest first. Values describe work between consecutive animation callbacks. The callback that discovers the gap starts the next interval. Read the fields together.

| Field | Interpretation |
|---|---|
| `ms` | Gap between callbacks. Compare this with the session's longest frame, which can fall outside the recent list. |
| `loopMs`, `renderMs` | Time inside the preceding client loop and its rendering portion. Submission can include driver waits. The display can present later. |
| `shaderMs` | Longest synchronous request to prepare shader programs in the interval. A low value leaves other sources of cost open, including WebGL work first encountered during a draw. |
| `readyMs` | Longest time from a preparation request to an observed readiness completion in this interval. That request can have begun several frames earlier. Asynchronous work and browser scheduling can overlap gameplay. |
| `from`, `to`, `changeMs` | Previous and new quality tiers and the time spent applying the longest measured change. A change from 1 to 0.75 means Balanced to Low. |
| `changePhase` | A `switch` occurred during this interval. A `firstDraw` followed a switch after the previous submission. One switch can affect both gaps. The change duration is the same measurement in both rows and the session counts the change once. |

Each duration here is rounded to milliseconds and capped at 60,000. Zero can represent a very quick operation. A null value means no measurement for that field. The durations can overlap, so adding them double-counts work. A long render with a short tier change warrants checking the first draw after the switch. A long gap with little loop work calls for a comparison of browser scheduling, graphics driver activity and incoming updates. No field proves a particular cause. See [the callback order](../design/sustained-play.md#measuring-a-freeze) and [boundary tests](../../tests/diagnostic-buffer.test.js).

From 0.37.5, inspect `phases` for a completed draw. Read `worldMs` for landscape, buildings and residents, `actorsMs` for fighters, `effectsMs` for missiles, loot and the work up to matrix updates, and `transformsMs` for matrix and shadow target preparation. The draw includes post-processing. **Shadow time is inside draw time.** These are wall times on the browser thread. Even with a large draw, GPU execution and a driver wait cannot be separated from these counters alone.

Compare `draws` and `triangles` with the recent average. Positive `textureDelta`, `geometryDelta` or `programDelta` indicates net growth since the previous complete frame. A negative value can show disposal and zero can hide simultaneous uploads and disposal. A new program near a costly draw warrants a cold versus warm replay. The first draw after a pause shows counts only. Earlier clients omit all phases. See [the experiment](../evidence/rendering-0375.md).

## Walking and world updates

With an active online session, the [client](../../src/main.js) pairs the local receipt time with the reconstructed world clock for both public and invitation streams. After a gap of at least 250 ms, the optional preview can include three counts under `timing.gapDetail`. Each counts a subset of the long gaps. A gap can contribute to all three.

| Counter | What it measures |
| --- | --- |
| `over300` | Gaps longer than the 300 ms movement lease. From 0.37.4, a confirmed walk may still be easing forward. |
| `framesKeptUp` | No observed frame submission interval or tail through receipt exceeded 100 ms. This can include 10 fps and says nothing about display or GPU completion. |
| `smallStep` | The reconstructed world advanced by 0 to 100 ms across the gap. A delayed packet followed by a burst can produce this pattern. |

Compare these counts with the frame timeline and host metrics. They cannot identify where a delay originated or show that the player was moving. Earlier reports may lack the entire group. The [validator](../../src/net/diagnostics.js) accepts the older shape and bounds each new count by the total gaps. Only aggregate world update measurements enter the preview and a consented submission. The local profiler, raw timestamps, player positions and commands stay out. Verify both streams with [the browser test](../../tests/diagnostics-browser.mjs).

## Paired delivery intervals

The [gateway](../design/delivery-timing.md) supplies bounded durations on modern state messages. The [browser](../../src/client/delivery-report.js) compares each interval with elapsed time between WebSocket handler entries. No synchronized clock is required. The report includes `timing.delivery` only after a valid pair in continuous visible online play. Loading, opening a panel or hiding the game breaks the comparison. A new play session clears the counters. An older host can still supply the original gap counts.

| Field | How to read it |
| --- | --- |
| `samples`, `gaps` | Count paired intervals, then those lasting at least 250 ms on the device. Some client intervals can lack a server sample. |
| `hostGaps` | Of those gaps, how many also had at least 250 ms between attempts to send the two states to this player. Check the publication wait, simulation, preparation and queue first. |
| `burstGaps` | Two more states reached the handler within 50 ms of that gap ending, spanning at least 75 ms of server sends. A lone quick follow-up does not qualify. A missing sample or pause cancels the comparison. |
| `heldGaps` | A submitted frame during the gap reached the [local walking limit](../design/walk-continuity.md) with a live direction. A player standing still can see identical delivery delays with no walking hold. A hold can overlap a burst or a host gap. |
| `maxDecodeMs` | Longest handler time through reconstructing a measured state, including JSON parsing. Excludes later input reconciliation and drawing. |
| `peak` | First longest measured client gap, or null until one reaches 250 ms. Its individual fields describe this gap only. |

For the peak, compare `gapMs` with `spacingMs`. The latter ends before the host hands the state to the socket. A large difference with `burst` and `framesKeptUp` suggests queued delivery. This can happen in the transport, proxy or browser. It does not measure round-trip time or identify a provider. Compare `held` with the active frame measurements before adjusting graphics.

When both intervals are long, compare `simulationMs`, `publicationMs`, `preparationMs`, `queuedKiB`, `skipped` and `decodeMs`. Check [host alerts](../design/realm-ops.md#alert-policy) during the same test. Simulation and publication can overlap. A zero queue is a sample before sending and cannot exclude downstream buffering. Rounded zero can mean less than half a millisecond. Durations except the client gap saturate at 60 seconds. A preview is a detached copy. A burst that finishes after opening the panel will not change the report on screen.

Verify [the two clocks](../../tests/diagnostic-report.test.js), [private review output](../../tests/diagnostic-review.test.js) and [browser test](../../tests/delivery-browser.mjs) with disposable data. Keep the 24 KiB allowlist, one-time consent and 14-day expiry. Never attach a raw submission to a public issue or Vaultbench note.

Compare `delivery.renderGaps` with paired gaps. This counts intervals containing a single render of at least 250 ms, even if the server sent on time. `peak.renderMaxMs` is the longest render completed in the longest paired gap, rounded down in milliseconds. A missing value means no measurement. A small value can coexist with slow scheduling elsewhere in the loop. Counters can overlap and do not provide a round-trip latency.

### Browser event age

Phase 16 adds an optional `peak.eventAgeMs` to the [paired timing](../design/delivery-timing.md#browser-event-age). It measures the time from the creation timestamp of the returning browser event to the start of the game handler. English and Czech previews show it for the longest paired gap only. Old versions omit it. The field stores a whole duration in milliseconds, capped at 60,000. It contains no clock value or identity.

Read the three signals together. A long host interval points to work before socket handoff. A high event age with short host spacing points to a delay after event creation. A fresh event and short host spacing leave the intermediate stages open. Check `framesKeptUp` in the same interval. Browser dispatch can be delayed before event creation even while the server sends normally. An update gap is neither a round trip nor proof of a walking hold.

Use `DELIVERY_PHASES=1 node tests/delivery-browser.mjs` on an isolated local production build. [Phase 16](../evidence/phase-16.md) explains the five cases. No production proxy configuration is required. Deploy the matching reader and schema before a client that sends the new field. A previous strict reader can reject the expanded report.

### Isolate a pause during smooth rendering

Check whether the newest report covers a longer period of the same play session. Matching configuration and maxima are clues only. Compare snapshots independently and never add cumulative counts across submissions. Read the recent frame timeline separately from session totals and menu measurements.

1. Reproduce the route locally with [delayed delivery](../../tests/delivery-browser.mjs). The fixture holds messages after socket receipt, preserves their order and checks movement renewal, acknowledgement and stopping. It can reproduce a symptom without locating a real queue.
2. On the same device, keep the same build and graphics settings. Compare offline walking with an online walk and one turn among other players. Record smooth camera motion separately from a stationary or catching-up mage. A held gap means the prediction limit was reached during a frame. A long gap by itself does not establish a walking hold.
3. For an online-only issue, compare two available unmetered connections on the same device, or two browsers on the same connection. Change one factor per trial. Use a fresh session per run. Match the private host dashboard window to the trial. A later healthy reading describes only its own window.
4. Keep consent separate for each report. Never include report identifiers, raw telemetry or tester identity in a public comparison. Avoid changing graphics quality or extending movement prediction solely because host spacing and local receipt differ.

## Investigating slow menus

Open the affected panel, switch tabs several times and let the view settle before opening diagnostics. Play FPS excludes time in a panel. Look for the optional `session.menu` block in solo or online reports. Older reports and the title screen lack these measurements.

- `longestFrameMs` and `stalls` measure the longest gap between consecutive browser animation frames with a panel open and the number of gaps of at least 250 ms. A deliberate limit on the background world's rendering rate leaves these callbacks running.
- `responses`, `slowResponses` and `longestResponseMs` summarize estimated menu response times. The clock starts at the browser click timestamp, including time queued before the handler, and ends in a task after the next animation frame. Multiple clicks during that wait contribute one sample starting at the first click. A slow response takes at least 250 ms.

Both maxima saturate at 60,000 ms. Hiding the game or returning to gameplay interrupts a pending measurement. The report contains no menu names, button identities, event timestamps or input text. The estimate measures a chance to repaint. It cannot confirm that pixels reached the display, that a server action succeeded or that a tap generated a click. Compare a cold opening against repeated visits in separate sessions to distinguish initial setup from sustained delays.

## What crosses the network

The [preview](../../src/client/diagnostic-ui.js) checks the existing realm status endpoint without including report data. The local preview is available with uploads disabled. Copying is a separate manual action. Uploads require an explicit choice each time. The body of the single same-origin POST is the displayed JSON. The client omits cookies, sends at most an origin referrer, refuses redirects and does not retry. The server sees ordinary connection metadata. The hosting access log, including IP and browser information, is separate from the report. Keep request bodies out of logs.

The [schema](../../src/net/diagnostics.js) admits only enumerated or bounded values. Do not pass account, chat, input, inventory, device fingerprint or world objects to a report. A receipt identifies one submission and is unrelated to account identity. Reports are untrusted observations. Never authorize a game action or issue a sanction from one.

## Verify and operate

1. Run the tests below against disposable data. Verify that cancelling sends nothing, consent resets when the issue changes, the submitted JSON matches the preview, the receipt can be reviewed and then deleted, and a rate limit causes no background retry.
2. Before enabling uploads, check the [Play worksheet](../../mobile/play/data-safety.md), public policy and provider roles. The same hosted code serves the Android WebView. Keep the intake off while the relevant disclosures are unconfirmed.
3. Set `VELTHRAIN_DIAGNOSTICS=1` in the game service environment and restart during an idle window. The production endpoint requires a matching `VELTHRAIN_PUBLIC_URL` over HTTPS, `VELTHRAIN_TRUST_PROXY=1`, and a loopback proxy that overwrites X-Real-IP and X-Forwarded-Proto. Use the official Velthrain URL or a direct loopback development server. Friends and LAN modes do not accept reports.
4. Check for `diagnostics: true` in the realm status JSON, then use a disposable client with consent. Remove the environment flag and restart to disable intake. Old reports still expire. A queued upload can fail if the operator switches the feature off after the preview loaded.
5. Protect the server's data directory. Exclude its `diagnostics/` subdirectory from backups, deployment archives, static serving and version control. The [inbox](../../src/server/diagnostic-store.js) expires records at 14 days. The service sweeps at startup and once per minute and evicts the oldest first over 256 reports. If a service stays stopped, arrange expiry on the host. A [request](../../src/server/diagnostic-intake.js) can contain at most 24 KiB. Eight simultaneous bodies, six attempts per address and sixty overall per minute bound the intake.

```sh
df -h .
npm run build
node --test tests/diagnostic-*.test.js
node tests/diagnostics-browser.mjs
```

Run the following on the host as an authorized operator with access to the private data directory. Use the same `VELTHRAIN_DATA_DIR` as the game. Replace the sample receipt. The final command removes that one record permanently and is only for a deletion request or disposable test.

```sh
node src/server/diagnostic-review.js
node src/server/diagnostic-review.js show 0123456789abcdef
node src/server/diagnostic-review.js json 0123456789abcdef
node src/server/diagnostic-review.js delete 0123456789abcdef
```

## Reading a report

Compare the same route, build, client, preset and screen size. The private summary groups matching configurations. Its FPS uses total frames divided by total time, so a short last interval cannot skew the result. The interval rows in **show** run from oldest to newest. A sustained 15 fps corresponds to about 67 ms between pictures. Compare loop time, rendering load, resolution and weather at the slowdown. A large loop cost points to work or driver waits on the client. A large gap between displayed frames with little measured loop work deserves GPU, scheduler and power-mode checks. World updates can arrive late because the client was busy, the network was delayed or the server was overloaded. Compare with server timings before assigning a cause. See [frame timing](frame-time.md) for controlled experiments.
