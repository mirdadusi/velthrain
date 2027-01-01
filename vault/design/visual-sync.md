---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# One visual value in code and Blender

[Direct editing](direct-art.md) extends the four phases with a separate data record for vertex and skin changes, wrist envelopes and shader expressions. The named fields, colour exchange and read-only rehearsal actions below remain available.

[DD-097](../requirements/DD-097-visual-sync.md) · [Native Blender walkthrough](blender-workflow.md) · [Visual inventory](../guide/visual-index.md) · [Architecture](../guide/stability.md) · [Checks](#verification-and-release)

[Phase 5](blender-workshop.md) adds persistent drafts, combined validation, an isolated game preview and guarded undo inside Blender. [Artist instructions](../guide/blender-workshop.md).

## Decision

Use **explicit refresh and reviewed changes**. Both editors work with one set of named visual values. A developer adjusts a source value in the repository. Blender refreshes that same value into its material, geometry control or animation property. An artist changes it in the scene and submits the difference for review. After acceptance the next game build and Blender refresh read the same source. The running game never connects to Blender.

**Local phases 3 and 4.** Use the [working panel](../guide/blender-sync.md) for the [bounded fields](../guide/visual-catalogue.md) and RGB swatches. The [study exporter](../../tools/visual-preview.mjs) calls the existing room, district, wildlife and actor builders in a short-lived Node process. For animated subjects it advances the builder at 60 Hz and samples transforms at 30 Hz. It keeps skin indices, weights, bind transforms and vertex colours, drops unsupported renderer channels and writes a temporary GLB. Blender imports it in a dedicated scene. Scrubbing can inspect a result. Only the supported values go back from this rehearsal panel. See [measurements and limitations](../evidence/visual-sync.md).

The [source record](../../src/render/visual-values.json) has 272 numeric keys. The [Blender panel](../../tools/blender-visuals.py), [review command](../../tools/visual_sync.py) and [build transform](../../tools/visual-bindings.mjs) share [bounds](../../tools/visual-ranges.json). A proposal carries format `velthrain.visuals/2`, a digest of all normalized numbers and changed keys with `from` and `to`. Version 1 proposals need to be recreated. The digest excludes scripts, geometry, formatting and repository history. Restart after tooling changes. The [bake](../../tools/prism-collar.py) and [candidate check](../../tools/check-collar.mjs) remain separate. A failed bake blocks release via DD-097 and leaves the accepted source for correction.

**Colour exception.** [The colour tool](../../tools/visual-palette.mjs) offers original six-digit literals from drawing files, including repeated uses of the same colour. A `velthrain.palette/1` proposal identifies one enumerated local file and its exact text digest. Each edit must match an original candidate, UTF-16 offset and old digits. The CLI recomputes candidates, permits six replacement digits per site, rechecks the file and uses exclusive temporary creation and rename. Repeated application requires a fresh revision. No general source text is accepted. Selected JS changes can be rehearsed through a module load hook in the temporary Node process. CSS stays in the browser. The [binding tests](../../tests/visual-bindings.test.js) guard against host or simulation targets. A syntactic RGB match cannot establish design intent. Review the affected drawing and contrast before accepting.

## Four phases

| Phase | Deliverable and first example | Gate to proceed |
| --- | --- | --- |
| 1 · Native authoring | Keep a clean Blender master, a separate reference collection and a saved GLB export. Document identity, units and editable fields before adding controls. Start with [Sada’s collar](blender-workflow.md#first-edit-in-blender) | Reopen and reproduce the reviewed model. Retain the 0–96 frame action, materials and both mounts. Prove a wrong name and clipped first pose can be detected. The [native trial](blender-workflow.md#local-evidence) established the baseline |
| 2 · Validation and two-way editing | Move one supported property to one declarative source. Reuse Blender’s exporter. Add a check for the resulting GLB with the game’s loader. The first field is Hammered brass roughness | Demonstrate code → scene → reviewed source → regenerated GLB → both mounts. Show a no-op, stale edit, bad target, reset and recovery. No second editor or server. Add an optional Blender panel only for repeatable operations |
| 3 · Procedural world | Shared finishes, tiling, markings, props, wildlife, regional animation, light and texture inputs. Rebuild a representative study or inspect in the game | Preserve batches, walkability, exits, interactions, bounds and streaming. Check shared finishes across buildings. No world coordinates in proposals |
| 4 · Actors and motion | Tune five recovery vectors and rolls, speech, gait, recoil, clothing, resident profiles and encounter accents. Rehearse a skinned model and [compare Fireball](../guide/handcraft.md#4-settle-the-wrist-after-fireball) | Compare cast timing at 30, 60 and 120 Hz, early and late tip positions, both hands, equipment and cancellation. Check another client before release. Rig or weight replacement needs a separate compatibility contract |

A new family joins through the same review path. The milestone number describes dependency order. A successful material trial does not qualify a world or rig adapter for release.

## What is authoritative?

| Information | Single owner | What the other editor sees |
| --- | --- | --- |
| Supported numeric and colour fields | Numeric record or original six RGB digits in the owning file. Store each accepted value once | Typed control or swatch. Studio choices such as motion, appearance and equipment select the test subject only |
| Algorithms, branches, seeds, shader programs, inverse kinematics | Existing code | A reference mesh, sample or exposed parameter. Never attempt to infer the original generator from evaluated triangles |
| Free sculpt, UVs and authored keys | One designated artist master, or a generating recipe when the shape is procedural | Reference geometry or a reviewed asset. A topology edit is a distinct art change. It cannot be represented by a scalar change |
| Sockets, collision, routes, saves, damage and authoritative time | Simulation, world and existing game attachments | Read-only references. Never accept these from scene names, custom properties, markers or a downloaded model |

The [recipe](../../tools/prism-collar.py) reads roughness offline. [Vite](../../vite.config.js) expands direct `artValues.field` references to validated numbers at build time. The transform removes the import from game modules. Native Node fixtures read the source record. A formula change requires developer review. To add a field, select an existing visual constant, specify a unique key, unit and limits, add the direct read, update the catalogue and prove both an edited example and default build parity. Keep actor identities, shared seeds, budgets and timing out of this record.

## What happens when both editors work?

The following is the review contract. Today the tools reject conflicts and keep the pending edit. The reviewer compares the proposal with the current source manually. Numeric and colour proposals have independent revisions and acceptance steps. A single transaction across both files, automatic merging and a graphical three-way comparison remain future work.

1. **Open.** Choose a known target, such as the Dhoram collar. Read the source format version, stable target ID, editable fields, units, limits, base values and revision of the relevant inputs. Fingerprint actual content, including local edits. Git HEAD alone misses uncommitted changes. Bind by ID within the right collection. A duplicate target is an error.
2. **Refresh.** Show the source value, local value and pending changes. With no pending change, update controls and rebuild only that preview. If an artist has unsaved edits, offer a comparison and preserve the scene until the artist chooses to discard or reapply. Do not refresh on each frame or every file save.
3. **Propose.** Emit only changed fields with version, target, base revision, old and new values. The receiver chooses the destination from an allowlist. Reject unlisted file paths, executable expressions, duplicate keys, unknown fields, wrong types, out-of-range values and non-finite numbers. Use documented per-field precision so Blender float storage cannot create a spurious change.
4. **Review.** Compare all three values. From 0.31, code changes brass to 0.40. Refresh, set 0.45 in Blender and compare 0.40 → 0.45. If another developer has changed the source to 0.37, stop and show base 0.40, current 0.37 and proposal 0.45. Reopen current source and intentionally reapply if warranted. Treat an already accepted identical change as a no-op. No automatic last writer wins.
5. **Accept.** Validate the whole proposal in a disposable copy. Recheck the revision at acceptance. Use a single reviewed source change and retain unrelated edits. Prefer a reviewable patch over automatic writes from Blender. The review command serializes its own writers with an exclusive lock and replaces one source file atomically. Save editors first. A concurrent external writer is outside this lock. Never publish partial derived outputs. A failed bake leaves the previous approved package available.
6. **Regenerate and reopen.** Reuse the normal recipe and source paths. Reopen from clean state and compare the semantic result, including sampled poses. Repeat once and expect an empty change. Keep verification and provenance separate from numeric equality. Even an unchanged GLB re-export can have a new digest.
7. **Undo.** Before acceptance, discard the proposal only. After acceptance, reverse the reviewed fields against the current revision, regenerate affected outputs together and verify the previous result. If the record changed again, review the reversal as a new change. Do not restore an entire workspace or edit a player save.

## Coordinate and time conventions

Use metres, radians and seconds. Use scene-local IDs, one explicit origin and Y-up game coordinates. Native GLB conversion handles the axis change. For separate data, map game (x, y, z) to Blender (x, −z, y), and Blender (x, y, z) back to game (x, z, −y). Check an asymmetric point and an oriented reference before accepting transforms. Apply the region translation once. Keep widths as local measurements independent of object names and evaluated scale.

For animation keep the original normalized phase and sample with the game clock. In Fireball, elapsed fraction is 1 − cast. The wrist recovery starts at 49%, peaks at 67.5% and ends at 96%. Blender frame rates are a viewing choice. A changed marker cannot move a release, a server hit or the staff socket. See [motion ownership](../guide/visual-motion.md) and [rig construction](rig-construction.md).

## Verification and release

**The authoring path ends before play.** Keep schema validation, hashing, history, file access, extension registration, previews and diagnostics in local tools. Keep the normal game independent of Blender, including automated builds. A Blender-dependent check can be a separate local authoring test. Record when it was unavailable.

| Gate | Measure against the same source with original values | Reject if |
| --- | --- | --- |
| Architecture | [Source audit](../../tools/code-atlas.mjs), generated source map, [DD-027](../requirements/DD-027-repository.md), actual release dependency graph and network requests | Any editor dependency, watcher, new runtime data fetch, general registry scan, added game protocol field, startup editor work or dependency cycle |
| Runtime | Inspect generated output and profiles. Compare identical presets, same device, cold and repeat visits, first turn, standing, walking, combat and crowd. Record draw calls, triangles, texture uploads, GPU memory estimates, allocations, p50/p95/p99 frame times and longest gap | A scalar-only change adds geometry, material variants, resources, per-frame allocations or repeated lookup. Investigate sustained timing changes beyond matched baseline variation before acceptance |
| World and rig | Compare counts, transforms, batching, origin, walkability, occlusion, first visit, re-entry and teardown. Check [cast studies](../requirements/DD-020-combat-detail.md), gameplay and two-client replay | New per-instance resources, leaked clones, changed collision, drift, hit timing, cooldown, saved identifiers or network behavior |
| Source and delivery | Rebuild from clean input. Recheck rights, mobile variants, source hash, fallback and reversibility. Run [workflow checks](../workflow.md), then the [frame comparison](../guide/frame-time.md#compare-the-same-browser-route) where production changes | Stale derivatives, unexpected downloads, missing fallback, unexplained output changes or inability to reproduce without an editor process |

Initial budget for authoring overhead in production is **zero** added requests, editor bytes, per-frame allocations and simulation messages. Changes to asset size or visual complexity require their own measured budget. No new frame-rate claim follows from a static dependency check. Keep physical-device gaps explicit.

**Rejected approaches.** Live synchronization introduces extra processes and ordering failures. Rewriting arbitrary JavaScript from a Blender scene risks damaging formulas and concurrent work. A mirrored renderer would duplicate the hardest performance-sensitive code. Local explicit refresh, a small typed change and verification in the real renderer address the requested workflow at lower maintenance cost.
