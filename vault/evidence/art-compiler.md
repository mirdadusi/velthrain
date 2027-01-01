---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 8 · Local production-art checks

[DD-097](../requirements/DD-097-visual-sync.md) · [Blender walkthrough](../guide/art-compiler.md) · [Design and thresholds](../design/art-compiler.md)

Read the original frame table with the [Phase 9 timing correction](crowd-pacing.md). Its first interval could include work preceding the first measured draw.

Local 0.44.0 work on 2f04859, 31 December 2026. Other changes were in progress. Used native Vaultbench Markdown and project checks because no extension operations were exposed. Used existing Node, Vite, offline Blender 5.3.0 and local Chrome. All experiment records, cache data and captures were in temporary copies. No accepted artwork, service, dependency or release changed.

## Compilation

The two new DD-097 examples first failed on missing compiler and instancing modules. All 13 visual exchange examples subsequently passed. The [targeted tests](../../tests/art-compiler.test.js) check damaged and stale cache data, removed entries, a subject exceeding its own limit while fitting the overall cap, index and weight fidelity, sampling, fallback batches and detection of a changed image region.

Two copies of the same starting tree used identical dependencies. Checked disk space and ran the cleanup preview before each npm build. With empty edits the entire output trees compared byte for byte equal. With the [trial](../../tests/art-compiler-browser.mjs), the same 11 subjects covered all ten art families in both copies. These totals include the decoder and instancing code when active.

| Uncompressed JavaScript | Earlier compiler | Phase 8 | Change |
| --- | ---: | ---: | ---: |
| Empty edits | 2,954,050 B | 2,954,050 B | 0 B |
| Trial | 2,982,016 B | 2,978,788 B | −3,228 B |
| 192 distinct action channels | 3,060,109 B | 3,008,491 B | −51,618 B |

For a compression check, gzip each JavaScript file separately at level 9 and sum the sizes. With 192 distinct channels, directly storing Float32 samples raised the estimate from 1,084,775 B to 1,093,990 B. Switching to signed differences reduced it to 1,070,425 B, saving 14,350 B against the earlier compiler. The small trial was essentially flat at 1,048,286 B versus 1,048,268 B. These are local byte estimates, independent of delivery headers or server encoding.

The size stress case used four 45-axis mage actions (Run, Idle, Hit and Jump) and the first 12 axes of Bolt. For each successive axis i starting at zero, use Bézier keys on frames 0, 25, 50, 75 and 100. Endpoints are zero. Interior values are 0.16 × sin(0.72 × i + 0.1 × frame), rounded to six decimals. Handles sit six frames to either side at the key height.

The first trial compile rebuilt 11 subjects. The next rebuilt zero. Changing one mist value rebuilt one. Validation and bundling still ran, and a warm build was not consistently faster. Vite retained the existing chunk-size warning. The trials do not predict compressed transfer savings for other assets.

## Paired browser checks

The [local comparator](../../tools/art-compare.mjs) used source and packed data, deterministic scene staging and the same browser for each pair. The first attempt on the trial had a transient dynamic module fetch failure. A fresh run passed after adding network error reporting. Subsequent record and replay runs passed.

The table reports the final signed-difference build with the one-key variant. Seven aligned plaster boxes in Meridian saved 4,076 geometry bytes in each profile. No sampled view grew in calls or triangles. Of 36,864 sampled pixels per scene, one exceeded 12 levels in Low street and zero in the other five views. All six mean errors were below 0.001 intensity levels. Replaying all six saved pictures from before the encoding change also passed, with zero pixels above threshold against the references.

Each timing cell gives median, p95 and maximum in milliseconds over 20 animation-frame intervals after warm-up. These short instrumented browser samples include scheduling and readback after-effects. They should not be used as device frame-rate guarantees.

| View | Source | Packed |
| --- | --- | --- |
| Low Street | 16.7 / 16.8 / 100 | 16.7 / 16.8 / 133.23 |
| Low Sanctuary | 16.7 / 16.7 / 33.2 | 16.7 / 16.7 / 50 |
| Low Meridian | 16.7 / 16.7 / 16.7 | 16.7 / 16.7 / 16.8 |
| Ultra Street | 16.7 / 33.4 / 250.1 | 16.7 / 33.3 / 233.4 |
| Ultra Sanctuary | 16.7 / 16.8 / 150 | 16.7 / 16.8 / 149.87 |
| Ultra Meridian | 16.7 / 16.7 / 116.7 | 16.7 / 16.7 / 116.6 |

The final run reached the street sample in 1,433 / 1,461 ms on Low and 1,542 / 1,665 ms on Ultra in source / packed order. An earlier run had the opposite ordering. Asset loading, module work and staging contribute to this measurement. The long intervals warrant a separate [frame-time investigation](../guide/frame-time.md). The existing street and Sanctuary budget route passed, with Low peak texture and geometry storage of 61,638,176 and 31,139,187 bytes and Ultra peaks of 156,974,776 and 37,966,803 bytes.

## Exchange and remaining coverage

The [Blender restart test](../../tests/blender-workshop.py) exercised the budget lines, six frame results, unchanged comparison token, local preview, acceptance and protected undo. Earlier visual-value, direct-art, character and world background tests passed. The preview sweep produced 140 studies including 95 animations, with existing exporter warnings about normal normalization and unsupported shader material. The optimized buffers are exercised by the browser. GLB studies keep the editable geometry path.

An isolated test shared a 192-channel library across 200 independent pose layers over 60 steps and matched native bone rotations within one microradian. It rejected a 193rd channel. That test used joint transforms without rendering 200 full characters. Browser checks used Low touch emulation and Ultra desktop on the same Mac. Physical Android, thermal load, sustained crowded gameplay, interactive artist sign-off, multiplayer and all-world coverage remain unverified.

## Check results

The isolated full Node suite before the signed-difference refinement passed 1,866 tests with zero failures. Three conditional tests were skipped (server submission opt-in, friends launcher and published host). After the refinement, all 104 targeted checks, 353 BDD scenarios and four vault checks passed. The source map review covered 1,021 entries. The source audit reported 515 source files, no cycles and no unreachable entries. The final Blender restart and browser fixture reruns passed. In the repeated all-family fixture, each Low view had one pixel over 12 levels and each Ultra view had zero. The largest observed packed interval reached 250 ms on Ultra street. Timings varied between runs.

## Repeat locally

Run from the checkout using installed dependencies. Keep trial builds and any generated art outside the shared checkout. The all-family trial creates and removes its own copy.

```sh
node --test --test-concurrency=2 tests/{art-compiler,world-art,visual-bindings,direct-art,character-art,masonry-slices,masonry-lifetime,world-worker,world-cover,world-routes,terrain-cache,terrain-pressure,camera,sky,abyss,weather-quality}.test.js
node tests/art-compiler-browser.mjs
node tests/asset-budget-browser.mjs
node tests/visual-preview.mjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --offline-mode --python-exit-code 1 --python tests/blender-workshop.py
npm run guide:check
npm run check:vault
npm run test:bdd
```
