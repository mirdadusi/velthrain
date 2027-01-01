---
id: DD-097
type: requirement
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Edit the same visual settings in code and Blender

An artist and a developer can take turns adjusting a supported visual property. The next editor opens the last accepted value, with its unit, target and limits. Neither editor silently discards a pending edit. A game built from those values works with Blender absent. Existing players keep the same saves, movement, timing, collision and network behavior.

## Direct Blender editing

Keep the original vertex identity and rig when a designer moves a bind vertex or paints weights. Protect the release and end of an action when editing its recovery envelope. Accept a bounded shader network without allowing executable text. Reject incompatible source revisions before writing. Run the same builders in the preview and the game. Keep new work out of the default frame loop. See [the editing contract](../design/direct-art.md).

## Phase 5 · Review a Blender session

The [Mac launcher](../design/blender-workshop.md#local-readiness) must detect missing authoring dependencies before opening Blender. A local readiness check must read the real catalogue without opening the editor, downloading software or editing the project.

**Manual acceptance example, outside the BDD runner.** Given a web-only extraction with the runtime but no development dependencies, when an artist starts the workshop, then explain which project folder to use and stop before starting Blender. Given the prepared development tree, when the artist runs the check option, then report that the catalogue is available without opening a window.

An artist can save and reopen a draft, compare pending changes with accepted art, validate them together, try the existing game in an isolated local world and explicitly accept or undo a reviewed batch in Blender. Refuse overlapping edits, hidden controls and stale inputs. A preview, failed check or cancelled review must leave source and existing worlds intact. See [workflow design](../design/blender-workshop.md).

## Phase 6 · Character authoring

Let artists reuse local skeletal actions on compatible rigs, shape expressions for a shared face and replace socket-bound equipment with validated topology. Preserve the actor clock, root motion, gameplay events, rig and original material batching. Reject unknown joints, stale faces, invalid weights and unsafe equipment before publication. Leave unedited builds free of character authoring data. See [the character contract](../design/character-workshop.md).

## Phase 7 · Materials and world authoring

Let artists round-trip painted or baked colour, tile UVs, local relief and ground masks, modular details, lights and presentation curves through the same review. Show collision and interaction guides. Reject unsafe placements, torn borders, invalid textures and unbounded timing edits. Keep world authority, weather events, movement, camera accessibility and simulation clocks unchanged. See [world design](../design/world-workshop.md).

## Phase 8 · Compile and compare production art

Recompile changed subjects locally and reuse matching compiled data only after validation. Keep editable sources lossless. Report asset budgets in Blender and reject over-budget candidates before publication. Pack geometry and motion for the renderer. Preserve material batches and use instancing only when it saves buffers without splitting a draw or altering mapping, cutaways or identity. Compare rendered frames and costs at desktop and mobile settings. See [production design](../design/art-compiler.md).

## Phase 9 · Separate capture delay from drawing

Show [capture and live timings](../design/art-compiler.md#callback-timing) for each comparison. Count every measured draw including the first. Keep real outliers in the maximum.

## Acceptance criteria

The [source values](../../src/render/visual-values.json) cover [world and actor controls](../guide/visual-catalogue.md) as well as Meridian and Dhoram. A changed brass value needs a newly reviewed GLB before release. A colour proposal can change only existing, reviewed six-digit drawing values in one unchanged file. An artist can replay a sampled study. Importing its geometry, timeline or property names never authorizes gameplay changes.

```gherkin
Scenario: A late screenshot callback followed by a real stall
  Given the accepted visual values for Meridian and Dhoram
  When the capture callback is 250 milliseconds late and a later frame takes 260 milliseconds
  Then report the capture delay separately and retain the complete live stall

Scenario: Recompile one changed subject
  Given the accepted visual values for Meridian and Dhoram
  When the artist changes only a daylight key between two builds
  Then only daylight is repacked and the reused gesture returns to rest

Scenario: Keep repeated decorations in one draw
  Given the accepted visual values for Meridian and Dhoram
  When the artist repeats an aligned row of uncorrected plaster details
  Then the details share one box and preserve their individual positions

Scenario: Preserve the shared terrain border
  Given the accepted visual values for Meridian and Dhoram
  When an artist sculpts a tile seam and then an interior point
  Then only the interior relief can enter the terrain buffer

Scenario: Keep world lighting on the game clock
  Given the accepted visual values for Meridian and Dhoram
  When an artist keys a daylight gain at noon
  Then daylight samples the gain and returns to neutral at midnight

Scenario: Keep a keyed gesture on the game clock
  Given the accepted visual values for Meridian and Dhoram
  When an artist keys a head rotation on a reusable action
  Then its midpoint follows the key and both endpoints return to rest

Scenario: Reject unsafe equipment topology
  Given the accepted visual values for Meridian and Dhoram
  When an artist removes a triangle from a socket mesh
  Then the open equipment surface cannot enter a build

Scenario: Detect an overridden finish before accepting a session
  Given the accepted visual values for Meridian and Dhoram
  When the artist adjusts stone roughness under a linked roughness graph
  Then review identifies the override and allows a tint-only graph with the same slider

Scenario: Build the instrument floor from the shared size
  Given the accepted visual values for Meridian and Dhoram
  When the observatory builder lays the floor
  Then twelve square inlays use the accepted size inside the original bronze surrounds

Scenario: Catch an outdated baked material
  Given the accepted visual values for Meridian and Dhoram
  When the reviewed collar is loaded through the game mount
  Then the brass matches the accepted roughness and the tilt lasts four seconds

Scenario: Tune a material without splitting the room
  Given the accepted visual values for Meridian and Dhoram
  When the masonry kit finishes a stone and metal prop
  Then each finish uses its accepted roughness in a single batch

Scenario: Rehearse all five spell recoveries
  Given the accepted visual values for Meridian and Dhoram
  When the artist samples the five gestures at three frame rates
  Then an adjusted Fireball wrist changes recovery alone and keeps the early cast and gesture clock

Scenario: Rebuild a painted suit
  Given the accepted visual values for Meridian and Dhoram
  When the artist moves a vertex and paints three joints on a shared suit
  Then its bind mesh keeps the identity and the shader receives only three weights

Scenario: Shape a cast envelope and a material
  Given the accepted visual values for Meridian and Dhoram
  When the artist shapes a recovery and adds a facing term to stone
  Then the recovery stays within its window and the shader uses a bounded expression
```

### Milestone acceptance plan

**Non-executable review examples.** The four milestones share [one editing model](../design/visual-sync.md). Each milestone must prove both directions for every newly supported field. A model that opens in Blender has only passed the import check.

1. **Native authoring and baseline.** Given a reviewed model and an external reference cube, when an artist reopens the Blender master and exports the target collection, then the cube stays out, object and action identities survive, and both game mounts agree with the baseline. A missing first pose must be reported even for a four-second clip.
2. **Shared values and validation.** Given the collar brass at 0.31, when code sets 0.40 and an artist refreshes, changes it to 0.45 and submits, then the reviewed source reads 0.45, regeneration preserves it and another refresh has no pending change. If code has since changed the value to 0.37, preserve both edits for review and write nothing.
3. **Procedural world.** Given the twelve Meridian marks, when code and Blender adjust the same width in succession, then a fresh build and a fresh scene use the accepted size. Preserve count, centres, materials, room offsets, backing, batches, collision and routes. Reject a moved interaction point even if other fields are valid.
4. **Actor and animation.** Given Fireball at the same breathing phase, when the wrist recovery changes in either editor, then the other editor sees the same radians, the early pose at 175 ms is stable and the recovery at 300 ms reflects the change. Damage, cancellation, cast origin at release and cooldown remain simulation decisions. Reject unknown rig versions and unresolved sockets.

**Additional non-executable review examples.** Given a shared resident profile, when an artist changes its jaw, then compare every derived resident in conversation and at street distance. Accept only if the mouth and teeth remain aligned and the portrait stays framed. Given a colour used for danger, when a new swatch is accepted, then verify the warning remains distinguishable on Low and Ultra, with reduced effects and on a phone. Given a transformed study mesh, when the artist exports, then only changed panel values appear. Reject a proposal that attempts to move a door or alter a cast duration.

**All phases.** Given an unchanged model, when the artist repeats an export and reload, then the normalized values and sampled result agree without rewriting source or triggering a build. Given an invalid proposal or cancelled review, when a developer reopens the source, then the previous accepted values and assets are intact. No authoring dependencies, background connection, frame polling or new player message may enter a release.

## Decisions

[Ownership, conflict handling and performance gates](../design/visual-sync.md) · [Blender workflow](../design/blender-workflow.md) · [Architecture boundaries](DD-027-repository.md) · [Existing collar](DD-068-prism.md) · [Motion study](DD-020-combat-detail.md)

[Phase 5 design](../design/blender-workshop.md) · [Workshop guide](../guide/blender-workshop.md) · [Blender panel](../../tools/blender-workshop.py) · [Coordinator](../../tools/visual_workshop.py) · [Dependencies](../../tools/visual-impact.mjs)

## Implementation

[Phase 8 controls](../guide/art-compiler.md) · [Compiler](../../tools/art-compiler.mjs) · [Binary readers](../../src/render/art-buffers.js) · [Instancing](../../src/render/world/repeated-boxes.js) · [Frame comparison](../../tools/art-compare.mjs)

[Phase 7 walkthrough](../guide/world-workshop.md) · [World panel](../../tools/blender-world.py) · [Review](../../tools/world-review.mjs) · [World renderer](../../src/render/world/world-art.js) · [Ground buffers](../../src/render/world/ground-art.js)

[Character panel](../../tools/blender-character.py) · [Character validation](../../tools/character-review.mjs) · [Playback](../../src/render/actors/character-art.js) · [Phase 6 guide](../guide/character-workshop.md)

[Direct editing walkthrough](../guide/direct-art.md) · [Panel](../../tools/blender-direct.py) · [Review](../../tools/art-review.mjs) · [Record](../../src/render/art-edits.json) · [Renderer](../../src/render/authored.js)

Use the [artist and developer procedure](../guide/blender-sync.md), [session panel](../../tools/blender-visuals.py), [proposal checker](../../tools/visual_sync.py) and [build transform](../../vite.config.js).

The [collar recipe](../../tools/prism-collar.py), [mount](../../src/expeditions/dhoram/prism.js), [observatory](../../src/render/world/interiors.js) and [motion solver](../../src/render/motion/choreography.js) are existing reference points. These links do not imply a shipping synchronization feature.

## Verification

[0.45.0 workshop and archive checks](../evidence/candidate-0450.md#workshop-readiness) · [Local readiness](../design/blender-workshop.md#local-readiness)

[Phase 9 evidence](../evidence/crowd-pacing.md) · [Refit and timing checks](../../tests/crowd-refit.test.js) · [Moving crowd](../../tests/crowd-profile.mjs)

[Phase 8 safeguards](../../tests/art-compiler.test.js) · [All-family trial](../../tests/art-compiler-browser.mjs) · [Measurements](../evidence/art-compiler.md)

[World round trip](../../tests/blender-world.py) · [World validation and playback](../../tests/world-art.test.js) · [Phase 7 results](../evidence/world-workshop.md)

[Phase 6 round trip](../../tests/blender-character.py) · [Character safeguards](../../tests/character-art.test.js) · [Results and measurements](../evidence/character-workshop.md)

[Phase 5 restart and recovery](../../tests/blender-workshop.py) · [Workshop results](../evidence/blender-workshop.md)

[Direct Blender integration](../../tests/direct-art.py) · [Validation checks](../../tests/direct-art.test.js) · [Direct edit evidence and limits](../evidence/direct-art.md)

The [BDD steps](../../tests/visual-steps.js) check the room, baked material, masonry batches and [spell poses](../../tests/visual-poses.mjs). The [binding checks](../../tests/visual-bindings.test.js), [preview sweep](../../tests/visual-preview.mjs) and [local Blender test](../../tests/visual-sync.py) cover different parts of the exchange. [Results and limitations](../evidence/visual-sync.md).

The [native Blender experiment](../design/blender-workflow.md#local-evidence) covers a subset of milestone one. The [existing prism tests](../../tests/prism.test.js) and [choreography tests](../../tests/choreography.test.js) guard specific runtime behavior. The [verification plan](../design/visual-sync.md#verification-and-release) separates these checks from future editor coverage.
