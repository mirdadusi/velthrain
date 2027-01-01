---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 6 · Character edits on the existing runtime rig

[DD-097](../requirements/DD-097-visual-sync.md) · [Workshop ownership and rollback](blender-workshop.md) · [Artist guide](../guide/character-workshop.md) · [Results and limits](../evidence/character-workshop.md)

## Data ownership

[The character scenes](../../tools/blender-character.py) extend the direct editor. A fresh scene reads accepted values, bind geometry, vertex identity and joint order from the game exporter. [The same record](../../src/render/art-edits.json) accepts optional `actions`, `expressions` and `equipment` dictionaries in addition to the three original families. Old records need no migration. Each reviewed entry replaces its named slot. Null removes an override. [The coordinator](../../tools/visual_workshop.py) includes the new tools in draft revision checks and the existing 512 KiB compact record limit still applies.

[The reviewer](../../tools/art-review.mjs) validates the [character schema](../../tools/character-review.mjs), regenerates the role signature from ordered joint names, parents and inverse bind matrices and checks mesh identities against candidate gear. Vite verifies again. A body correction on an old staff can become invalid when a socket replacement changes the suit. Reject the combination before applying it. The game owns movement, collision, appearance IDs, combat, spell origin, cancellation and server time. Nothing is written to a player profile or a network message.

## Action slots

Each role and motion has a named Blender action such as `mage-Run`. The library stores a rig signature and tracks of bone name, local XYZ axis index and 2–48 keys. A key holds time, angle in radians, left and right handle positions and Linear or Bézier interpolation as in [direct editing](direct-art.md). Curves span 0–100 with zero endpoints and monotone time. Keep neighbouring keys at least one frame apart. Reject unknown channels and duplicate axes. Budget 45 channels per action and 192 across the library. Reusing an action through Blender's Action Editor copies the compatible rotation channels into the target slot on acceptance.

[The compiler](../../src/render/actors/character-art.js) samples each active axis at 65 normalized points using the same offline Bézier inversion as the wrist editor. The build drops handles and inactive families. [The actor](../../src/render/actors/actors.js) resolves channels against its bones once and reuses an Euler and quaternion. Interpolation between samples is approximate. Blender XYZ local rotations use Three's intrinsic ZYX convention. The procedural pose supplies a fresh base. Pelvis offsets precede the foot solver. Lower leg offsets follow it, scaled by a swing window and speed on the ground. A jump permits airborne offsets. Existing transition blending remains last.

The controller selects hit, cast, jump, talk, run or idle in that order. Hit and attack use remaining fractions. Spell slots begin at 55 percent and end at completion. Run follows stride, jump follows strength, talk uses a 4.87 second cycle and idle uses two seconds. Death and frozen poses suppress adjustments. Contacts and trajectories still need visual inspection. These are additive rotations on 15 shared joints. No root tracks, rest rig replacements, arbitrary retargeting, custom constraints, equipment event tracks or full replacements of gameplay actions are loaded.

## Expressions

The key is an existing mage head pattern including form and portrait detail. Each accepted face stores its subject, bind digest and sparse `[id, dx, dy, dz]` rows for Speech, Blink or Cast in local game metres. Reject unknown or duplicate IDs, more than 2,048 rows per expression, displacement above 25 mm and more than 262,144 vertex-target pairs on one face. The basis stays fixed. The game creates relative morph position attributes only for authored targets and charges those arrays to the [pattern cache](../../src/render/actors/pattern-cache.js). Separate actors share the geometry and keep their own weights. The jaw, blink and attack envelopes drive these weights. The study exporter includes weight tracks. A compact index view shares the attributes. A separate portrait or distant head has its own identity. Normal and shelter data come from the neutral surface. The GPU can allocate a morph texture per geometry view. Inspect memory and shading on real hardware before release.

## Socket geometry

A `staff0`–`staff7` entry replaces that weapon tier at hand1. A `badge0`–`badge7` entry adds a chest accessory for that armour tier at the spine. Store the rig signature, local points, full and reduced triangle indices, linear RGB and metal fraction. Validate counts, oriented edges, vertex fans, triangle area, net signed volume and socket bounds on each detail level. A shaft must cross near the palm and approach the spell marker. These checks do not prove absence of self-intersections, clipping or disconnected parts.

The existing Three meshoptimizer simplifier runs offline at successively more conservative ratios. Use the checked full surface if none is suitable. The [actor builder](../../src/render/actors/actors.js) appends positions, one rigid joint per point, finish and pigment before normals and shelter. Badge triangles precede the inspection cutoff. Staff triangles follow it. The [compact index builder](../../src/render/actors/patch-index.js) reuses the vertices with the supplied low indices. Reduced and [distant suits](../../src/render/actors/plating.js) drop unused high-detail points. The existing draw and shader cover both sockets. The original bind-mesh path still limits painted vertices to three normalized influences. Body and face topology stays fixed.

## Further acceptance scenarios · non-executable

* Given a remeshed robe, when a future importer replaces the flexible suit, then require correspondence for UVs, finish tags, material boundaries, normalized weights, seams, the inspection cutoff and every detail level. Reject if a required mapping is absent.
* Given a new skeleton or an authored root path, when the clip is interrupted or a client reconnects, then preserve game positions, contacts and socket events across frame rates before enabling that importer.
