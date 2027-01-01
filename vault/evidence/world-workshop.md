---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 7 · World Workshop verification

[DD-097](../requirements/DD-097-visual-sync.md) · [Artist controls](../guide/world-workshop.md) · [Design](../design/world-workshop.md)

Local 0.44.0 work on 2f04859, 31 December 2026. Other changes were in progress in this checkout. Used the installed Blender 5.3.0, local Node, Vite and Chrome. Vaultbench operations were unavailable through this session, so updates used the native vault files and project checks. No new application, paid service or installed add-on. All trial art and builds stayed in temporary copies.

## Exchange and safeguards

* The two new [BDD examples](../../tests/visual-steps.js) failed before the modules existed. All 11 DD-097 scenarios then passed. They cover the seam rule, a terrain buffer write and daylight sampling alongside the earlier exchange.
* [Background Blender](../../tests/blender-world.py) exercised UV-only wood, a stone checker baked on the CPU and painted red at one pixel, a 2 cm lift and RGB mask, Meridian wood and light placement, both timelines and a refreshed camera study. Six direct subjects survived draft save, resume, comparison, local acceptance and reopening. History restored the exact prior file. Editing UV and cover in the temporary source then reopening Blender reproduced the new values. The test rejected an unbaked graph.
* [World checks](../../tests/world-art.test.js) examined guides for all 46 targets, rejected malformed tiles, unsafe placements, illegal keys and terrain edits, and exercised actual material batching, UV packing, terrain detail modes, masks, reduced motion and camera release. The first noon was stormy. A dust gain left hidden dust at zero. The next clear noon produced the requested gains. The targeted suite passed 96 checks across 15 files including camera, weather, world worker, materials, terrain, routes and earlier art tools.
* The [study sweep](../../tests/visual-preview.mjs) exported geometry for 140 studies, including animation for 95. Three reported normal normalization warnings. The [original exchange](../../tests/visual-sync.py), [direct editing](../../tests/direct-art.py), [character editor](../../tests/blender-character.py) and [Workshop restart and protected undo](../../tests/blender-workshop.py) passed in background Blender.

## Cost in the measured fixtures

Matched local copies shared the same starting source and dependencies. Checked disk, ran the cleanup preview and built through npm. With no accepted edits the entire output tree compared byte for byte equal to the pre-phase copy. Each had 2,953,485 JavaScript bytes. With the six trial subjects JavaScript totalled 2,974,968 bytes, an increase of 21,483 uncompressed bytes. The existing large-chunk warning remained.

[Browser asset budget](../../tests/asset-budget-browser.mjs) on local Vite sampled the street and sanctuary, with the six-subject candidate and a separate baseline. Both passed the absolute budgets.

| Profile | Peak texture bytes before | With trial | Peak geometry bytes both | Encoded art bytes both |
| --- | ---: | ---: | ---: | ---: |
| Low | 61,616,332 | 61,638,176 | 31,138,555 | 9,249,800 |
| Ultra | 156,952,932 | 156,974,776 | 37,966,171 | 13,331,915 |

The 21,844 additional texture bytes per profile match one RGBA 64×64 mip chain. The traffic column counts art requests, excluding the JavaScript payload. These WebGL estimates exclude driver overhead. The browser route did not visit the edited observatory or play the boss sequence. Geometry there can increase and a new material can add a batch. No phone, manual visual sign-off, full-world frame-time measurement, multiplayer session or release was tested. The [walkthrough](../guide/world-workshop.md) identifies checks for each real piece of art.

## Repeat the local checks

From the project directory on this Mac, run the following with the installed tools. The Blender test creates its own project and draft folder and removes them on exit. Keep build experiments in a separate project copy.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --offline-mode --python-exit-code 1 --python tests/blender-world.py
node --test --test-concurrency=2 tests/{world-art,visual-bindings,direct-art,character-art,masonry-slices,masonry-lifetime,world-worker,world-cover,world-routes,terrain-cache,terrain-pressure,camera,sky,abyss,weather-quality}.test.js
node tests/visual-preview.mjs
npm run guide:check
npm run check:vault
npm run test:bdd
```

The generated source map was reviewed. The guide check covered 1,013 entries, all four vault checks and 351 BDD examples passed, and the source audit found no import cycles or unreachable modules. The edited worker contained the ground patch and no texture payload. The original shared art record compared byte for byte equal after testing.
