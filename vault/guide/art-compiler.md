---
type: guide
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 8 · Check a Blender draft before accepting it

[Project](../projects/velthrain.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Compiler design](../design/art-compiler.md) · [Measurements](../evidence/art-compiler.md)

## In Blender

1. Open [Blender Workshop.command](../../Blender%20Workshop.command). Press **N → Velthrain → Workshop**. Make a [character](character-workshop.md) or [world](world-workshop.md) change, return to Object Mode and choose **Save entire draft**.
2. Select **Review in workshop** or **Compare and validate**. For each changed direct subject, look for **Budget**. For example, two keyed axes use 520 of 12,288 table bytes and two of 45 axes. These are subject limits. The game also pays for the original model and any other active edits. A reset removes the entry.
3. Choose **Check rendered frames locally** in the comparison. Blender waits while local Chrome renders the same candidate from source and in its packed form. Allow time for four browser runs. The check uses Rookhaven street, Sanctuary and Meridian Observatory on Low with touch emulation and Ultra on desktop. It leaves the working art and saved worlds alone.
4. Look for a match in both profiles. The panel shows the number of sampled pixels with a channel difference above 12, the 95th percentile frame interval and buffer bytes saved. Positive savings reflect the sampled scene. A zero is normal when the existing batch is already efficient. A mismatch or interrupted check clears the comparison. Keep the draft and run **Compare and validate** again after investigating.
5. Choose **Play draft locally** to inspect your actual subject, close views, camera movement, combat readability and transitions. The automated route can miss an edit outside its three views. Only **Accept reviewed changes** and its confirmation publish to the local workspace. Use [Workshop history](blender-workshop.md) for a protected rollback.

**When a budget fails**, reduce the named subject. Remove unused animation tracks, simplify equipment at both distances, limit the area of a sculpt or split a painting session across fewer tiles. The complete compact source still has a 512 KiB limit. Saving separate drafts does not enlarge that limit.

**When repeating details**, use linked dimensions and a common material. For example, in Meridian duplicate an unrotated plaster block above head height with **Shift D**, **X** and the current plaster tile width. Four or more matching blocks can share one box. An existing material batch, a corrected mesh, custom tile UVs or a different spacing can keep them in the ordinary merged mesh. Let the compiler choose. Never move a detail merely to reduce a reported byte count.

## Reading the timings

In each packed scene read **p95** and **max** together. The first is the nineteenth shortest of twenty intervals. The second includes the slowest. A single hitch can hide behind a good p95. **Capture** measures copying and encoding the small screenshot, which may wait for graphics work. **Initial timestamp age** measures how old the browser timestamp already was when the first callback ran. These times can overlap. Do not add them to each other or to a live frame.

If only the initial age is large, repeat on the same machine and check the [moving crowd](frame-time.md#crowd-and-outfit-changes) before changing the model. If max stays high during play, retain the draft and compare the same route with the saved source. For the original 250 ms observation, see the [Phase 9 investigation](../evidence/crowd-pacing.md).

## Repeat a comparison from the project directory

The installed Node, Playwright and local Chromium or Chrome are sufficient. No extra editor or online service is needed. The default check stores no pictures. Use a short unique name for an optional six-image reference, for example before changing a shared material.

```sh
npm run test:art
npm run test:art -- --record timber-before
npm run test:art -- --against timber-before
```

Record before editing and run the last command after the change. The PNG files live under `test-results/` and are subject to the project's generated capture cleanup. Recording refuses an existing name. Inspect intentional visual changes before creating a new baseline. Compare on the same machine, browser and lighting settings. An intentional art change can pass the source comparison and still fail against older pictures.

For the reproducible trial spanning all ten families, run `node tests/art-compiler-browser.mjs`. For code-level changes, run the [checks and build procedure](../evidence/art-compiler.md). The [frame profiling guide](frame-time.md) covers longer timing investigations.
