---
type: guide
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 6 · Animate and equip a character

[Workshop](blender-workshop.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/character-workshop.md) · [Local checks](../evidence/character-workshop.md) · [Rig and shading](characters.md)

Double-click [Blender Workshop.command](../../Blender%20Workshop.command). Press **N → Velthrain** in the 3D View. Choose a study under **Visual values**. Each **Direct editing** button opens a new scene from the last accepted source. Return to **Object Mode** before saving or comparing. Keep the edits you want ticked in **Workshop**.

## Animate a run

1. Choose **Mage → Run → Edit skeletal action**. Press **Home**, then switch to **Pose Mode**. The sticks show the control bones. This scene shows offsets in the bind pose. **Study draft** adds the game animation.
2. Select the head at frame 50. Try **R → X → 6 → Enter** for a small rotation. Insert a **Rotation** key using the keyframe menu. In the Graph Editor, inspect the head's rotation. Each supported axis starts and ends at zero on frames 0 and 100. Keep those keys. Add interior keys at least one frame apart. Use Linear or Bézier, keep time handles in order and stay within ±0.65 radians (about 37°), including the interior handles. Use small angles first.
3. Switch to Object Mode and choose **Review in workshop**. Select **Study source**, then **Study draft**. Compare the same part of the stride. Inspect both heels and the weapon. Each leg retains planted contact control. Only its airborne motion can receive the leg adjustment. **Play draft locally** also exercises camera distance and actual gameplay.
4. To reuse a gesture, open another compatible action in the same Blender session. In **Dope Sheet → Action Editor**, choose the first Velthrain action and its armature slot. Make a single-user copy before changing it independently. Check the destination role and motion in the comparison. Each accepted slot keeps its own curves. Open a saved slot again to bring it back into the session.

| Select | Available motion slots | Who shares the edit |
| --- | --- | --- |
| Mage | Idle, Run, Talk, Jump, Hit, Bolt, Fireball, Frost nova, Blink, Tempest | All mage forms and outfits |
| Knight, Archer or Warden | Idle, Run, Attack, Hit | The selected base role on its compatible actor path |
| Any named resident or merchant | Idle, Talk | The shared resident rig |

The 15 controls are hips, spine, head and both arms, elbows, hands, legs, knees and feet. Use local XYZ rotations. Keep locations, scales, parenting and rest bones unchanged. A spell adjustment plays over the last 45 percent of its cast. The attack follows the enemy countdown. Jump uses the current jump strength, so it travels back through the same curve as the strength falls. Death, frozen poses and interruptions retain game control. The shape of the gameplay event, hit timing, movement and collision cannot be keyed. Special encounter rigs and wildlife retain their existing animation paths.

## Sculpt a talking face

1. Choose **Mage**, a form and the desired **Portrait detail** setting. Choose **Edit facial shape keys**. In the Outliner select the head. Open **Object Data Properties → Shape Keys**.
2. Select **Speech** and set its display value to 1. In Edit Mode move a few upper lip or cheek vertices about 1 mm. Keep **Basis** unchanged. Switch back to Object Mode and slide between 0 and 1 to compare. Try **Blink** for the eyelid crease or **Cast** for a brow movement. The game drives the amounts from the jaw, blink and spell pose. The preview slider itself is not recorded.
3. Keep the same vertices and groups. Limit each key to 2,048 moved points and each offset to 25 mm. A face can share several simultaneous expressions. Inspect the combined result and the corners of the eyes and mouth.
4. Choose **Talk** for the study and check a conversation in the game. A portrait and the corresponding world head have distinct meshes. Open each explicitly. Other costumes sharing that face receive the same edit. For neutral proportions or painted weights, use [Edit mesh and skin weights](direct-art.md).

## Replace a staff or add a badge

1. Choose **Mage** and the intended weapon or armour tier (0–7). Under **Socket**, choose **Replace staff** or **Chest badge**, then **Edit socket mesh**. The body and original equipment are wire references. A new slot starts from a plain shaft or faceted badge. The generator is still active until an edited mesh is accepted.
2. Select the solid object. In Edit Mode extrude, reshape, subdivide or replace its vertices. Keep the result inside that one object. Keep a closed surface, remove loose points, merge duplicate seams and recalculate normals outside. Apply modifiers before review. Use the panel's tint and metallic controls. The material uses the existing actor shader.
3. Keep the staff through the palm and its head around the existing spell origin. The badge belongs on the chest. Keep at most 2,048 vertices and 4,096 triangles. The socket supplies rigid weighting. For flexible existing cloth use [Weight Paint](direct-art.md#paint-a-joint).
4. **Compare and validate** reports full and reduced triangle counts. If simplification would break the surface or socket, the reduced count can equal the full count. Check **Run**, spell release, portrait cropping, forged decorations and a distant player in-game. A replacement applies across all outfits sharing the weapon tier. A badge follows the armour tier.
5. If a body correction refers to the old topology, preserve its proposal, reset the affected correction, accept the equipment and re-author on the new suit. Never change identity hashes by hand.

## Keep or undo

Use [Save draft, Resume, Accept and History](blender-workshop.md#a-first-rehearsal). **Reset this subject to generator** removes an accepted slot. Check the review list before confirming. The face reset removes that head's expression set. To change just one expression, restore only that key's vertices to Basis. A saved draft retains supported curves, shape offsets and mesh data. A separate .blend can keep layout and other work.

For code-first changes update the corresponding accepted entry in [art-edits.json](../../src/render/art-edits.json), run `node tools/art-review.mjs --check` and open a **new workspace** and direct scene. Use an exported Blender proposal as the schema example. Regenerate a changed equipment mesh's reduced indices in Blender. An older draft with different tooling or protected records needs manual reconciliation. Preserve it until the replacement passes review.
