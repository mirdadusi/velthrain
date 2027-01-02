---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 15 · Crowded play, the Crypt and mobile rendering

1 January 2027 · Development branch only. Compare [Phase 14](phase-14.md) at `62b04ba` (revision `D_vxCIl0`) with Phase 15 (`BOS8t__l`). Both builds show Game 0.45.0. The [hosted release](rollout-0450.md) uses `tVsQAa3L`. Check Settings before comparing.

[Repeat the touch route](../guide/frame-time.md#repeat-the-opening-on-a-touch-layout) · [Display requirement](../requirements/DD-050-displays.md) · [Crossing requirement](../requirements/DD-060-crossings.md) · [Network diagnosis](../guide/diagnostic-reports.md#walking-and-world-updates)

## What changed

On Low, turning among buildings can bring separate groups of triangles into view. The [visibility selector](../design/scenery-visibility.md#compact-movement) now keeps the previous middle section in the same slot if it fits. Unchanged sections stay in place. The first failing street example requested 768 indices when only the last 384 had moved. Both compacting and restoring that example now transfer 384 indices each. Hidden draws merge pending writes. A new [test](../../tests/scenery-visibility.test.js) covers adding leading sections, an incomplete last section and switching back to full detail.

The [masonry builder](../design/travel-preparation.md#slices-ownership-and-memory) translates unrotated primitives without building a rotation matrix. The [angled block test](../../tests/masonry-slices.test.js) previously observed two matrix builds for one angled and one plain block. It now observes one. Model edits, UV transforms and bounds still run. The server, collisions, attacks, walking limits, character detail and shader settings are unchanged.

Run `node tests/scenery-replay.mjs` on both revisions. Over 80 frames in Rookhaven, requested Low index bytes fell from 7,883,304 to 6,714,408 (14.8%). Transfer requests fell from 645 to 639. Low submitted 2,326,704 triangles in 1,808 draws on both. Ultra kept 4,177,296 triangles in 1,834 draws and zero index updates. This counts requested transfers in the CPU fixture. It does not measure GPU completion or network traffic.

A local Node check primed the distinct dungeon and castle centers, crypt districts and Abyss floor index 3 with stub materials. At 0.75 mobile and 2 desktop quality, 119 plotted batches across 25 locations matched the previous branch for mesh name, index and attribute bytes and types, sphere and draw range.

## Did the 234 ms gap return?

Run the [crowd probe](../../tests/crowd-profile.mjs) on one checkout at a time on the same M2 Pro, AC power, Chrome 159 or WebKit 27.2. The touch fixture uses an 822 × 494 drawing buffer at Low. The minute test changes all twelve outfits every fifteen seconds. All four waves completed on each run. These are local synthetic peers. No live players participated.

| One minute per engine and revision | Phase 14 | Phase 15 |
| --- | ---: | ---: |
| Chrome p95 / maximum | 17.3 / 17.8 ms | 17.2 / 18.6 ms |
| WebKit p95 / maximum | 18 / 40 ms | 18 / 29 ms |

The Phase 14 minute ran first with its original harness. Three additional 480-frame pages per build used the same updated harness, Phase 15 first. Chrome maxima were 18.4, 17.3 and 18.7 ms on Phase 14 and 17.3, 18.4 and 20.5 ms on Phase 15. WebKit maxima were 20, 29 and 25 ms versus 20, 21 and 21 ms. No optional fences were used. At the Phase 15 minute peaks Chrome measured 16.6 ms between browser timestamps and 11.6 ms after drawing. WebKit measured 29 and 25 ms respectively. The [previous 234 ms gap](phase-14.md#crowded-play) did not recur on either branch. Its cause and any effect of these changes on its frequency remain unknown.

## Two different Crypt timings

Alternate the [adaptive production route](../../tests/travel-profile.mjs) in order 14, 15, 15, 14 per engine. Use `SOAK_SECONDS=15 node tests/travel-profile.mjs adaptive /path/to/dist` with `WEBKIT_BIN` only for WebKit. Each run starts a new browser and bypasses the normal approach to the door.

| First draw after state receipt | Phase 14 | Phase 15 |
| --- | ---: | ---: |
| WebKit | 61, 59 ms | 69, 68 ms |
| Chrome | 38, 27.8 ms | 38, 40 ms |

The forced crossing was slower in this small sample. All four WebKit peak draw intervals still spent 57 ms from callback entry to the measured draw and created 40 buffers. The full route peaked at 86 ms on Phase 15. Keep abrupt Crypt entry open for investigation.

For a separate covered arrival, run `MOBILE_RETURN=1 RETURN_LIGHT=1 RETURN_TRACE=1 RETURN_ROUNDS=2 node tests/return-browser.mjs` on each source checkout. Cold Crypt readiness measured 157 → 143 ms on WebKit and 114 → 109 ms on Chrome in one pair. Phase 15 warm returns took 21 and 48 ms on WebKit and 16 and 20 ms on Chrome. All six outfit checks passed per run. These observations include loading and preparation. They cannot establish a faster uncovered crossing.

## Separate delayed updates from slow frames

The [delivery replay](../../tests/delivery-browser.mjs) can hold messages between socket receipt and the game handler while the animation loop continues. In an additional temporary loopback trial with a final delay just over one second, Chrome and WebKit at High and Ultra detected an ordered burst on both the hosted bundle served locally and the Phase 15 bundle. The local walker reached its bounded prediction limit. Movement commands continued and the authoritative position stopped after release. No external account or uploaded report was used as replay input.

Follow the [comparison procedure](../guide/diagnostic-reports.md#isolate-a-pause-during-smooth-rendering) before attributing a pause to the GPU or to the host. A server sending at the usual cadence does not guarantee prompt delivery. Keep the existing prediction and collision limits.

## Verification

The full Node suite passed 1,902 tests, including 363 executable examples. All four vault checks, the 1,025-entry guide check and the offline workshop catalogue passed. The focused set for delivery, diagnostic review and responsiveness passed 59 tests. Browser observations above use the local game and disposable accounts. No hosted load test was run.

## Phone layout and limits

On the isolated production build, `npm run profile:frames -- phone` with the 390 × 844 touch layout measured 59.8 fps in Chrome and 58 fps in WebKit while moving, turning and casting. Chrome peaked at 33.3 ms. WebKit peaked at 79 ms with five intervals over 50 ms. Straight movement reached 60 fps on both. Low and Ultra asset budgets reported unchanged final texture bytes, geometry bytes and encoded art bytes. Both engines passed startup. The quality-switch and mobile safety checks passed.

Desktop emulation cannot establish sustained phone heat, touch latency, Safari or Android WebView behavior. Repeat on the same physical phone, first with a cold entry and then with a warm return. Leave the live release unchanged until the first-draw and crowd outliers have better evidence. To compare or roll back locally use `codex/phase-14` with its matching build. No save conversion is needed.
