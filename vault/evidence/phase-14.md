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
- [Chambers](../design/travel-preparation.md#preparing-the-graphics-driver) reserve buffers when the first grid needs them. A small exact reservation previously copied three attribute arrays at publication. The revised path preserves geometry if either estimate changes. A shared normal builder processes blocks of 8,192 triangles or vertices. Only static chamber positions use the sliced bounding sphere. Actor skinning, lighting, collision, arrival authority and timing remain unchanged.
- An experiment submitting the first shader pair earlier raised WebKit's measured approach peak to four links in both rapid samples. It was removed. The renderer still allows one preview group per frame. A forced crossing can link the remainder. A speculative resize queue was also left out. Mobile Low already fetches prefiltered versions of the common tiles.

## First entry and rapid crossing

Alternate the [production travel probe](../../tests/travel-profile.mjs) between A, the shipped `tVsQAa3L`, and B, `CfklQVWN`, in order ABBA BAAB. Use a fresh browser for each invocation, Chrome 159 and WebKit 27.2 on the same M2 Pro. Run `CAVE_HOLD_MS=120 ROUNDS=1 node tests/travel-profile.mjs redmi /path/to/dist` with the installed `WEBKIT_BIN` for WebKit. The loopback server requires four draws and at least 120 ms per stop. Fixed Low uses a 1097 × 659 viewport, DPR 1.75 and an 822 × 494 drawing buffer. OS caches may persist.

| Median duration in ms, four runs per build | Chrome A | Chrome B | WebKit A | WebKit B |
| --- | ---: | ---: | ---: | ---: |
| Click to loading cover removed | 718.1 | 698.1 | 887 | 813 |
| Glass Hollow state to first draw | 10.4 | 11.3 | 62.5 | 29.5 |
| Largest callback gap in Glass Hollow | 16.7 | 16.7 | 82 | 53.5 |
| Cinderdeep state to first draw | 14.1 | 14.4 | 34.5 | 13.5 |

WebKit cover times were 923, 840, 851 and 941 ms on A and 801, 812, 814 and 825 ms on B. Chrome recorded 740.6, 713.4, 722.7 and 710.7 ms on A and 693.2, 701.2, 694.9 and 714 ms on B. Chrome's small first-draw increases overlap run variation. WebKit still linked two programs after Glass Hollow receipt on each B run. Chrome linked zero. The worst full-route callback was 87 → 82 ms on WebKit and 50 → 50 ms on Chrome. These samples do not establish a hardware guarantee.

## Geometry and memory

Use `node tests/cavern-profile.mjs /path/to/reference` with one shared Three installation for the image stub. Five builds of each cave matched the reference hash of all colored geometry, typed indices, normals, UVs and bounds. Glass Hollow has 183,425 vertices and 848,124 indices. Cinderdeep has 181,328 and 837,588. In the final sequential Node comparison median generator CPU was 52.15 → 29.20 ms and 49.16 → 35.31 ms respectively. The reference ran first, so browser timings above are the stronger comparison.

The eight old final grid capacities in publication order were 2,048, 79,488, 32,768, 25,597, 8,192, 131,072, 2,048 and 16,384. At 32 attribute bytes plus six four-byte indices per reserved vertex, their summed capacities cost 15.89 MiB per chamber. Using actual grid counts and index widths gives 7.75 and 7.67 MiB. This is a calculation of builder allocations. It excludes intermediate growth, normals and GPU memory. The final visible geometry is unchanged. For edits, use the profile's `grids` pairs in order of paving, rocks, ceiling, floor, trim, luminous surfaces, shafts and falls. Refresh reservations only after checking both rooms.

## Adaptive route and validation

The first adaptive comparison used `SOAK_SECONDS=30 node tests/travel-profile.mjs adaptive /path/to/dist` in WebKit, first AB then BA. Route maxima were 78 and 73 ms on the release, 129 and 87 ms on B. The Crypt took 73 and 70 ms to first draw on the release, 113 and 84 ms on B. The two B peaks created 40 buffers and linked zero programs in the draw interval. Veilfall callback gaps were 67 and 73 ms on A, 85 and 53 ms on B. No 250 ms freeze appeared in these four short circuits. The [earlier 236 ms gap](character-return.md#did-world-updates-arrive-in-the-gap) remains unexplained. A separate 500 ms WebKit approach on B linked zero programs in either interior and reached first draw in 15 and 17 ms.

Both engines passed launcher readiness and six light-character arrivals each, including outfit checks. The unbundled [worker probe](../../tests/world-worker-browser.mjs) originally rejected the existing terrain JSON import. It now serves that one JSON file on loopback. Both engines verified worker and local pixel equality and got 29 of 32 tiles from a single worker. Chrome passed the Low and Ultra asset budgets. The architecture example caught an outdated module count. After refreshing the inventory, all 1,897 tests, 362 BDD examples, four vault checks, the 1,024-entry source guide and the workshop catalogue check passed. The Blender application itself was not needed for this check.

## Verify on a device

Follow the [English and Czech route](candidate-0450.md#device-route). On the development build, record revision, physical model, quality and battery state. Compare a cold launch, a rapid crossing, a retreat before entry and a return. Watch for missing ground, changed rock shading, late touch controls or a pause at the first interior draw. Repeat with the released build on a separate local origin. Preserve account data and private reports. Use the released branch to undo the renderer experiment. No save conversion is required.
