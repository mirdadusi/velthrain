---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Adjust the same values in Blender and code

For the integrated workflow, open [Blender Workshop](blender-workshop.md). It can check, preview, accept and roll back all three proposal types together. This page also documents the individual commands.

**For native editing**, open [Direct editing](direct-art.md) for a bind mesh, vertex groups, wrist recovery curve or shader nodes. The studies below remain disposable previews.

[Project](../projects/velthrain.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Four phases](../design/visual-sync.md) · [Test record](../evidence/visual-sync.md) · [Native GLB workflow](../design/blender-workflow.md)

**One source for each edit.** A developer changes the [numbers](../../src/render/visual-values.json) or a colour in a drawing routine. An artist opens the same values in [Blender](../../tools/blender-visuals.py), adjusts them and exports a proposal for review. The game uses accepted values on the next fresh start or build. This local workflow needs the existing checkout, its Node dependencies, Python and Blender. No installed add-on, editor service, account or game connection is required.

Open the [control catalogue](visual-catalogue.md) for all 272 numbers, their limits, source keys and owners. There are also 140 study targets and a separate [colour procedure](#change-a-colour). The two original controls below update directly in the initial scene.

| Control | Source key | Current baseline and limits | When the game sees it |
| --- | --- | --- | --- |
| Inlay width (m) | `meridianInlayMetres` | 0.43 m, allowed 0.10–0.80 m | On room construction after a fresh start or build. All twelve ice squares use the same width and depth |
| Brass roughness | `prismBrassRoughness` | 0.31, allowed 0–1 | After the revised collar has been baked, checked, reviewed and included at its existing asset path |

Use at most three decimal places. Blender proposals round to this precision. The metre limit keeps a border inside the 0.87 m bronze surround. Values are examples for the original art. Read the actual source before each trial.

## Artist walkthrough

1. From the project root on this Mac launch a **new Blender session** with the following command. Keep the terminal open. Elsewhere substitute the path to the Blender executable. This starts an isolated preview scene with the real collar and twelve simplified pairs of marks. No installation or preference save is required.

   ```sh
   /Applications/Blender.app/Contents/MacOS/Blender --factory-startup --offline-mode --python tools/blender-visuals.py
   ```

2. In the 3D View press **Home** to frame the scene, **N** to show the sidebar and select **Velthrain → Visual values**. Try a top view and **Material Preview** for the ring. The ring sits in the middle as a separate sample. It belongs to Dhoram, not the observatory. Lights, floor texture and perspective are illustrative.
3. For an easy first trial change **Inlay width (m)** to 0.53. The twelve marks grow while the bronze stays fixed. Watch the original and proposed values below the sliders. The other controls take effect on **Rebuild study from current values** or in a new game build. Moving a marker, painting a different material or editing mesh vertices cannot change the game through this panel.
4. Choose **Export value proposal**. This includes pending numeric changes across all groups. Pick a **new** file such as `meridian-trial.json` in a private local folder outside the game. Existing files are protected. Keep the proposal until review is complete. A proposal with no changes is refused. Closing Blender discards unsaved work. The session script does not persist in a saved scene.
5. After review, select **Refresh from source** to load the accepted values. A pending edit blocks refresh unless the accepted source already matches it. To abandon the preview select **Discard and reset** and confirm. If someone changed the source in parallel, keep your proposal, refresh from the new values after discarding the preview, and reapply only what you still want. Relaunch the command for a new session or after the underlying model or scripts change.

## Rehearse a change

Launch from a terminal where `node --version` works. Local verification used Node 26.15.1 and Blender 5.3.0. Make a trial in a disposable checkout. A rebuild calls the actual game builders once, then imports a temporary study. Allow a few seconds. Press **Home** again to frame a different subject. Use **Solid → Color → Vertex** to see painted vertex colours where available. Material Preview is approximate.

1. Choose **Study → Mage**, **Form → Elf · Woman**, **Weapon 5**, **Armor 5** and **Motion → Fireball**. Press **Rebuild study from current values**. Scrub frames 0–60 at 30 fps. Note the pose at frame 5 and the tip at frame 9. Use **Controls → Spell recovery → Fireball · Roll (rad)** to try 0.126 instead of the original 0.194. Rebuild and compare the same frames. The first should match. The second should show a different wrist and tip. Confirm the result in [Combat Codex at half speed](handcraft.md#4-settle-the-wrist-after-fireball). The simulation still owns damage and the clock.
2. Choose **Resident · yrsa**, **Talk**, then **Residents · jaw → yrsa**. Try a small change, rebuild and play the five seconds. Check lips, teeth and brow. For speech itself adjust one **Face and speech → Syllable**. Shared controls can affect many speakers. Also inspect conversation framing and the full body in the game. For a stag use **Idle** for grazing and **Run** for the moving route.
3. For the observatory choose its **Interior** study. In **Meridian**, change globe spin and rebuild. For a district choose its land and name, then try **Masonry → Stone roughness**. This finish is shared across buildings. Check stone, metal and cloth boundaries in daylight and indoors. The **Return to collar and marks** button closes the study. It keeps panel edits.
4. Save the proposal before closing. A study is disposable. Editing the imported rig, pressing the keyframe button, sculpting or moving its parts will not update the source. Refresh changes the controls. **Rebuild** again after refreshing. In a numeric group, use **Find in all groups** to search by subject, label or source key. Try `fireball` for the four recovery controls or `yrsa` for her profile. Clear the search to return to the selected group. Reserve this scene for studies because each rebuild removes the previous import and resets the timeline.

**Where to inspect the result.** The panel exposes more controls than it can render. Check regional spectacle, weather, procedural textures, shader effects, colour contrast, spells and maps in the game. Study meshes use simplified materials. They omit sprites, shader passes, browser effects, room labels, live quest state and full terrain context. Use the original [world routes](visual-worlds.md) and [motion checks](visual-motion.md). Always inspect walkability, gear clearance, Low detail and a second visit. A valid number can still make poor art.

## Change a colour

1. Under **Controls → Colours** choose a **Source**, then **Load selected colours**. Check the loaded file name under the button. Try `render/actors/people.js`. Find a particular swatch by original six hex digits, property label or line number. Compare with the [resident definitions](../../src/render/actors/people.js). Two identical colours on different lines can be edited separately.
2. Click the chip and pick a colour. Rebuild the relevant subject. The displayed change depends on whether this study uses that drawing routine. Review maps and CSS in the real UI. The picker uses RGB bytes. Alpha and computed blends remain in code.
3. Select **Export colour proposal** to a new file outside the project. Colour edits are separate from value proposals and cover one loaded file. Save any numeric proposal too before resetting. The following first command prints line numbers, labels and old and new RGB values. Only the second accepts the changes. Inspect the diff for the file you chose.

```sh
node tools/visual-palette.mjs "$HOME/yrsa-colour.json"
node tools/visual-palette.mjs "$HOME/yrsa-colour.json" --apply
git diff -- src/render/actors/people.js
```

A changed file blocks acceptance, including a previously applied edit. Keep the proposal, then **Discard and reset** to reload the current source before starting another swatch. This clears pending edits in **both** groups. If the file changed during review, compare the new line and RGB before proposing again. Never save the same file in another editor during acceptance. To undo, select the original colour on the refreshed line and review a new proposal.

## Developer review

Use a disposable checkout for trials. Save any pending editor changes first. No command below commits, deploys or updates the rights inventory. Replace the sample path with your chosen file.

```sh
python3 tools/visual_sync.py "$HOME/meridian-trial.json"
```

Check every old and new value. The command above only reviews. To accept an intended change in the working copy run the following separately.

```sh
python3 tools/visual_sync.py "$HOME/meridian-trial.json" --apply
git diff -- src/render/visual-values.json
```

The [review tool](../../tools/visual_sync.py) checks the source values and rejects stale or invalid proposals together. A repeated accepted proposal makes no change. Apply one proposal at a time. Avoid saving the JSON simultaneously from another editor. A lock serializes the tool’s own writers and the tool rechecks the file before replacement. It cannot lock a text editor. If a stale lock is reported after a crash, confirm the prior writer is gone before investigating `src/render/visual-values.lock`.

For the reverse direction, open [visual-values.json](../../src/render/visual-values.json), change only one number, save and select **Refresh from source** in Blender. For width, restart the local dev server and reopen Meridian in a disposable profile. Check the [observatory route](handcraft.md#3-give-meridian-observatory-four-compass-marks), compare camera angles and complete the three interactions. Changing one shared number does not create four larger compass points.

## Bake brass only after acceptance

If brass changed, the focused requirement will report a stale bake until the asset follows. Generate a fresh candidate outside the project. This uses the approved geometry recipe and discards any unrelated manual mesh edits in the preview.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --offline-mode --python-exit-code 1 --python tools/prism-collar.py -- "$HOME/collar-trial.glb"
node tools/check-collar.mjs "$HOME/collar-trial.glb"
```

Use a fresh filename. The [candidate check](../../tools/check-collar.mjs) compares the recipe output with the original asset **before replacement**. It permits only a different brass roughness factor, including omission at the glTF default 1. Different exporter versions may require separate investigation. Check both mounts with the [existing workshop and game review](../design/visual-authoring.md#the-model-boundary). For an accepted replacement review provenance, the changed [digest](../../tools/asset-rights.json), the GLB and the source together. Never approve a digest solely to clear a failing test.

## Verify and undo

```sh
DD_REQUIREMENT=vault/requirements/DD-097-visual-sync.md npm run test:bdd
node --test tests/visual-bindings.test.js tests/choreography.test.js tests/houses.test.js tests/streaming.test.js tests/prism.test.js tests/asset-rights.test.js
node tests/visual-preview.mjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --offline-mode --python-exit-code 1 --python tests/visual-sync.py
```

The Blender test uses temporary copies. Append `-- --all-studies` to the last command to import and clear every target, checking that object and data counts recover. The shorter default covers the mage, colour review, numeric exchange and collar. Run the [normal project checks](../workflow.md) for a permanent change. To undo an accepted trial restore only its previous source values and, if already changed, the corresponding asset and rights record. Reopen both editors and repeat the checks. No player account or save needs migration.
