---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 5 · Local Blender workshop

## Local readiness

[DD-097](../requirements/DD-097-visual-sync.md) keeps the [launcher](../../Blender%20Workshop.command) local. Resolve the project from the launcher location. Check the Mac Blender executable and Node on the configured path. Ask Node to resolve the required Three.js exporter, Vite and WebSocket package before the GUI starts. The optional `--check` path also loads the real [catalogue](../../tools/visual-preview.mjs). Leave the full catalogue load on ordinary launches to the panel. Keep developer dependencies out of the web runtime and preserve the existing factory, offline and disabled auto-execution options.

## Draft and review

[DD-097](../requirements/DD-097-visual-sync.md) · [Artist guide](../guide/blender-workshop.md) · [Shared values](visual-sync.md) · [Direct edits](direct-art.md) · [Verification](../evidence/blender-workshop.md)

[Phase 8](art-compiler.md) adds per-subject budgets and an optional paired browser comparison for a reviewed draft.

[Phase 7](world-workshop.md) reuses the same review for tile colour, mapping, terrain patches, layout modules and presentation curves.

[Phase 6](character-workshop.md) adds action, expression and equipment slots to this transaction.

## Ownership

The [Mac launcher](../../Blender%20Workshop.command) starts the [existing session](../../tools/blender-visuals.py). Its [Workshop panel](../../tools/blender-workshop.py) collects the active workspace's numeric proposal, one palette file and explicitly included [direct scenes](../../tools/blender-direct.py). Opening another workspace preserves the old scenes. The game has no dependency on Blender, service, polling or new message for this workflow. The existing source records and generators remain authoritative. The [offline compiler](art-compiler.md) packs accepted data when building. Publication remains explicit.

The [offline coordinator](../../tools/visual_workshop.py) stores immutable JSON draft snapshots and local history beneath the Blender configuration folder. The absolute checkout path determines the storage key. Only the running session owns the review token. Saving a .blend cannot authorize a write. Resuming a draft starts from regenerated geometry, reconstructs the supported values, direct brushes' resulting vertex records, curves and shader expressions, then compares a new export with the saved proposal. Unsupported scene content and editor layout are outside this model.

## Review and conflicts

1. Hash the files in src and the participating tool scripts at refresh. Bind the direct scenes to the workspace revision. Refuse overlapping direct keys and conflicting revisions. Resume after an unrelated source change can revalidate against current inputs if the numeric record, direct record, collar, affected colour file and tools still match. A previous approval never follows a resumed draft.
2. Copy source and the selected tools into a temporary directory. Reuse local Node dependencies. Apply the existing direct and palette checkers to that copy and validate numeric changes with the shared schema. Rebuild any changed brass using a clean offline Blender and check both mounts and the original geometry before including the GLB.
3. [Inspect the combined result](../../tools/visual-impact.mjs) using the existing build-time binding parser. Report each changed control's consuming files and reject a slider masked by a finish expression. Recheck all stored mesh fingerprints with the candidate values and colours. A change to generated bind geometry can invalidate a previously valid correction. The UI shows counts and examples. A file dependency cannot identify every visible instance of a shared pattern.
4. Bind the review to the draft and resulting file digests. Recompute the candidate on acceptance and compare again under a checkout-specific writer lock. Allow only the two source records, verified collar and enumerated palette destination. A change to the study selection also requires a fresh review.

## Recovery

Record the previous bytes and resulting digests privately before replacing any file. Replace each file separately with a sibling rename after rechecking its bytes. Reverse already replaced files on ordinary failure if their current bytes still match. This gives per-file atomic replacement. There is no cross-file filesystem transaction. A concurrent text editor, another Blender configuration and the older single-proposal CLIs do not participate in this lock. Stop other writers during acceptance. Avoid consuming a partially updated batch from a running build.

The latest history entry owns rollback. Check each affected file, verify the stored originals and validate the reconstructed combination in isolation. For RGB changes rerun the six-digit proposal and compare the resulting file digest. Check a restored collar against its geometry and numeric source. Preserve later changes to other files. Reject conflicting later edits to any destination. An interrupted write or undo leaves a pending journal. Recovery allows each file to be at either recorded revision and refuses unknown bytes. Private history is local trusted working data. Back it up with the project if needed and never import someone else's history.

## Preview lifetime

Study comparisons call the same disposable GLB exporter on the current source or combined candidate. The separate browser preview runs a copy of the [development server](../../server.js) with its Vite cache and temporary world isolated. The launcher binds to 127.0.0.1, removes inherited hosting settings and opens only its own address. No tunnel, LAN flag or existing save directory is used. Stop, relaunch or normal Blender shutdown closes the child and removes its temporary project. The child also listens for the parent pipe closing. A forced exit can leave temporary files. Browser storage for the temporary origin follows browser policy. The preview is a snapshot. Restart it to test a later edit.

## Further acceptance examples · non-executable

* Given two drafts editing different properties of one material, when a future merge tool combines them, then show both input graphs and require an explicit choice wherever both edit the same socket. Today overlapping direct targets fail.
* Given a linked object used in several outfits, when a future impact view lists instances, then include every independently generated detail level and portrait and demonstrate the result on a representative device. The current review lists consumers, shared keys and sample changes.
