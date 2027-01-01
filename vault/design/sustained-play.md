---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Sustained exploration on one renderer

Use [DD-050](../requirements/DD-050-displays.md) for graphics choices, [DD-054](../requirements/DD-054-streaming.md) for travel and [DD-070](../requirements/DD-070-responsiveness.md) for input. Compare against the [one-minute tablet route](../guide/frame-time.md#measure-one-minute-on-a-tablet) on real hardware when available.

## Walking through delayed updates

The [local walking predictor](../../src/client/prediction.js) replays unacknowledged movement in steps of at most 25 ms from the latest confirmed position. A late packet can leave the displayed mage ahead of the rebuilt pose. Paying back that distance in 85 ms could move the mage and follow camera backwards while the stick was held forward.

For a correction shorter than one metre, project the old display offset onto the last server displacement. Multiply that fraction by twice the elapsed server time to spread the adjustment over roughly twice the lead time. Clamp the duration to 85–300 ms. A stop, reversal or stationary sample keeps the quick correction. If the displayed offset would end inside an obstacle, seven bisections limit it to walkable ground. A larger correction accepts the authoritative position immediately except for the bounded trailing offset during an ordered burst of small confirmed walking steps.

The [0.37.4 walking rules](walk-continuity.md) retain a maximum of 300 ms of travel and a 300 ms input lease. A confirmed straight walk can ease that distance over up to 600 ms while held input continues to arrive locally. When the last command expires, freeze the start of replay too. Otherwise the sliding window can undo a turn. A longer interruption can still stop visible movement until a new sample arrives. The server decides actual movement, pickups, hits and rewards.

Use the [repeatable delay cases](../../tests/responsiveness.test.js) and [optional counters](../guide/diagnostic-reports.md#walking-and-world-updates) together. The [walking evidence](../evidence/walking-and-loot.md) distinguishes delayed world updates from slow rendering.

## Measuring a freeze

[DD-070](../requirements/DD-070-responsiveness.md) distinguishes a long interval between animation callbacks from the work that follows it. A summary can span a graphics downgrade and a recovery frame. Its final resolution alone cannot establish that the switch caused a pause.

The [frame recorder](../../src/client/frame-report.js) keeps the last submission and the longest observed shader preparation request, readiness latency and quality change between callbacks. At the start of the next active frame, a gap of at least 250 ms retains these measurements before any replacement. If the callback discovers a pause and lowers quality, the change belongs to the interval beginning at that callback. The first active callback establishes a baseline. A menu, hidden page or fresh session breaks the sequence.

A deferred task can change graphics after a draw. The client marks that interval as `switch`, then carries the change through one additional interval marked `firstDraw`. If a draw already followed the change in the original interval, the marker ends there. A switch increments the count once even if two successive callbacks stall.

The latest eight records share the existing in-memory lifetime. Ordinary frames update numbers directly. No GPU queries, fences, per-frame allocations or detailed local profile are needed for this measurement. The [snapshot](../../src/client/diagnostic-report.js) copies the records for preview. The [allowlist](../../src/net/diagnostics.js) accepts older reports and bounds both the list and each timing. The [review guide](../guide/diagnostic-reports.md#reading-a-freeze) explains how to compare the values and the limits of attribution.

### Splitting a slow frame

The [scene clock](../../src/client/scene-timing.js) supplies one reusable object to the existing renderer boundaries. It forwards calls to the [local profiler](../../src/client/local-profile.js) only while the player is measuring. A wrapper on this renderer's shadow map adds wall time during the draw and preserves arguments, receiver and exceptions. No timer query, pixel readback or GPU fence runs on behalf of the report. The live path retains scalars. Only a freeze allocates a detail row and the oldest of eight then expires. Missing phases stay absent. Menu, background and session boundaries drop the baseline for resource comparisons.

The same outer rendering duration feeds the [paired update tracker](../../src/client/delivery-report.js). Each delivery consumes the largest render since the previous message, even if a timing extension is missing. Count a gap with a long render once. Explicitly paused intervals have no standing measurement. The newest freeze and longest update gap can describe different moments. See the [interpretation guide](../guide/diagnostic-reports.md#reading-a-freeze).

## Resuming after a save

The [host](../../src/rooms.js) can discard queued commands when a gameplay save pauses the room or fails. The [client](../../src/main.js) listens for a notice carrying `savePaused: true`. A translated message, congestion warning or gap in network traffic cannot trigger this transition. Hosts without that optional field retain the ordinary delayed-update behavior.

1. The [connection's input state](../../src/client/prediction.js) holds the last displayed position without further extrapolation, avoiding a backwards camera jump to the old packet. It clears movement history and the cast gesture. It preserves the sequence number and acknowledgement history so an old acknowledgement cannot consume a new input.
2. The [controls](../../src/client/controls.js) clear target taps, guided travel, jump, potion and cast requests. While paused the client suppresses gameplay inputs and previews. Keyboard, touch and gamepad directions can still change, including release. Menus and camera controls continue working.
3. On the first real state, rebuild the authoritative baseline and reset the direction filter. Clear any commands pressed during the pause and sample the current direction immediately. If still moving, send it without the usual 160 ms repeat delay. A released stick stays idle. Repeating spells require a fresh press. A new welcome initializes a separate input session.

The real update gap remains visible to [diagnostics](../guide/diagnostic-reports.md#walking-and-world-updates). See the [executable example](../requirements/DD-070-responsiveness.md), [input recovery tests](../../tests/responsiveness.test.js) and [stick and keyboard checks](../../tests/controls-input.test.js).

## Reproduce a session

From the game checkout, use an existing production build or run `npm run build` after the disk check. The [travel profiler](../../tests/travel-profile.mjs) accepts a local production directory after the mode. Leave `ROUNDS`, `FIXED_QUALITY` and `MAP_HOLD_MS` unset. Use the default Chromium or set `WEBKIT_BIN` to an installed Playwright WebKit launcher. Each command launches a fresh browser process, one loopback server and a synthetic mage. No account is created on a public server. Run one command at a time on an otherwise idle machine.

```sh
SOAK_SECONDS=60 node tests/travel-profile.mjs redmi
SOAK_SECONDS=1200 node tests/travel-profile.mjs redmi
SOAK_SECONDS=1200 node tests/travel-profile.mjs switched
SOAK_SECONDS=1200 node tests/travel-profile.mjs adaptive
SOAK_SECONDS=1200 node tests/travel-profile.mjs mac
```

| Mode | Surface and graphics |
| --- | --- |
| redmi | Touch at 1097 × 659 with device scale 1.75, fixed Low from startup |
| switched | Same layout, starts at Balanced and selects fixed Low through Settings before the first circuit |
| adaptive | Same layout, Low ceiling with automatic quality enabled |
| mac | 1440 × 900 with device scale 2, mouse, fixed Ultra |

A ten-second check covers the same four destinations with one cast per stop. Use 30-second multiples for paired comparisons. For a previous build, append its `dist` directory and run the same harness. Record build, renderer and run order. Fresh browser processes can share driver caches. Try the opposite order before attributing an improvement to code.

## Repeat a slow entry

Use `ENTRY_ONLY=1 node tests/travel-profile.mjs mac` to stop after the first stable Sanctuary sample. Pass the previous build's local `dist` directory as the last argument to repeat the same route there. Alternate the order, launch a new browser each time and avoid concurrent tests. Omit `SOAK_SECONDS`, `ROUNDS` and `MAP_HOLD_MS`. Entry-only runs cannot certify travel or sustained performance.

The original `entryMs` runs from the Playwright click request through both selector waits. It includes browser automation and polling time. The page measures `arrivalMs` from the dispatched click to the last change that hides the loading overlay before the initial Sanctuary sample. Initialization and arrival can each hide the overlay. Taking only the first hide would miss the second stage. The observer disconnects after sampling. Neither metric measures the moment a physical panel displays a pixel. Keep unexplained outliers visible in the evidence.

## What runs

The [sustained route](../../tests/sustained-profile.mjs) reuses the same WebGL context, six nearby companions and a single socket across Rookhaven, the Ashen Crypt, Veilfall and Sanctuary. Each 30-second circuit spends 7.5 seconds per destination. Forced changes of position exercise unexpected arrivals. Inside each destination, the simulation handles short scripted walking strides, collisions, enemies and projectiles. The fixture shields the group and refills the mage's mana to keep the route repeatable. Playwright taps or clicks Arc Bolt, Fireball and Frost Nova. The server processes commands at 20 simulation steps per second and sends one packed state for each pair of steps.

The run checks each zone, the fixed buffer dimensions when applicable, socket continuity, page errors, drawing activity, WebGL context health, spell commands and at least one confirmed cast per stop. An adaptive run reports the actual drawing buffer at the end of each stop. A desktop touch layout cannot measure tablet temperature, battery drain, thermal throttling or native touch delay.

## Rapid crossings

Use `CAVE_HOLD_MS` alone with the [fixed route](../guide/frame-time.md#first-entry-and-the-waterfall). It accepts a positive integer in milliseconds and waits for at least four draws per stop. Each route covers the two cave mouths, interiors, exits and Sanctuary. Count all new programs and the peak per interval separately. `linksAfterReceipt` can exclude work between a sample and the next state. Run the longer adaptive circuit separately.

## Read the output

* `peakLinks` is the maximum number of observed WebGL link calls between successive frame ticks within a sampled stop. Compare with `newLinks` to distinguish a concentrated burst from the same amount of work across several frames. This test-only counter includes visible draws and previews. It cannot time GPU work or explain a pause by itself. See [the waterfall comparison](../evidence/candidate-0450.md).

Each line is one JSON record. Keep captures under `test-results/` and publish only aggregate results. No screenshots, packet payloads or gameplay accounts are needed.

* Compare animation callback intervals (`frameMs`) with first WebGL submission intervals (`drawMs`). Both include cuts and spell presses. The first draw delay starts when the first state arrives. Physical presentation and GPU completion occur later. The summary counts intervals at least 250 ms and reports p95, p99 and the maximum. Fixed histograms use 0.1 ms buckets up to 1,000 ms and track the uncapped maximum separately.
* `pressToSendMs` runs from the browser's pointer handler to the outgoing cast command. The per-site `dispatchMax` includes Playwright waiting for a button and completing a tap or click. `pressAt` and browser long tasks use milliseconds relative to the stop's start. A long task gives a start offset and duration. Compare these with the slowest simulation and packet construction time (`serverMax`) before blaming input.
* `newLinks` counts newly linked programs since the previous stop. The switched run first reports the menu change and 500 ms after closing it as a separate transition. Use that result as the starting count for the first stop. `linksAfterReceipt` counts links from the first incoming state until the end of a stop, including speculative work. `liveBuffers` counts created WebGL buffers less explicit deletions. Compare corresponding stops on later circuits after the first visit has filled caches.
* Heap figures are Chromium's reported used JavaScript heap, sampled at the beginning and after each stop without forced collection. They exclude driver storage. A rising peak alone cannot establish a leak. Inspect repeated low points, buffer counts, interval tails and the [tile and room lifetimes](travel-preparation.md) together.

### Compare warm visits

Read `sites` in the summary after at least three circuits. Each site keeps the first observation, the second (`warm`), the last and per-counter peaks at stop boundaries. The delta is last minus second, or `null` with fewer than three visits. Only `peakLiveBuffers` also tracks transient allocations inside stops. A moving crowd or a short spell can change the counts on the same street.

The local harness counts successful WebGL handle creation less observed explicit deletions for buffers, textures, programs, vertex arrays, framebuffers, renderbuffers, shaders and sync objects. Weak sets avoid pinning handles. Unobserved garbage collection and driver storage can differ from these counts. Chromium's separate `backingMiB` field comes from the runtime's backing storage reading. Do not add it to the heap to estimate device RAM. Missing heap, backing or long-task data appears as `null`. These hooks stay outside the shipped renderer. See [Phase 11 measurements](../evidence/session-pressure.md).

## Locate the longest gap

Each destination reports two independent peaks. `framePeakMs` holds the two entry times of the harness animation callback spanning `frameMax`. `drawPeak.fromMs` and `drawPeak.toMs` mark the first world draw submissions spanning `drawMax`. The two peaks can fall on different frames. Phase 11 sustained runs use `performance.now()` at callback entry. Older runs used the browser timestamp, which can precede execution. Compare draw intervals across this change. The harness checks each interval against the maximum in its own set of samples.

Both peaks use the first incoming state after the stop begins as time zero, before decoding. A negative endpoint means that the interval began or ended before receipt. A gap crossing zero can include the preceding location. To place a spell press or a long task on this timeline, subtract `receiptMs` from its start offset. Compare the result with `firstDrawMs` to distinguish arrival from a later hitch.

For sustained runs only, the [browser probe](../../tests/travel-profile.mjs) measures actual entry to and return from animation callbacks. The [summary](../../tests/sustained-profile.mjs) divides the longest draw interval into three elapsed times.

| Field in `drawPeak` | Boundaries | What to inspect |
| --- | --- | --- |
| `tailMs` | Earlier submission to return from its callback | The rest of that render pass and any synchronous waits inside it |
| `betweenMs` | Earlier callback return to entry into the next callback containing a measured draw | Other tasks, frames with no draw, browser scheduling and possible waits |
| `leadMs` | Later callback entry to its first submission | Updates and preparation before drawing |

These add up to `drawMax` within rounding. A draw outside a measured callback leaves affected segments `null`. For example, a 260 ms gap with a 7 ms tail, 238 ms between callbacks and a 15 ms lead warrants inspecting the browser timeline between callbacks. That interval alone cannot establish idle time or a GPU stall.

`drawPeak.links`, `created` and `deleted` count program links, buffer creations and explicit buffer deletions between the two submissions. `drawPeak.longTasks` counts overlapping long tasks reported by the browser at readout. Reports can arrive late and short tasks can accumulate. Use these counts to narrow a replay, then trace the recurring interval before changing the renderer. The probe retains only the winning endpoints and the preceding draw alongside the existing interval samples. It never waits for GPU completion.

## Messages between draws

On the [sustained route](../../tests/travel-profile.mjs), count the existing socket listener's message events after the earlier draw callback returned and before the next draw callback entered. Exclude the welcome. The observer retains just the first time, last time and count on the preceding draw. It creates no timer or extra message and does not decode payloads. A cut can span the start of a new stop.

In [drawPeak](../../tests/sustained-profile.mjs), `socketEvents` is null without known callback boundaries. With valid boundaries zero means no observed message. A positive count makes `firstEventAfterMs` and `lastEventBeforeMs` available, measured from the first callback's end and back from the next callback's start respectively. `timestampAgeMs` is the difference between callback entry and its supplied animation timestamp. Timer resolution and timestamp conventions vary by engine.

A message in the middle proves that JavaScript handled that event during the interval. Several messages clustered at the end can be consistent with a stalled thread or delayed delivery. Silence alone cannot distinguish the two. The loopback source normally sends only ten updates per second. Inspect callback age, long tasks and the server step alongside these readings. See [Phase 12](../evidence/character-return.md).
