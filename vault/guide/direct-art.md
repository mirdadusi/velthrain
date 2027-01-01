---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Edit meshes, weights, recovery and materials in Blender

[Start Blender](blender-sync.md#artist-walkthrough) · [DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/direct-art.md) · [Local checks](../evidence/direct-art.md) · [Other controls](visual-catalogue.md)

For new topology on equipment, relative facial keys or a multi-joint action, use the separate [Phase 6 character scenes](character-workshop.md). The bind editor below keeps its original topology.

Use [Blender Workshop](blender-workshop.md) to start with a double-click, save supported edits across restarts and review several scenes together. The manual path follows.

From a terminal in the project folder, open a fresh session with the existing local installation.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --factory-startup --offline-mode --python tools/blender-visuals.py
```

Press **N** in the 3D View, then **Velthrain**. Choose your subject under **Visual values**. Open a dedicated scene under **Direct editing**. Each scene starts from accepted source. A pending slider or colour proposal stays in the original scene. Accept those first if the shape depends on them.

| I want to… | Choose | What returns to the game |
| --- | --- | --- |
| Change a silhouette or fix clipping | **Edit mesh and skin weights** | Small local vertex moves in the original pattern |
| Adjust how a sleeve bends | Same button, then **Weight Paint** | Up to three existing joints per vertex |
| Change the wrist follow-through | **Mage**, a spell, **Edit wrist recovery curve** | A real Blender F-Curve for that spell's roll envelope |
| Change how stone or a robe catches light | **Finish**, then **Edit shader nodes** | Linear tint and supported expressions for roughness and metallic |

**Rebuild study from current values** makes a disposable rehearsal. Use the direct editing buttons to author a change. Save proposals before closing Blender. **Return and keep scene** leaves the working scene in the scene selector for this session. Opening a saved .blend alone cannot restore the session's original identity checks. Reopen from accepted source after a restart.

## Adjust a mage or a room

1. Choose **Mage → Elf · Woman**, set weapon and armour to 5 and open the mesh editor. Press **Home**. Pick the body or head in the Outliner. Their names are the actual pattern keys. Body edits can affect other people with the same equipment. A head can be shared across outfits. Portrait and in-world heads have separate meshes.
2. Choose **Edit Mode**. Select a few vertices near the visible edge of a sleeve. Try **G**, **Z**, type `0.004`, then **Enter** for 4 mm upward. Check the front and back. A gentle sculpt stroke is possible if it changes only existing vertex positions. Keep dynamic topology, remeshing, subdivision and shape keys off. Avoid separating coincident vertices at seams. Object transforms, new geometry, UV and texture changes are outside the exchange.
3. For a room select its **Interior** or land and district instead. Select a material batch by name. Use **Frame Selected** on a small selection to work close up. Leave building origins, floor levels, doors, walkable edges, sightlines and interaction points alone. Unselectable reference meshes include separate mechanisms and effects. A visual edit never moves collision.
4. Return to **Object Mode**. [Export and review](#export-and-review). Each original vertex can move up to 8 cm from the generated shape. One pattern accepts up to 4,096 changed vertices. Start with a few and verify in the game.

The selector supports skin edits on the mage, 44 combatant examples, 42 residents, four wildlife studies and the caravan. Static editing covers the main batches of six buildings, 40 districts and the shared basalt and brass of the waystone. The example lantern and barrel are assembled inside other generators. Use **Settlement** for those two props. The waystone crystal has separate [controls](visual-catalogue.md#waystones).

## Paint a joint

Choose the mesh in the rest pose. Enter **Weight Paint** and choose an existing vertex group. Use **Auto Normalize** and a low strength. For a shoulder, compare the spine and arm groups before redistributing weight. Keep at most three positive influences per vertex. If necessary use **Weights → Limit Total** with limit 3, then **Normalize All** on the affected selection. Avoid normalizing unrelated parts of the costume. Never add, rename or reparent bones. For an exact small change use the vertex weights section in Edit Mode. Return to Object Mode to export.

Check the accepted correction at rest and in **Run**, **Jump** or **Attack**. Look for an elbow pinch, cloth crossing armour, a gap at the collar and unexpected movement at a distant camera. The lower-detail mesh can omit a corrected point. Check each separately generated detail level before release.

## Shape the wrist recovery

Choose **Mage → Fireball** and **Edit wrist recovery curve**. Change one editor area to **Graph Editor**, select the empty and press **Home**. Its **Z Location** is a multiplier for the current spell's [roll in radians](visual-catalogue.md#spell-recovery). The axis along the bottom shows percent of the gesture, independent of display frame rate.

Keep keys at (49, 0) and (96, 0). Try lowering the middle key from 1 to 0.8. Use **G → Y** in the Graph Editor, then type `-0.2`. Adjust the handles to round the peak. Keep 3–24 keys, at least one unit apart, with Linear or Bézier interpolation. Keep values and the interior handle heights between 0 and 1.25. Keep the two time handles ordered inside each segment. Use **Propose reset to generator** for the original smooth recovery.

After acceptance, rebuild Fireball. Compare frames 5 and 9 at 30 fps, then replay in Combat Codex at normal and half speed. The hand at release, cooldown, cast duration, cancellation and server hit stay under game control. The envelope affects all wearers casting this spell. The rest of the imported action stays a reference.

## Build a finish

1. Choose **stone** and **Edit shader nodes**. Open a **Shader Editor** for the sphere's material. Use **Material Preview** for a rough comparison. Leave the existing Principled BSDF connected to Material Output.
2. Change Base Color to a pale tint. White preserves the original colour. The game multiplies its existing pigment and texture by this linear RGB value. Plain **Roughness** and **Metallic** inputs can also be edited.
3. For a view-dependent finish add **Layer Weight**, keep **Blend 0.5** and use **Facing**. Connect it to **Math → Multiply** with a second value of 0.25, then **Math → Add** with 0.45. Connect the result to **Roughness**. This gives a smoother front and a rougher silhouette. Keep node Clamp off. The game clamps its final inputs.
4. Also supported are **Value**, **Subtract**, **Minimum** and **Maximum**. Use up to five Math levels and twelve operations across both inputs. Use constants from −2 to 2 inside expressions. Leave all other sockets unchanged. Node placement is cosmetic. Unsupported nodes, textures, animation drivers, volume and displacement are outside this material path.

Choose from stone, wood, roof, plaster, tile, cobble, cloth, banner, metal, dark and **actorCloth**. The first ten affect shared construction finishes. The last targets the cloth mask of the actor shader. A graph overrides a matching scalar input. Reset the graph to expose that scalar again. Check the real shader in daylight and shadow, under both Low and Ultra. The sphere cannot preview game-specific weathering, fabric motifs or exposure.

## Export and review

1. In Object Mode select **Export direct proposal**. Choose a new JSON filename outside the checkout. The exporter checks the revision before saving. Keep the scene open until review is complete. If an edit is rejected, correct the reported problem and retry. A stale scene needs a fresh source copy and an intentional reapplication.
2. The following first command checks the proposed edit without writing. Inspect the JSON and all affected patterns. The second command accepts it locally. Supply several direct proposal files before the optional flag to combine distinct targets opened from the same revision. A stale file or overlapping target rejects the whole group.

```sh
node tools/art-review.mjs "$HOME/velthrain-trial.json"
node tools/art-review.mjs "$HOME/velthrain-trial.json" --apply
git diff -- src/render/art-edits.json
```

3. Inspect the [accepted record](../../src/render/art-edits.json) directly, including new files that Git diff omits. Keep other editors from saving it during acceptance. Restart the dev server and reopen the same subject. Rebuild the study for mesh and motion. The game is the final material preview. For the reverse direction, adjust the same accepted entry in code, run `node tools/art-review.mjs --check` and open a **new** direct scene. Never change a pattern hash to silence a mismatch.
4. For rollback, restore only the affected entry from its reviewed previous version. To discard all corrections on the current subject, open a fresh direct scene and choose **Propose reset to generator**. Check the list carefully. A mage reset can remove both head and body corrections. Review and apply the reset like any other proposal. If a changed generator blocks reopening, preserve the old entry elsewhere, remove only that incompatible entry in the source record and re-author on the new mesh. Repeat the checks.

```sh
node tools/art-review.mjs --check
node --test tests/direct-art.test.js
DD_REQUIREMENT=vault/requirements/DD-097-visual-sync.md npm run test:bdd
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --offline-mode --python-exit-code 1 --python tests/direct-art.py
```

Append `-- --all-patterns` to the last command for the longer identity sweep. The Blender test uses temporary project files. Follow the [usual review and release checks](../workflow.md) for a permanent art change.
