---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Use Blender as Velthrain’s 3D editor

[Project](../projects/velthrain.md) · [Editing matrix](../guide/visual-editing.md) · [Model requirements](../requirements/DD-068-prism.md) · [Asset ownership](visual-authoring.md) · [Workshop](../guide/art-workshop.md)

**Local implementation.** [The sidebar](../guide/blender-sync.md) now supports [shared controls](../guide/visual-catalogue.md), reviewed colours and sampled studies. [DD-097](../requirements/DD-097-visual-sync.md) covers the exchange. The native workflow below still applies to direct GLB work. The design options describe additional work beyond this panel.

**Recommendation.** Keep one 3D authoring environment, Blender. Use its saved collection exports and reusable materials first. Use Velthrain itself for final playback. The existing workshop is an optional comparison view. There is no need to build a desktop editor, operate a service or install third-party extensions for the tested collar workflow.

Start with [the first edit](#first-edit-in-blender). See [coverage](#what-can-move-into-blender), [alternatives](#which-integration-is-worth-maintaining), [one optional extension](#the-smallest-useful-extension) and [measured results](#local-evidence). This is an authoring proposal. Only the paths marked current or tested exist today.

## First edit in Blender

**Goal** — make the hammered brass less glossy without moving the crystal, hand or spell origin. Work on a duplicate in a local art folder outside the game and served directories. Keep a clean original and separate candidate folder. Do not aim any Blender exporter at the checkout.

1. Open a clean Blender file. Remove default objects. Set the scene to **24 fps**, **Start 0**, **End 96**. Use **File → Import → glTF 2.0** on a copy of the [real collar](../../src/expeditions/dhoram/prism-collar.glb). The workshop sample has the same names but different geometry and timing.
2. Select **PrismCollar** and move it into a new collection named **Collar** with **M**. Keep scale references in a separate collection. Preserve the pivot and action **PrismTilt**. Blender displays Z up and approximately 1.572 × 1.572 × 0.128 m. The exporter handles the Y-up conversion.
3. In **Material Properties** select **Hammered brass**. On the Principled BSDF change **Roughness** from 0.31 to 0.45. Compare in Material Preview under the same light. Leave Verdigris, Skyglass and the rotation keys alone.
4. Select **Collar** in the Outliner. In **Collection Properties → Exporters**, add **glTF 2.0**. Set a disposable output path ending in `.glb`. Choose binary GLB, +Y Up, Animation Mode **Actions**, **Always Sample Animations**, step 1. Disable lights, cameras and compression. If using **Limit to Playback Range**, check **0–96** again. Without a range limit ensure the action itself spans 0–96. Avoid extra actions and duplicate names.
5. Save the editable `.blend`. After reopening, check the destination. Use the collection’s export button, or **File → Export All Collections** when every configured destination is disposable. Repeated exports can overwrite those destinations. No custom Python is required. See [collection exporters](https://docs.blender.org/manual/en/5.0/scene_layout/collections/collections.html) and [glTF export](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html).
6. In the [existing workshop](../guide/art-workshop.md#1-compare-a-file-against-the-mage), open the candidate. Confirm one collar, three material groups, 2,752 triangles and four seconds. Check the first two frames, 1 s, 2 s and the loop seam. Eight jewels make a 45° turn look continuous. For a material-only change compare pose against the original at the same instant. Check the reference objects stayed behind.
7. For release review use the [two-mount procedure](visual-authoring.md#the-model-boundary) in an isolated game copy. Compare day and night, miniature clearance, quest interaction, fallback and Low detail. Review provenance and the new digest in the [rights process](../guide/commercial-readiness.md). Opening a file in Blender or the lab never publishes it. To undo, remove the trial export and revert the material or reopen the clean master. If a disposable game copy was changed, discard it.

**Choose one editable source per asset.** The current [recipe](../../tools/prism-collar.py) generates the original from scratch. It cannot consume a hand edit. For a future accepted design choose either the updated recipe or a versioned, backed-up local Blender master with the recipe documented as historical. Record owner, master revision, Blender version, export settings, output hash and license. Never reconstruct editable nodes or constraints from a delivery GLB. Keep game builds independent of Blender.

## What can move into Blender

| Family | What an artist can do | What Velthrain actually reads |
| --- | --- | --- |
| [Rigid accessories](../requirements/DD-068-prism.md) | Model, bevel, UV, assign materials and animate rotation. Use one collection per deliverable | **Tested today** for one GLB. The [mount](../../src/expeditions/dhoram/prism.js) clones one named subtree and samples its root rotation at world time. Station scale 1, staff 0.17. Root translation and scale are replaced. Other animated tracks do not follow. Arbitrary new sockets need a game change |
| [Stone, cloth, banners and face sheets](../guide/visual-editing.md#image-matrix) | Use Image Editor, Texture Paint, UVs and baked maps. For stone start with a plane, tiled UVs and the original 1K pair. Set colour to sRGB and normal to **Non-Color → Normal Map → Normal**. Save painted images separately. Preserve crop, orientation and alpha | **Current image paths.** Export copies in the expected formats. Preserve OpenGL normal direction. Check both wall and menu. Regenerate [compact derivatives](../requirements/DD-054-streaming.md) and portraits through their existing paths when relevant. The 512 tiles are already flipped. Face painting on the exact procedural head needs a UV reference export first |
| Reusable props, temple kits, trees, gates and ornament | Organize approved materials and collections with the [Asset Browser](https://docs.blender.org/manual/sl/latest/editors/asset_browser.html). Expose radius, count or profile through [Geometry Nodes inputs](https://docs.blender.org/manual/en/3.4/modeling/modifiers/generate/geometry_nodes.html). Export evaluated geometry from a duplicate and check triangle count | **Preview today.** A new reusable prop needs a registered placement path, shared resources, bounds, fallback and disposal. A baked mesh loses its sliders. Keep repeated forests, grass and city batching procedural. A Blender instance is no guarantee of a single game draw |
| [Continents, interiors and roads](../guide/visual-worlds.md) | Rebuild a study or edit the existing vertices of selected static batches | [Direct editing](../guide/direct-art.md) accepts small local corrections. Use the existing builders for placement, exits, obstacles and quest markers |
| [Mage, faces, gear, creatures and NPCs](../guide/visual-motion.md) | Inspect generated skins and equipment. Edit bind positions or paint weights | Preserve vertex IDs and up to three existing joints per vertex. New topology and attachments require separate implementation |
| Casts, attacks and world events | Rehearse the solver and edit [wrist recovery curves](../guide/direct-art.md#shape-the-wrist-recovery) | Other timeline keys are sampled output. Cooldowns, release, hit times and event schedules remain in the simulation |
| Water, sky, lights, weather, particles and custom shaders | Prototype light balance and effects. Edit [supported surface nodes](../guide/direct-art.md#build-a-finish) | Runtime code, fog, particle pools, quality caps and shadows stay in [the renderer](../guide/renderer.md). Check in both cameras and on target hardware |
| Camera, UI, atlas, fonts and controls | Use a Blender camera for composition, render a still or icon and mark up a reference | **Reviewed RGB swatches and existing client tools.** Verify framing, camera obstruction, CSS, touch, localization, HUD and chart coordinates in [the actual interface](../guide/visual-editing.md#interface-and-map-controls). Use browser developer tools for temporary styling. A Blender camera has no control over gameplay |

## Which integration is worth maintaining?

| Choice | Maintenance and fit | Recommendation |
| --- | --- | --- |
| Saved Blender collections, image exports and local asset library | Lowest overhead. The artist owns masters and export settings. No plugin API to track | **Start here.** One tested production path plus existing images. Use normal game review |
| Existing Node tests and [candidate check](../../tools/check-collar.mjs) | Reuses the Three.js loader and mount code | Use for a collar material change. New geometry and tracks still require review |
| One local [Blender panel](../guide/blender-sync.md) | Session script plus the existing local game tools. No installed service | Use for shared fields, colour proposals and studies. Repeat the checks after Blender updates |
| Game snapshot into Blender plus small validated data changes back | Uses the same builders and explicit local refresh. Stable fields and revision checks limit the scope | Implemented for [selected inputs](../guide/visual-catalogue.md). A whole-world placement system would need collision and route checks |
| Third-party game exporter, FBX, OBJ, USD or custom glTF extension | More dependencies or conversion steps. No existing Velthrain reader for these extra formats or vendor semantics | Use only as incoming art in Blender when necessary. Prefer ordinary GLB, existing images and optional simple metadata. No reason to fork the glTF exporter |
| Live synchronization, embedded browser, second engine or bespoke editor | Highest upkeep. Duplicates state, preview logic, networking, integration tests or rendering assumptions | Skip. A saved export and a reload of the real game are sufficient for this project. Keep the existing workshop optional |

## The smallest useful extension

**Broader extension proposal.** The [session panel](../guide/blender-sync.md) implements shared controls, colour editing, sampled studies, refresh, reset and proposal export. The following general asset tools remain unbuilt. One offline panel in Blender’s 3D View sidebar with **Select target**, **Check selection** and **Export candidate**. First target would be the collar. Show blocking errors beside the affected object. Distinguish a missing name from a review warning for more triangles. A general GLB preview must never imply game compatibility.

* Keep the expected object, allowed tracks, pivot, clip, duration, scale, limits and approved ID in one project-owned, versioned description if automation is added. Both checks can read it. Keep the real loader and game tests authoritative. Never duplicate the renderer, collision or quest rules in Python.
* Use native glTF export. Optional custom properties can travel as `extras` for identification. They do nothing until read. Use a separate, human-reviewable list of changes for procedural controls. Start with one existing ID and one bounded visual value, such as a decorative inlay width. Include the source revision, target ID, units, old value and proposed value. Reject stale, duplicate, non-finite, out-of-range or unknown values. Never rewrite JavaScript from Blender.
* For a room snapshot use metres, one local origin and explicit orientation. For ordinary Y-up glTF coordinates, game (x, y, z) maps to Blender (x, −z, y). Let the glTF exporter perform the return conversion once. Check asymmetric reference points, axes and orientation before allowing edits. A [Dhoram station](../guide/art-workshop.md#3-place-the-collar-in-a-local-copy-of-dhoram) at local (5, 2.62, 276) corresponds to Blender (5, −276, 2.62) under that convention. Do not add the exterior 5200 m twice.
* No file watcher, server, credentials, automatic installation or writes to game assets. A future extension can be [installed from a local ZIP](https://docs.blender.org/manual/en/5.4/editors/preferences/extensions.html). Support one tested Blender version initially. On upgrade repeat the collar, texture and invalid-action checks before switching. Disable the panel to fall back to the same files.
* Blender is [free for commercial art](https://www.blender.org/about/license/). Use the existing installation and local storage. No subscription, marketplace, extra cloud or paid renderer is needed. Maintenance still takes time. Check third-party asset licenses separately. If distributing a Blender Python extension, follow [Blender’s GPL guidance](https://www.blender.org/support/faq/) and identify its license separately from the game.

### Acceptance examples for a future tool

These are **non-executable** design examples. [DD-068](../requirements/DD-068-prism.md) already tests a missing decoration. The [dedicated Blender test](../../tests/visual-sync.py) runs separately from the BDD steps.

* **Given** a brass-only edit and a reference cube outside the collection, **when** a candidate is checked, **then** only the intended model is present and both mounts retain the expected motion. Accept if geometry, material slots, first frame, loop, socket and interaction are preserved within documented tolerances. An action suffix or clipped first frame must flag the specific defect even if playback looks plausible.
* **Given** a normal map opened as colour, **when** an artist checks the material, **then** identify the image and expected data interpretation. Accept if review also flags stale compact derivatives and never overwrites originals.
* **Given** a visual change made against yesterday’s room, **when** a door has moved or the ID is unknown, **then** reject the entire change and offer a fresh reference. Accept if removing the panel or discarding a candidate leaves the game, accounts, assets and saves unchanged.

## Local evidence

29 December 2026, local 0.44.0 work in progress on `b884343`. Blender 5.3.0 build `02f0899d78e3`, Three.js 0.187.0. Ran Blender in the background with factory settings, automatic scripts disabled, offline mode and temporary output. Read each GLB with the project’s GLTFLoader, [prismSource and prismMount](../../src/expeditions/dhoram/prism.js). Compared normalized rotations at 385 instants from 0 through 8 seconds, spaced 1/48 second apart. No game files were replaced.

| Trial | Observed |
| --- | --- |
| Original, plain re-export and roughness edit | Original 81,592 bytes. All three kept 2,752 triangles, three material groups, 1.572 × 0.128 × 1.572 m game bounds and four seconds. Brass changed from 0.31 to 0.45. Re-export changed the digest even without a manual change |
| Saved and reopened Blender master with a collection exporter | Exported one GLB of 81,596 bytes. It contained only PrismCollar. A 10 m cube in another collection stayed out. Roughness 0.45 survived. Maximum sampled difference from original below 0.000001 radian at the station. Staff and station agreed within the same tolerance |
| Limit to Playback Range with default 1–250 | Four seconds still reported, but maximum rotational difference rose to 0.01404 radian (about 0.8°). Correcting to 0–96 restored the match |
| Action renamed PrismTilt.001 | File parsed and contained a four-second clip. The runtime mount rejected it |
| Custom property enabled for export | `velthrain_role` reached Three.js `userData` as `decorative`. No gameplay behavior followed |
| Image loading | Blender decoded the rock colour and normal JPEGs at 1024², the 512² compact colour WebP and 1774 × 887 face WebP. The normal JPEG defaulted to sRGB. Setting Non-Color succeeded |

These are targeted, one-off data and motion checks. They do not prove pixel identity, physical-device performance, interactive menu operation, arbitrary rig conversion, painted texture re-export or a full playable replacement. The scratch material and Blender files were disposable. The [earlier audit](visual-authoring.md#what-was-checked) records separate browser and simulation coverage.
