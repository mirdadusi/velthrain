---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 8 · Production compilation and visual checks

[DD-097](../requirements/DD-097-visual-sync.md) · [Workshop transaction](blender-workshop.md) · [Artist controls](../guide/art-compiler.md) · [Verification](../evidence/art-compiler.md)

## Trust, lifetime and incremental work

[Art review](../../tools/art-review.mjs) validates the entire [source record](../../src/render/art-edits.json) before acceptance and every [Vite build](../../vite.config.js). Recheck rigs, topology, placement, timing and costs even on a cache hit. [The coordinator](../../tools/visual_workshop.py) uses the same limits for the Blender comparison. Existing edits, the source revision guard and the undo format remain authoritative.

[The compiler](../../tools/art-compiler.mjs) keys each entry by family, subject name, source value and the contents of the compiler, sampler and decoder. A local disposable manifest at `.velthrain/art-compiler/subjects.json` holds one set of results. Validate the output checksum before reuse. Recompute missing, damaged or stale entries and atomically replace the file via a private sibling. Cold and read-only builds still work. CI bypasses the disk cache. Empty builds consume no manifest. Resets remove slots from the generated defines. A subsequent nonempty compilation drops any obsolete entries. The cache is disposable local data and never a source of approval. The bundler and source validation still run.

[Pure sampling](../../src/render/art-sampling.js) serves both the Node studies and the production compiler. [Binary readers](../../src/render/art-buffers.js) convert inline base64 into typed buffers once per loaded module. No sidecar requests, per-frame parsing or authoring dependencies. Preserve full source keys and handles on disk. Keep corrected positions, joint pairs, expression offsets and equipment positions in little-endian Float32 and equipment indices in Uint16. Encode channel samples as signed 24-bit differences in millionths. Accumulate in integers and convert once to Float32 for random access, without a running sum in the frame loop. The original source handles and key precision survive a round trip. Reviewed vertex and joint IDs are within the exact integer range of Float32. Sparse corrections use an ID and a flags word followed by optional XYZ and up to three joint/weight pairs. The reader iterates them during construction. Small layout and ground records retain their existing fields. Tiles retain RGB565. Shaders compile to the existing bounded expressions. The preparation worker consumes only the relevant terrain edits.

## What the budget measures

The following limits apply to **one** accepted subject. Cost units are a guard on work and storage, independent of frame time. Values exclude object overhead, cached source text and browser driver allocations. The combined source and action limits still apply. Dense face expansion also has a separate 262,144 vertex-target product check in [bind verification](../../tools/visual-preview.mjs).

| Family | Byte allowance | Work allowance and measure |
| --- | ---: | --- |
| Mesh | 131,072 | 4,096 corrected vertices including optional influences |
| Equipment | 65,536 | 4,096 full triangles, bytes include both index lists |
| Expressions | 98,304 | 6,144 sparse deltas across up to three keys |
| Action | 12,288 | 45 axes, 65 samples each, 192 axes across the library |
| Wrist recovery | 516 | One 129-sample channel |
| Day or boss | 1,616 | Up to four 101-sample channels subject to the named schema |
| Layout | 41,472 | 48 modules including up to three lights. Each solid is estimated at 864 bytes before sharing. Lamp effects are additional |
| Ground | 81,920 | 1,521 points, compact row JSON |
| Finish tile | 21,844 | One new 64×64 RGBA mip chain, zero for stock UV-only edits |
| Shader | 2,048 | Up to three outputs, compact graph JSON and existing expression limit |

## Batch selection

[Masonry](../../src/render/world/masonry.js) already merges primitives by material. [The repetition check](../../src/render/world/repeated-boxes.js) considers unplotted interior layouts at construction. Keep merged batches if the material already exists, the builder has a variable floor, the artist corrected that batch, a custom tile changes mapping, or sizes and projected UV phases disagree. Otherwise four or more identical unrotated overhead boxes separated by whole tile widths use one Three.js InstancedMesh. Per-instance translations and quantized tints retain the original shading. The group owns and releases both the instance buffers and box geometry. Lights keep their existing selector. The native editing mesh stays expanded so Blender can address each vertex. The renderer still uses the original cutaway, shadow and weathering material.

## Verification and rollback

[The browser harness](../../tools/art-browser.mjs) uses deterministic poses and the existing [asset route](../../tests/asset-budget-browser.mjs). [The comparator](../../tools/art-compare.mjs) runs the same candidate twice per profile, once with the packed defines disabled and once enabled. Chrome resolves loopback locally. A fresh optimizer cache is removed after each run. A 256×144 RGB sample fails if mean absolute channel error exceeds 0.5 on an eight-bit scale or more than one percent of pixels differ by over 12 in any channel. Reject blank references, browser errors, extra calls, triangles or WebGL storage relative to the source case. The existing absolute asset budgets cover the first two stops. Compare Meridian against its paired source. Optional PNG baselines also detect shared changes across revisions.

The [Blender button](../../tools/blender-workshop.py) checks the current draft token before running browser work and verifies source revisions again afterward. A failed check cannot publish. Reopen the prior source or use the latest protected history entry to roll back artwork. A missing cache needs no recovery. For a renderer defect, keep the affected override out of the accepted record pending a fix and rerun both paths.

**Non-executable acceptance example for device approval.** Given a reviewed candidate on the target Android hardware, when a tester repeats the three stops and enters the edited encounter, then input, warning readability, frame pacing and thermal behavior must meet the existing device release criteria. Retain the device and build identity with the observations. Browser emulation alone cannot satisfy that review.

## Callback timing

[DD-097](../requirements/DD-097-visual-sync.md) measures elapsed time at callback entry. Browser animation timestamps may predate the screenshot itself. Report that initial age separately and include all twenty draw intervals, even when the first draw stalls.

The [browser sampler](../../tools/art-browser.mjs) records CPU elapsed time around the capture and age at callback entry from the same clock. They overlap. The [comparison](../../tools/art-compare.mjs) preserves the source and packed median, p95 and maximum arrays and adds separate capture and timestamp ages. [Blender](../../tools/visual_workshop.py) shows packed p95, maximum and both setup figures. These short intervals include scheduling and driver waits. The instrumented asset route measures neither scanout nor GPU-only time. Use [the moving crowd](../evidence/crowd-pacing.md) to check live changes separately.
