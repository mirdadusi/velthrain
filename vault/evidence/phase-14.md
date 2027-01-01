---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 14 · Cold starts and the first cave draw

[Hosted baseline](rollout-0450.md) · [Terrain](../requirements/DD-054-streaming.md) · [Entry](../requirements/DD-059-arrival.md) · [Crossings](../requirements/DD-060-crossings.md) · [Run the route](../guide/frame-time.md#first-entry-and-the-waterfall)

1 January 2027. Development branch only. The [live 0.45.0 game](https://relax.inspaired.tech/velthrain/) and Android 4500 do not include Phase 14. Both web builds use the version label 0.45.0. Identify them by the revision in Settings.

## What changed

- [Entry preparation](../design/renderer-pacing.md#cold-entry-and-cave-previews) sends the bark and rock recipe to the existing device worker while the renderer builds scenery. Each transfer is 256 KiB. No new thread, persistent cache, network endpoint or per-frame preparation. The compiled worker grew from 79.56 to 80.52 kB. The [Blender controls](../guide/visual-catalogue.md) still feed both paths. At the old fixed grain and lichen values the worker and local generator reproduce both original pixel hashes.
- [Terrain](../design/terrain-streaming.md#covered-entry) can start the same four requests earlier. Changing the confirmed outdoor spawn invalidates stale requests, even for an old waystone. Before the fix a test confirmed a new spawn ten tiles away but its central tile never appeared. Retaining the old point as a town preload exposed a second stale ownership failure.
- [Chambers](../design/travel-preparation.md#preparing-the-graphics-driver) reserve buffers when the first grid needs them. A small exact reservation previously copied three attribute arrays at publication. The revised path preserves geometry if either estimate changes. A shared normal builder processes blocks of 8,192 triangles or vertices. The first comparison used the sliced sphere on static chamber positions. A follow-up shares it with packed masonry. Actor skinning, lighting, collision, arrival authority and timing remain unchanged.
- An experiment submitting the first shader pair earlier raised WebKit's measured approach peak to four links in both rapid samples. It was removed. The renderer still allows one preview group per frame. A forced crossing can link the remainder. A speculative resize queue was also left out. Mobile Low already fetches prefiltered versions of the common tiles.

## Final comparison

Build `D_vxCIl0` shares [static bounds](../../src/render/packed-bounds.js) across chambers and masonry and scans indexed visibility runs with the position attribute accessors. Use the same rapid route and order described below. Each column pair comes from a fresh comparison with the hosted revision. These are desktop browsers with the mobile viewport and Low quality.

| Median duration in ms, four runs per build | Chrome release | Chrome final | WebKit release | WebKit final |
| --- | ---: | ---: | ---: | ---: |
| Click to loading cover removed | 778.90 | 774.65 | 969.5 | 944.5 |
| Glass Hollow state to first draw | 9.85 | 7.65 | 61.5 | 35 |
| Largest callback gap in Glass Hollow | 16.7 | 16.7 | 87.5 | 57 |
| Cinderdeep state to first draw | 13.1 | 13.4 | 37 | 8 |

WebKit drew Glass Hollow in 56–70 ms on the release and 28–39 ms on the branch. Its worst full-route callback fell from 99 to 79 ms. It still linked two to four programs after state receipt. Cold cover times overlapped on both engines. One Chrome run reached 870 ms on the branch. A repeatable launch improvement needs more evidence.

On WebKit's adaptive route, two 15-second runs per build gave Crypt first draws of 58 and 68 ms on the release versus 76 and 70 ms on the branch. Two 30-second runs per build in release, branch, branch, release order gave 78 and 83 ms versus 70 and 68 ms. The latter route maxima were 83 and 93 ms versus 78 and 80 ms. The shorter runs favor the release. Treat the Crypt as unresolved.

A separate local geometry comparison primed all dungeons, castles and Abyss floor index 3 with stub materials. At both 0.75 mobile and 2 desktop quality, the same 39 plotted batches in five rooms matched the release across index and attribute bytes, array types, draw ranges and spheres. Twelve alternating measurements on six Crypt batches with 358,074 indices put median visibility setup at 2.38 → 1.63 ms. This isolates CPU work before rendering. It excludes GPU uploads and scene drawing.

## Earlier comparison and rapid route

Alternate the [production travel probe](../../tests/travel-profile.mjs) between A, the shipped `tVsQAa3L`, and B, `CfklQVWN`, in order ABBA BAAB. Use a fresh browser for each invocation, Chrome 159 and WebKit 27.2 on the same M2 Pro. Run `CAVE_HOLD_MS=120 ROUNDS=1 node tests/travel-profile.mjs redmi /path/to/dist` with the installed `WEBKIT_BIN` for WebKit. The loopback server requires four draws and at least 120 ms per stop. Fixed Low uses a 1097 × 659 viewport, DPR 1.75 and an 822 × 494 drawing buffer. OS caches may persist.

| Median duration in ms, four runs per build | Chrome A | Chrome B | WebKit A | WebKit B |
| --- | ---: | ---: | ---: | ---: |
| Click to loading cover removed | 718.1 | 698.1 | 887 | 813 |
| Glass Hollow state to first draw | 10.4 | 11.3 | 62.5 | 29.5 |
| Largest callback gap in Glass Hollow | 16.7 | 16.7 | 82 | 53.5 |
| Cinderdeep state to first draw | 14.1 | 14.4 | 34.5 | 13.5 |

WebKit cover times were 923, 840, 851 and 941 ms on A and 801, 812, 814 and 825 ms on B. Chrome recorded 740.6, 713.4, 722.7 and 710.7 ms on A and 693.2, 701.2, 694.9 and 714 ms on B. Chrome's small first-draw increases overlap run variation. WebKit still linked two programs after Glass Hollow receipt on each B run. Chrome linked zero. The worst full-route callback was 87 → 82 ms on WebKit and 50 → 50 ms on Chrome. These samples do not establish a hardware guarantee.

## Geometry and memory

Use `node tests/cavern-profile.mjs /path/to/reference` with one shared Three installation for the image stub. Five builds of each cave matched the reference hash of all colored geometry, typed indices, normals, UVs and bounds. Glass Hollow has 183,425 vertices and 848,124 indices. Cinderdeep has 181,328 and 837,588. For `D_vxCIl0`, median generator CPU was 52.10 → 31.64 ms and 48.96 → 37.79 ms respectively. The reference ran first, so browser timings above are the stronger comparison.

The eight old final grid capacities in publication order were 2,048, 79,488, 32,768, 25,597, 8,192, 131,072, 2,048 and 16,384. At 32 attribute bytes plus six four-byte indices per reserved vertex, their summed capacities cost 15.89 MiB per chamber. Using actual grid counts and index widths gives 7.75 and 7.67 MiB. This is a calculation of builder allocations. It excludes intermediate growth, normals and GPU memory. The final visible geometry is unchanged. For edits, use the profile's `grids` pairs in order of paving, rocks, ceiling, floor, trim, luminous surfaces, shafts and falls. Refresh reservations only after checking both rooms.

## Earlier adaptive route and validation

The first adaptive comparison used `SOAK_SECONDS=30 node tests/travel-profile.mjs adaptive /path/to/dist` in WebKit, first AB then BA. Route maxima were 78 and 73 ms on the release, 129 and 87 ms on B. The Crypt took 73 and 70 ms to first draw on the release, 113 and 84 ms on B. The two B peaks created 40 buffers and linked zero programs in the draw interval. Veilfall callback gaps were 67 and 73 ms on A, 85 and 53 ms on B. No 250 ms freeze appeared in these four short circuits. The [earlier 236 ms gap](character-return.md#did-world-updates-arrive-in-the-gap) remains unexplained. A separate 500 ms WebKit approach on B linked zero programs in either interior and reached first draw in 15 and 17 ms.

Both engines passed launcher readiness and six light-character arrivals each, including outfit checks. The unbundled [worker probe](../../tests/world-worker-browser.mjs) originally rejected the existing terrain JSON import. It now serves that one JSON file on loopback. Both engines verified worker and local pixel equality and got 29 of 32 tiles from a single worker. Chrome passed the Low and Ultra asset budgets. The architecture example caught an outdated module count. After refreshing the inventory, all 1,897 tests, 362 BDD examples, four vault checks, the 1,024-entry source guide and the workshop catalogue check passed. The Blender application itself was not needed for this check.

## Final verification

All 1,899 local tests passed, including 362 BDD examples. The four vault checks, 1,025-entry source guide and offline workshop catalogue passed. On Chrome and WebKit, `tests/mobile-startup-browser.mjs` covered delayed Czech, English and recovery after a failed download. The worker probe matched the local surface pixels and prepared 29 of 32 tiles on both. With `MOBILE_RETURN=1 RETURN_LIGHT=1 RETURN_TRACE=1 RETURN_ROUNDS=2`, [character return](../../tests/return-browser.mjs) verified the correct outfit at six stops per engine. The largest gap between animation callbacks during arrival through the next frame was 26 ms on Chrome and 29 ms on WebKit. The cold Crypt took 108 and 168 ms respectively to become ready.

[Asset budgets](../../tests/asset-budget-browser.mjs) passed on Chrome Low and Ultra against the release checkout. Peak texture and geometry storage and encoded art traffic stayed the same in both profiles. Low reached 61,616,332 texture bytes and 31,138,555 geometry bytes. Street totals across four views rose from 404 to 406 draws on Low and 667 to 669 on Ultra. Low uploaded 144,114 additional geometry bytes by that stop. Storage matched by Sanctuary.

The [visual comparison](../../tools/art-compare.mjs) used `sample` with the packed setting on both source checkouts and applied `checkPixels` to Street, Sanctuary and Meridian at both quality levels. No pixel exceeded a 12-level channel difference at 256 × 144 in any pair. Low Street mean absolute channel difference was 0.0003. This check covers the sampled views. It cannot rule out a brief difference during rotation.

### Crowded play

Run `CROWD_MINUTE=1 node tests/crowd-profile.mjs /path/to/checkout` on each source tree. Use the same mobile Low dimensions as the rapid route. The [fixture](../../tests/crowd-profile.mjs) repeatedly changes outfits on 12 synthetic peers. This tests local rendering, with no server load or physical device. A callback gap includes time after the JavaScript draw call. That interval alone cannot identify GPU work, browser scheduling or operating system pauses.

| One minute each | Frames | 95th percentile gap | Maximum | After draw at maximum | Gaps over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chrome release | 3,601 | 16.8 ms | 17.8 ms | 15.1 ms | 0 |
| Chrome branch | 3,588 | 17.8 ms | 234 ms | 231.2 ms | 1 |
| WebKit release | 3,601 | 18 ms | 32 ms | 29 ms | 0 |
| WebKit branch | 3,586 | 18 ms | 136 ms | 129 ms | 3 |

Each 15-second wave finished all 12 outfit changes. The larger branch gaps were in the first wave, with peaks at frames 61 and 110 respectively. Neither branch run exceeded 22 ms in the final 45 seconds. Both branch runs preceded the two release runs, so machine state and browser caches could differ. No minute reached 250 ms. Keep crowded entry open as a possible regression and withhold promotion pending repeat measurements on real devices.

Repeating the opening 480 frames with `CROWD_FENCE=delayed` and no minute flag, release first this time, gave Low maxima of 18 → 18.6 ms on Chrome and 27 → 23 ms on WebKit. All four peak frames had completed their fence at the delayed check. Ultra maxima were 68 → 25.9 and 124 → 41 ms respectively. The [diagnostic](../guide/frame-time.md#sustain-the-crowd-for-a-minute) changes scheduling and did not reproduce the Low spikes. It cannot explain them or the old 236 ms Veilfall gap.

## Verify on a device

Follow the [English and Czech route](candidate-0450.md#device-route). On the development build, record revision, physical model, quality and battery state. Compare a cold launch, a rapid crossing, a retreat before entry and a return. Watch for missing ground, changed rock shading, late touch controls or a pause at the first interior draw. Repeat with the released build on a separate local origin. Preserve account data and private reports. Use the released branch to undo the renderer experiment. No save conversion is required.
