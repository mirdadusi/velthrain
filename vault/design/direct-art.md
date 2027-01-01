---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Direct Blender edits

[DD-097](../requirements/DD-097-visual-sync.md) · [Shared editing model](visual-sync.md)

[Phase 6](character-workshop.md) adds separate character entries for motion layers, facial expressions and socket meshes. The original bind and wrist paths below keep their own validation rules.

[Phase 5](blender-workshop.md) can now collect these proposals with values and colours and persist them as local drafts. The standalone direct proposal contract below remains available.

Keep the game builder authoritative for topology, rig, coordinates and cache identity. Store sparse bind-space corrections before normal and shelter calculation. Recheck the underlying mesh before accepting a patch. Only three named skin influences fit the existing actor shader. Preserve index buffers, UV projections, surface tags and shared geometry. Keep damage, clocks, cancellation and collision entirely in the game.

Edit recovery as a normalized curve inside the existing solver. Bake it before deployment. Translate only a small, bounded set of material nodes into the existing physical shader. Never accept arbitrary shader text. Use explicit review and a single source transaction for direct edits. Compare a default build against the same source before enabling any new art.

## Source and build

The [direct panel](../../tools/blender-direct.py) opens a separate scene using the [real builders](../../tools/visual-preview.mjs). No installation, external process left running or game connection is required. The session owns the original mesh snapshot and reads the accepted source anew for each editing scene. Opening another scene preserves pending work. Closing Blender loses unsaved proposals. Delete old scenes through Blender when finished. The session drops references to deleted scenes on the next open.

[art-edits.json](../../src/render/art-edits.json) is the authoritative record for these three kinds of changes. Keep it empty until art is accepted. Developers can edit it in place. The [review CLI](../../tools/art-review.mjs) accepts a `velthrain.direct/1` document containing a revision and replacements under `changes.meshes`, `changes.curves` or `changes.shaders`. A null entry removes that correction. Each entry replaces the entire previous entry at its key. A multi-file review requires disjoint keys and one revision. The digest covers the exact accepted record and numeric source bytes. A separate regenerated pattern fingerprint protects bind geometry and rig. It does not version every script or label.

Validate all families and regenerate every corrected pattern in a fresh local Node process during review and build. Reject unknown categories, incompatible geometry, unlisted study targets, stale revisions, invalid values and oversized records. Acceptance creates an exclusive sibling staging file, compares the revision again and renames into the one fixed destination. An external editor does not participate in this lock. Save first. No command modifies a GLB, style sheet, game save, host rule or executable source. The direct exchange is independent of the existing [numeric and palette proposals](visual-sync.md).

[Vite](../../vite.config.js) provides constant definitions containing only necessary correction rows, sampled tables and generated shader fragments. The [runtime helpers](../../src/render/authored.js) use the same schema for native Node fixtures. When empty the constants are null and the production bundler removes the branches. There is no per-frame tool lookup, network fetch, scene parser or Blender dependency. Changed art does have a cost. Budget and inspect it separately. The initial local limits are 32 corrected patterns, 4,096 rows per pattern and 512 KiB of compact ASCII JSON across all families.

## Vertex correspondence and lifetime

* The key is an existing outfit or head cache key, or a specific creature, wagon, waystone part or static room and material batch. A subject descriptor lets the verifier reconstruct that pattern. The original bind positions, triangle indices, joint order, inverse bind matrices and skin attributes enter its fingerprint. Preview geometry carries two extra attributes for pattern identity and original vertex index. They exist only in the temporary GLB. The importer may drop unused vertices. The retained set must exactly match the index buffer. Four hooves need unique export labels. The actual rig keeps its original names.
* Each sparse row is `[id, positionOrNull, weightsOrNull]`. Absolute coordinates are in the unscaled local game mesh, in metres. Convert Blender (x, y, z) to game (x, z, −y). A moved point must be within 0.08 m of the generated point. Weights are positive, normalized pairs of joint index and weight. The [three-influence shader](../../src/render/actors/surface-detail.js) leaves the fourth lane empty. Reopening starts from a clean generation and overlays saved rows. A session fingerprint guards original face loops, edge endpoints, IDs, groups, local mesh transform and rest bones. Accept no replacement skeleton, action or topology.
* [Actors](../../src/render/actors/actors.js) apply sparse changes to the private builder arrays before normal and shelter work. Shared renderers reuse the cache entry and existing lower-detail index path. Separate lower-detail generators and unselected portrait variants keep their own shapes. Wildlife applies corrections before normal generation. The [masonry kit](../../src/render/world/masonry.js) and [waystone](../../src/render/world/waystones.js) update affected normals over adjacent triangles in bounded preparation slices. This preserves untouched packed normals, UVs, plot IDs, indices, batching and ownership. Bounds follow the normal generation path. Fixed collision and interaction geometry do not follow the mesh.
* An accepted correction is shared by all users of that pattern. Check seams, thin triangles, occlusion, all armour variants and both cameras. The displacement limit cannot prove clearance. The village props sample mixes transformed parts from different instances and has no independent runtime batch key. It remains a reference.

## Recovery curves and shader graphs

Each [spell](../../src/render/motion/choreography.js) has an optional wrist lag curve indexed 0–4. A key stores frame, value, left handle x and y, right handle x and y, and the interpolation name. Linear and monotone-time Bézier segments cover 49–96 percent. The compiler inverts Bézier time with a bounded binary search and stores 129 uniformly spaced values. A cast uses two neighbouring samples and one linear interpolation with zero outside the interval. This approximates the curve between samples. Key handle modes become explicit handle coordinates. The existing scalar roll, pose blending, IK, action duration and damage rules still apply. The imported rehearsal action has no write-back authority.

Material edits target named masonry finishes or the actor cloth mask. A graph may contain a linear RGB multiplier, roughness and metallic. Expressions use finite scalars, Value, Facing, Add, Multiply, Subtract, Minimum and Maximum. Validate depth, operation count and socket types. The compiler supplies fixed operators and constants to Three's physical lighting stage after normal mapping. Facing uses the absolute normal to view dot product and Blender's default blend. Clamp final roughness to 0.055–1 and metallic to 0–1. No texture, uniform, pass or arbitrary source is accepted. Shader appearance still depends on the game renderer. Layout, node sharing, unrelated sockets, animation drivers and arbitrary node graphs are outside this exchange.

## Validation and rollback

[Executable examples](../requirements/DD-097-visual-sync.md) · [Negative cases](../../tests/direct-art.test.js) · [Blender round trip](../../tests/direct-art.py) · [Results and gaps](../evidence/direct-art.md) · [Artist guide](../guide/direct-art.md#export-and-review)

**Non-executable acceptance examples for future scope**

* Given a remeshed sleeve with new triangles, when a future topology importer receives it, then require explicit UV, finish, skin and lower-detail correspondence. Reject the entire candidate if any mapping is missing. Today topology changes fail.
* Given a replacement full-body action, when a replay is interrupted by death or a network correction, then the original clock and server events must still agree. Require tests of contacts, sockets, cancellation and reconnection before enabling clip replacement.
* Given a texture node tied to an image, when a future material compiler bakes it, then verify colour space, provenance, compact maps, texture memory and fallback. Unsupported graphs currently stay outside the import path.
