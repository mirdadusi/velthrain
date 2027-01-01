---
type: guide
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 5 · Review a Blender session

[Project](../projects/velthrain.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/blender-workshop.md) · [Local evidence](../evidence/blender-workshop.md) · [Control list](visual-catalogue.md)

Use the prepared project folder with its [development dependencies](start.md#your-first-ten-minutes). The web release ZIP includes the launcher and source. Playing needs only the supplied runtime and Node. Editing also needs the local Blender application, Three.js and Vite. On this Mac use the existing development checkout for editing.

To check the folder without opening Blender, run `"./Blender Workshop.command" --check` from its root. If the launcher reports missing dependencies, check that you opened the development copy. The launcher leaves the installation, saved preferences and game untouched.

On this Mac, double-click [Blender Workshop.command](../../Blender%20Workshop.command) in the Velthrain folder. This starts a separate factory session using the installed Blender and Node. In the 3D View press **N → Velthrain → Workshop**. The **Visual values** and **Direct editing** sections below it supply the controls. Your existing .blend file and preferences stay separate.

Use the [Phase 8 production checks](art-compiler.md) to understand the budget lines and compare the rendered draft at Low and Ultra.

Use the [Phase 7 world tools](world-workshop.md) for tile painting, UVs, local relief, placement, lighting and camera curves.

The [Phase 6 character tools](character-workshop.md) use the same draft, preview and rollback buttons for skeletal curves, expression shape keys and socket geometry.

## A first rehearsal

1. Under **Visual values**, choose **Mage** and **Fireball**. Search for Fireball and try a small change to wrist roll. For a curve too, open **Edit wrist recovery curve** under **Direct editing**. In the Graph Editor, lower the middle Z key slightly. Keep both end keys in place. Return to Object Mode and choose **Back to workshop**.
2. Check the scene list at the top. A tick includes that direct scene. Click the scene name to keep editing it. The draft includes pending numeric changes across all groups and the colours in the currently loaded file. **Reset this subject to generator** replaces that scene's proposed edits with removal of existing corrections. Check the listed targets carefully.
3. **Save draft** keeps a local snapshot without modifying game files. **Resume** recreates editable scenes in a new workspace. Draft 1 is the newest. Use the number control for older versions. A draft preserves supported values, colours, vertex positions, weights, keys, node expressions and the study selection. Save a separate .blend if you also need unrelated objects, editor layout or brush settings.
4. **Compare and validate** lists the proposed changes, affected drawing files and shared patterns. Look for an unexpected material, another costume using the same mesh or a reset. The summary counts moved and painted vertices. Inspect individual vertices in the direct scene. Any edit after comparison requires another comparison before acceptance.
5. Toggle **Study source** and **Study draft**. These rebuild the selected rehearsal from the current source and the checked draft respectively. Use the same camera and timeline position. The title marks which version you are looking at. Rebuilding replaces the disposable rehearsal. The editable scenes stay separate.
6. **Play draft locally** launches the existing game on this computer in a browser. Use a disposable character. The temporary server has its own world and a new local address. Check the gesture, materials, lighting, seams, UI and other wearers in the real renderer. Changes made after launch require a new launch. **Stop local preview** discards that world. A new launch replaces only the preview started by this Blender session.
7. For a rehearsal, stop here. To keep the result, compare once more, select **Accept reviewed changes** and confirm. This changes files in the local checkout. It never stages, commits or publishes. Give other editors time to save first. Reopen fresh direct scenes and restart any separate development server to see accepted changes. Old direct scenes remain available but are unchecked.
8. To reverse an acceptance, open **History**, check the latest batch and choose **Undo latest batch**. Blender's ordinary Undo controls the scene. The workshop restores source files. Repeat for older batches in reverse order. Save any pending changes first and use **New workspace** for a clean review.

## When a check stops you

| Message or symptom | What to do |
| --- | --- |
| Two scenes edit the same target | Untick one. A mage body or head can be shared across apparently different outfits. |
| A shader overrides a slider | Remove that input in the shader or restore the slider. A tint alone can coexist with a roughness slider. |
| A pattern or rig changed | Separate the generator adjustment from the mesh correction. Reopen the generated mesh and paint again once its shape is accepted. Never edit the stored identity. |
| Source changed during editing | Save the draft before refreshing. Resume it in a fresh workspace for revalidation after unrelated edits. If a protected record changed, keep the old workspace and manually reconcile the intended changes on a fresh one. |
| Preview sphere differs from the game | Use the browser preview for shader results. Blender studies omit renderer-specific channels. Check CSS and maps inside the game too. |
| A brass adjustment fails | The workshop runs the existing collar recipe in a background Blender and checks the geometry, motion and mounts. Leave the old asset in place if any comparison fails. |
| Review interrupted | Open a clean workspace and expand **History → Recover interrupted review**. It accepts only recognized before or after bytes. If it detects a later edit, preserve both revisions and get a source review. |
| Several colour files need work | Finish one loaded colour file per batch. Do not discard pending swatches when switching files. |

Drafts and history are private to this checkout and the current Blender configuration. They live under the Blender configuration folder in `velthrain/<checkout identifier>/`. They can contain source excerpts and original files. Keep them private. Moving the checkout or changing Blender's configuration can change the folder. There is no automatic cloud sync or autosave.

[Mesh, weight, curve and shader instructions](direct-art.md) · [Manual proposal exchange](blender-sync.md) · [Verification before release](../workflow.md)
