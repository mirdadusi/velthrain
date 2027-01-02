---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 19 · Tablet frame time and image quality

Released in [0.45.2](rollout-0452.md). Versions below refer to the development comparison.

2 January 2027 · Local changes on top of [Phase 18](phase-18.md) at `18e1bf5` · [Display requirement](../requirements/DD-050-displays.md) · [Light requirement](../requirements/DD-051-lights.md) · [Design](../design/renderer-pacing.md#tablet-frame-budget) · [Device walkthrough](../guide/frame-time.md#measure-one-minute-on-a-tablet)

The targets are 30 fps on the constrained tablet and at least 60 fps at Ultra on capable hardware. A short play sample can reveal a problem but cannot show sustained performance, thermal throttling or its cause. No physical Redmi or Android frame capture was available. All figures below are from local fixtures. The version remains 0.45.1. No release, service change or paid infrastructure was involved.

## Reproduce the problem

The new [executable display scenario](../../tests/frame-steps.js), [timing example](../../tests/local-profile.test.js) and [skyline check](../../tests/weather-quality.test.js) failed initially. The old controller stayed at 0.60, ordinary callback timing was missing and the whole surrounding mountain ring was drawn. The new [landscape test](../../tests/graphics-preferences.test.js) also failed before implementing the light guard.

Use two clean local builds with the same dependencies. Run `npm run build` in each, then run these from the candidate with `REFERENCE` pointing to the baseline checkout. The profile command uses a disposable loopback realm and a fresh browser. Use a fresh output label per run.

```sh
node tests/adaptive-browser.mjs "$REFERENCE/dist"
node tests/visibility-browser.mjs "$REFERENCE"
VELTHRAIN_COMBAT=1 node tests/visibility-browser.mjs "$REFERENCE"
node tests/render-profile.mjs compact trial1
node tests/render-profile.mjs redmi trial1
node tests/render-profile.mjs tablet-ultra trial1
node tests/render-profile.mjs mac trial1
TABLET_MINUTE=1 node tests/local-profile-browser.mjs
```

The [adaptive replay](../../tests/adaptive-browser.mjs) imposes a 15 → 20.3 → 30 Hz clock. On the old build the 731 pixel width returned at step 537, after the 30 Hz segment started at step 450. The new build restored the middle step during the 20.3 Hz segment. Both returned to 822 × 494. Moving from 658 × 395 to 731 × 439 adds 23.5% more scene pixels without changing the saved Low preset, HUD, input or scene tier. On a larger tablet the pixel limit can prevent an increase. A rejected trial returns to the smaller buffer and delays the next try. See [thresholds and overrides](../design/adaptive-recovery.md#following-one-frame).

The quiet replay counted 1,364 redundant label clears before and zero afterwards. Active overlays still redraw. The [geometry test](../../tests/escarpment.test.js) projects every original touch triangle across 48 camera poses, checking winding, visibility and seam coverage. A 32-sector circular index adds 129,024 bytes of index data per touch ring plus bounds. Normals are built before regrouping. Changing the view changes only the draw range. The existing coarse mesh still uses one draw, after the opaque foreground. Desktop retains its original mesh and order.

## Local production comparison

Chromium on Apple M2 Pro with ANGLE Metal. Baseline `CKkmkm__` and candidate `JYLhGERT`. The [short profiles](../../tests/render-profile.mjs) lock the preset and resolution. Each row represents one session per build. The tablet cases emulate touch, screen size and pixel ratio. The underlying CPU, GPU and browser scheduler are those of the Mac.

| Profile and drawing buffer | Standing triangles before → after, mean rounded | Baseline fps, stand / walk / combat | Candidate fps, stand / walk / combat | Cold submit to play, ms before → after |
| --- | ---: | --- | --- | ---: |
| Emergency 658 × 395 | 155,224 → 140,440 | 60 / 60.01 / 60 | 60 / 59.25 / 60 | 1,447 → 868 |
| Low 822 × 494 | 248,612 → 233,828 | 60 / 60 / 60 | 60 / 60 / 60 | 916 → 884 |
| Touch Ultra 1919 × 1153 | 974,109 → 959,316 | 60 / 60 / 60 | 60 / 60 / 60 | 1,384 → 1,417 |
| Desktop Ultra 2880 × 1800 | 1,043,403 → 1,043,506 | 60 / 59.24 / 59.74 | 60 / 60 / 60 | 1,395 → 1,384 |

All candidate gameplay timestamp intervals had a p95 of 16.7–16.8 ms. One emergency walk interval reached 50 ms. No tested interval reached 250 ms. Counts vary with moving actors. Cold times vary in both directions. These short sessions cannot establish an entry improvement. The separate [rendered comparison](../../tests/visibility-browser.mjs) showed exactly 14,784 fewer triangles per Low shot in seven views, with unchanged draw counts. Desktop Ultra geometry counts matched in all seven. Labels, head, animations and warning assertions passed. At most 50 Low pixels and 187 Ultra pixels differed in a shot, within the existing tolerance.

In the one-minute fixed Low solo rehearsal, the real callback clock recorded 3,601 intervals, 16.7 ms mean, 18.2 ms p95, 18.5 ms p99 and a 23.8 ms maximum. The route included turns, touch steering and six spell taps. No interval reached 50 ms. The GPU timer returned 149 samples averaging 3.0 ms. After game work the mean wait was 14.7 ms and the mean timestamp age was 1.5 ms. These times overlap. The [local profiler](../guide/frame-time.md#measure-one-minute-on-a-tablet) now allocates an extra 15,392 bytes only when started. The submitted report remains unchanged.

## Isolating light cost

The short Low walk gave sparse GPU means of 2.9 ms before and 3.4 ms after. Those runs changed multiple things. To isolate the [landscape shader](../../src/render/landscape-lights.js), a temporary local variant of the visibility timing test substituted an empty guard at module load for the control. It used the same candidate geometry and the same Low orbit for both versions. One warm-up lap preceded two measured laps of 180 frames. The test read deferred WebGL timer queries and ignored disjoint results. Querying every draw in this experiment adds overhead. The production profiler continues to sample occasionally.

| Run order | First lap GPU median / p95, ms | Second lap GPU median / p95, ms |
| --- | ---: | ---: |
| Standard | 4.27 / 7.03 | 3.92 / 7.08 |
| Guarded | 3.71 / 6.23 | 3.85 / 6.20 |
| Guarded | 3.47 / 6.31 | 3.60 / 6.36 |
| Standard | 4.30 / 6.76 | 4.35 / 6.54 |

All eight laps returned 180 samples each. Corresponding laps matched in triangles and draw calls with zero new shader links. The guarded version had a lower p95 in both orders, though its worst individual sample was higher at 10.35 ms versus 8.99 ms. Keep this path limited to mobile Low starts. Recheck on the tablet GPU. The additional four combat views at each preset preserved the overlay and animation checks, including ice and time effects and their expiry.

## Input and browser checks

The [synthetic governor comparison](../../tests/adaptation-profile.mjs) retained the baseline decisions for the existing capped, desktop, fluctuating tablet and Ultra recovery routes. The final adaptive browser run recovered the middle image at step 345. Fixed and manual quality checks passed. The [tablet menu](../../tests/tablet-menus-browser.mjs) kept the covered world near 10 draws per second with eight click-to-frame samples from 9 to 16 ms. This separate pacing applies only to covered play.

The [startup](../../tests/mobile-startup-browser.mjs) and English and Czech [diagnostics flows](../../tests/local-profile-browser.mjs) passed on Chrome and WebKit. Neither profiler flow posted a report. One short WebKit interval lasted 53 ms, including 3 ms of measured work and 50 ms until the next callback. The [delayed stick test](../../tests/delivery-browser.mjs) with `DELIVERY_STICK=1` injected a downstream delay. Chrome touch and WebKit mouse stopped in 15 and 48 ms respectively despite update gaps of 1,175 and 1,189 ms. This was an isolated phone-sized loopback test. It gives no measurement of the live link.

The production [frame route](../../tests/frame-profile.mjs) ran with `WEBKIT_BIN` set to the installed WebKit launcher, `FIXED_QUALITY=0.75` and the `compact` viewport. Moving, turning and casting produced a p95 of 15, 16 and 15 ms in candidate, baseline and candidate order. The maxima were 114, 66 and 20 ms. None of the monitored WebGL calls exceeded 10 ms there. The first spike did not repeat and its cause remains open. Loading through arrival also included a 54–55 ms interval in all three runs.

The local build and all 1,919 Node tests passed, including 370 BDD scenarios. The source inventory check first caught the additional browser module. The corrected audit has 518 source entries with 483 reachable by the browser and no unreachable entries or cycles. The source map, vault and language checks passed. The build retained the large-chunk warning.

## White outline on the local mage

Follow-up to the measurements above, on the same local branch. [DD-071](../requirements/DD-071-hero-detail.md) and [the shader decision](../design/hero-detail.md#low-silhouette) cover this change. Earlier performance numbers describe the build before this shader adjustment.

A fixed night view reproduced a blue-white edge on dark hair, sleeves and boots. Removing just the extra Low rim reduced it. Removing the underlying synthetic rim from the local mage as well cleared the remaining outline. The camera-facing fill still uses the material colour. Real metal trim, the damage flash and spell emission follow their original calculations. No changes to mesh density, resolution, textures, shader variants or render passes.

Run `HERO_EDGES=1 ULTRA_CAPTURE=check node tests/ultra-clarity-browser.mjs` to capture both sizes. The first failing check included the warm ear and neck. The final hair rectangle stops above those skin pixels. Replaying both shaders with that same rectangle produced these Chromium counts. The earlier shader failed at both resolutions.

| Buffer | Pale hair pixels before → after | Bright cuff region before → after | Bright staff before → after | Bright crest before → after | Scene draws before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| 658 × 395 | 10 → 0 | 58 → 12 | 8 → 8 | 72 → 70 | 84 → 84 |
| 822 × 494 | 8 → 0 | 78 → 19 | 11 → 11 | 112 → 112 | 89 → 89 |

The [fixed view](../../tests/ultra-clarity-browser.mjs) counts pixels with all three colour channels above 80 on hair, 100 in the cuff region and 155 on the crest and staff. The cuff rectangle also catches legitimate trim. It should retain highlights. The starter mage kept 18,096 and 52,424 triangles respectively. Manual inspection included the front at night and the back in daylight. The separate `CLARITY_SWEEP=1` run passed at desktop Ultra, touch Ultra and 731 × 439 compact, including the backlit enemy and camera turns. Device-specific sharpening and scaling still need a physical check.

## Physical acceptance remains open

Manual scenario only. Given a cool Redmi and a second capable device with the same local build, record the preset, actual drawing buffer, refresh rate and power mode. When each runs the same quiet, crowded and spell-heavy route at entry and again after twenty minutes, then compare the [local minutes](../guide/frame-time.md#extend-the-test-to-twenty-minutes) with the previous build. Include a cold start, a warm return and a solo versus online walk. Keep device captures private.

* On the Redmi try Low Automatic, then fixed Low for comparison. Look for a mean interval around 33.3 ms or less and a p95 within 34 ms, no recurring 50 ms stalls and no 250 ms freeze. Inspect faces, labels, skyline seams, firelight, staff glow and attack warnings before and after the image recovers.
* On the faster device repeat with fixed Ultra. Target 16.7 ms mean or faster at 60 Hz with no persistent missed refreshes, lost effects or preset change. Check both the physical display and the callback sample.
* If only movement pauses, compare world-update spacing with the [delivery checks](phase-18.md). These changes leave packets, prediction, collision, combat timing and server authority alone. If browser waits dominate, compare GPU samples, power mode and the Android host trace. Timing alone cannot assign a cause.

For immediate relief choose **Frame rate** to bypass the extra image trial or disable adaptation for a fixed comparison. To roll back a rendering regression, restore the affected view, panorama or lighting path from the baseline and rebuild. The local timing panel is independent. No save or network migration is needed.
