---
type: guide
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 7 · Paint and stage the world in Blender

[Project](../projects/velthrain.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Data and renderer](../design/world-workshop.md) · [What was tested](../evidence/world-workshop.md)

Double-click [Blender Workshop.command](../../Blender%20Workshop.command). Press **N** in the 3D View, then **Velthrain → Direct editing → World and materials**. Open a fresh scene for each subject. The controls read the local source. **Back to workshop** keeps the scene open. The same [review, play and undo buttons](blender-workshop.md) cover all four editors.

| To change | Choose | What travels in both directions |
| --- | --- | --- |
| A repeated finish | Finish → Paint or bake tile | Tile UV transform and optionally a 64×64 colour image |
| A road edge or riverbank | Tile X and Tile Z → Sculpt and paint terrain | Small vertical offsets and three paint channels on the mainland grid |
| A room or district | Study → interior or district → Edit layout and lamps | Additional box modules and point lights in local space |
| A day or cinematic | Day or Abyss → Edit presentation curves | Named Z curves, including supported Bézier handles |

## Try a timber finish

1. Choose **wood**. Open **Paint or bake tile**. Use Material Preview to see the image. In Edit Mode select the whole face and in the UV Editor select all four corners. Try **S Y 2** to repeat the image twice vertically. Keep the four corners a parallelogram. This preserves the original colour and normal images at game quality.
2. To replace the colour, use Texture Paint on the active image. Alternatively, in Shader Editor connect a Checker Texture's Color output to Principled Base Color. Return to Object Mode and choose **Bake colour · CPU**. The result reconnects to Base Color and can be painted again. Keep the original .blend separately before baking. Only the flattened colour and UVs reopen from game source. Check the edges repeat smoothly.
3. Painted or baked tiles are opaque, limited to 64×64 and compressed to RGB565. Fine lines, gradients and bright colours can change. Inspect at playing distance. The finish is shared across every masonry batch using it. Original lighting, vertex tints and surface detail still affect the result. For roughness, metallic and tint use [Edit shader nodes](direct-art.md) separately.

The six original colour maps are stone, wood, roof, plaster, tile and cobble. Cloth, banner, metal and dark start with white. Actor cloth has a separate shader path. Surface controls here do not change unrelated models that happen to use the same JPEG.

## Shape a patch

**Tile X 0, Tile Z 0** covers game coordinates 0 to 24 metres on both axes. Divide each world coordinate by 24 and round down to choose another tile. For example, −1 metre is in tile −1. North is Blender +Y. The editing scene centres each tile on the origin.

* In Edit Mode select an interior vertex, use **G Z 0.01** and compare the side view. Keep the outer two rings intact and stay within ±0.025 m of the generated height. Avoid the waterline at −0.42 m. Moving points sideways, remeshing or changing the object transform fails review.
* In Vertex Paint use the active **Road · water · cover** colour attribute. **Reference · road and bank** shows the original masks for orientation. Switch back to the editable layer before painting. Neutral is 0.5 in each linear channel. A higher red value widens the visible road edge, green increases bank moisture and channel current, blue enlarges existing grass, heather and ferns. Lower values reverse these effects. Keep the other two channels neutral when painting just one.
* Compare in the game from both sides of a patch boundary, near and far. Sparse edits may disappear at a coarser detail level. Movement height, paths, trees, water level and river course remain under game control.

## Add a beam and a lamp

Choose **Interior · Meridian Observatory**. In the layout scene the existing building is a locked reference. The Outliner lists **Collision bounds** and **Guide** objects. The frames approximate occupied areas and entry or interaction zones. Use solid shading with Object colour to see the guide colours. Hide a guide in the Outliner if it obscures the room.

1. Leave the cursor at the starting height of 3.5 m, select **Wood** and press **Add at cursor**. Use **G X 1.5**. Change **Tint**, scale by axis or rotate around Z. Duplicate with **Shift D**. Keep the mesh in Object Mode and leave transforms unapplied.
2. Choose **Light** and add a lamp. Move it near the timber. Adjust colour, power (1–24) and halo (0.25–2). The game selects active lights. The Blender light shows placement and colour only.
3. Keep at most 48 additions including at most three lamps. Place solids above 2.6 m clearance, in a thin floor inlay or within an existing obstacle. Keep clear of the guide markers. Check doors, combat readability, camera cutaways and sight lines in the game. Existing geometry uses [mesh corrections](direct-art.md). New solid collision and interaction points need a gameplay change.

## Direct daylight and the Abyss entrance

Select one named axis object in the Outliner. In Graph Editor select **Z Location** and move the middle key vertically. Use **G Y 0.1** in that editor for a +0.1 adjustment. Keep zero at frames 0 and 100. Use 3–32 keys, at least one frame apart. Use Linear or Bézier with ordered time handles and bounded values.

* **Day** spans midnight to midnight. Frame 50 is noon. Sun and sky allow ±20 percent. Mist and dust allow ±25 percent. The sun channel scales the current directional light, including moonlight. A storm can hide dust and reduced effects can hide mist. The Mireth warning remains independent.
* **Abyss** spans the four-second boss introduction. Orbit allows ±0.12 radians, distance ±0.5 m and lift ±0.35 m. Choose **Refresh camera study** after editing and scrub through the camera view. The wire figure marks the focus. This uses a fixed starting orbit and 16:9 framing for rehearsal. Test the live transition on both wide and narrow screens. Reduced motion skips the cinematic.

## Check, accept or undo

Choose **Save entire draft**, then **Review in workshop**. Review the subject names, example values and shared finishes. **Study source** and **Study draft** rebuild the selected geometry. **Play draft locally** is the check for final materials, ground, weather, lighting and camera. Stop the local preview before finishing. Keep the draft if any detail looks uncertain.

**Accept reviewed changes** writes locally after confirmation. Open a **New workspace** and reopen the same subject to check the accepted values. A later source edit requires fresh scenes and review. For a single accepted subject use **Reset this subject to generator** and compare again. **History → Undo latest batch** restores the whole previous batch if no later edit would be lost. Do not mix a layout change with a vertex correction on a batch whose topology it changes.

The [verification record](../evidence/world-workshop.md) distinguishes background tests from visual checks still needed for each piece of art.
