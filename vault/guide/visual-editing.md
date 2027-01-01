---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# What can I change by eye?

[Edit the existing mesh or paint skin weights](direct-art.md#adjust-a-mage-or-a-room) · [Shape a recovery](direct-art.md#shape-the-wrist-recovery) · [Build a shader finish](direct-art.md#build-a-finish)

[Project](../projects/velthrain.md) · [All locations](visual-worlds.md) · [Characters, motion and effects](visual-motion.md) · [File and generator index](visual-index.md) · [Checks and proposed tools](../design/visual-authoring.md)

**Blender and code share [272 controls](visual-catalogue.md) and a [colour review path](blender-sync.md#change-a-colour).** Start with [the sidebar walkthrough](blender-sync.md) for local 0.44 work. The original survey below describes how to reach each underlying generator and the limits of general mesh import.

**Start here for the local 0.43.0 survey and [0.44.0 additions](visual-worlds.md#local-044-additions).** Both were work in progress when inspected. For a new look, try the mirror or settings first. For a permanent painted detail, edit a copy of the image. For a moving object, check who constructs it before opening Blender. Only one production model comes from a GLB. The rest of the visible world is mostly assembled while the game runs.

| Goal | Shortest route | What carries over |
| --- | --- | --- |
| Change my mage or reduce clutter | **Player** · [Appearance and Options](#compare-without-changing-the-art) | Applied character choices or local display preferences. No new artwork |
| Change my spell colour or effect | **Player** · [Spellbook (K)](visual-motion.md#a-spell-you-can-tune-now) | Per-spell colour and animation choices. Leave runes alone for a cosmetic comparison |
| Repaint a face, spell tile, banner or stone | **Image** · [image matrix](#image-matrix) · GIMP or Krita on a duplicate | Exported pixels at the expected path. Keep the layered master separately |
| Change Sada’s collar | **Model** · [Blender and the workshop](#compare-two-different-collars) | One named rigid part and sampled rotation, after a reviewed file replacement |
| Try a different model, recorded walk or entire scene | **Preview** · [Open GLB](art-workshop.md#1-compare-a-file-against-the-mage) | Tab only. No actor, map or save receives it |
| Move a building or a camp, change a route or storm | **Table + code** · [world matrix](visual-worlds.md) | Coordinates and rules regenerate geometry. No scene import |
| Rehearse a pose, adjust a resident, change stone or recolour an effect | **Blender + review** · [sidebar](blender-sync.md) · [control catalogue](visual-catalogue.md) | Accepted fields or RGB digits reach the next build. Check effects in the game |
| Sculpt a new face, add a sleeve or retime a cast | **Code** · [motion matrix](visual-motion.md) · [worked edits](handcraft.md) | Runtime builders, joint math and timing stay with the developer. Give them a marked frame |
| Change text, type, icons, menus or map symbols | **Text + code** · [interface matrix](#interface-and-map-controls) | Source strings, styles and drawing functions. Browser style experiments expire on reload |

**Table** means a list or record inside JavaScript unless a JSON file is named. It still needs a source edit. **Preview** means you can judge a result but cannot save a game asset there. Free desktop editor steps below are recommendations. [Evidence](../design/visual-authoring.md#what-was-checked) distinguishes browser checks from external editing and device checks.

## Compare without changing the art

1. Use a disposable solo profile and the loopback address printed by `npm run dev` in an existing local setup. Avoid a working account. Record location, world hour, device, viewport and current settings. Take matching views in the same light. Put project captures under `test-results/`.
2. Open **Hero → Appearance**. Select lineage and body. Turn the head by dragging. Try **Portrait**, **Armor**, **Full figure**, then **Studio**, **Dawn**, **Forge**. The zoom slider runs 100–155% in steps of five and resets with framing. The close views deliberately hide the weapon. Exit without **Apply** to discard. Applying can affect gameplay, including Dwarf salvage. See [mirror](../../src/client/mage-choice.js) and [DD-005](../requirements/DD-005-gear.md).
3. In play use **P** for the alternate camera, **U** to hide or restore the HUD, wheel, pinch or −/+ for zoom and **M** for the map. A clear screenshot with the HUD hidden must also work with labels and danger circles visible.
4. In [settings](../../src/main.js) record the old values. Switch off Adaptive resolution for a fixed comparison. Change one row below, walk the same path and return. Re-enter a fresh view for mesh or ground differences. Restore each preference and the HUD when finished.

| Player control | Exact choices and limits | If it still looks different |
| --- | --- | --- |
| Graphics, scene resolution | Low 0.75, Balanced 1, High 1.25, Ultra 2. Resolution 75/100/125% scales the preset | Pixel caps and device class still apply. Adaptive changes the workload. Its priority offers automatic, sharpness or frame rate |
| Shadows | Automatic, off, 1024, 1536, 2048. Auto uses none below Balanced, 1024 at Balanced, 1536 on desktop High, 1024 on mobile High, 2048 on Ultra | Resolution and refresh are separate. [Shadow clock](../../src/render/frame-budget.js) uses 10/15/30 Hz bands with refresh and full-rate exceptions |
| Weather effects | Automatic, minimal, light, full | Changes particles. The world still schedules weather and danger |
| Landscape and character detail | Each automatic, light or full in [detail controls](../../src/client/graphics-settings.js) | Scenery density, compact indices and initial reduced rigs have separate gates. Full characters suppress automatic mesh reduction. Mobile ground selection is independent |

## Image matrix

All bare filenames below live in [public/assets](../../public/assets). Sizes are pixels. The [file inventory](visual-index.md#media) gives each exact path. Preserve the format, pixel dimensions, orientation, transparency and crop. A texture is a picture sampled on a surface. It cannot change the outline or make a wall solid.

| Source and count | Where it shows up | How to edit and what can go wrong |
| --- | --- | --- |
| `visages`, `elf-graphite`, `dwarf-faces` · three 1774×887 WebPs | [Skin coordinates](../../src/render/actors/visages.js) choose eight landmark rows per lineage, centres at X 449/1341, 455/1342, 466/1344 respectively. sRGB, no vertical flip. Elf and Dwarf art also appears in [community](../../src/client/community.css) | Paint colour inside existing landmarks. Keep eyes, mouth seam and both halves registered. Lids, lashes, pupils, hair and expressive motion have separate geometry. Missing ink leaves procedural pigmentation |
| Six 180×180 WebPs in [src/portraits](../../src/portraits) | [Entry and HUD stills](../../src/client/mage-choice.css), woman/man with bare, elf- or dwarf- prefix | **Generated.** [mage-portraits.mjs](../../tools/mage-portraits.mjs) renders gear 0, Studio, zoom 1.16, crops 456² at Y 22 and overwrites all six. Fix the model, pigment or capture settings first |
| `atlas.webp`, `relics.webp` · 1254² | [HUD](../../src/client/styles/hud.css) at 420% both axes, [expansion](../../src/client/expansion.css) and [market](../../src/client/market.css) at 202% | Preserve gutters and cell positions. Check adjacent tiles at high scale. Painting a staff icon does not change the staff |
| `hunts`, `oaths`, `frontiers`, `keepers` · four 1536×1024 WebPs | [Chronicle](../../src/client/chronicle.css) and [frontiers](../../src/client/styles/frontiers.css) use 302% × 202% sheets for hunts and oaths. Banners also reach market. Keepers reaches community and [Codex](../../src/client/codex/field-codex.css) | Compare all crop positions and text contrast. `--portrait-x` selects a face in community |
| `sentries`, `eirn` · 1774×887, `far-shores`, `veil` · 1024×1536, `horizon` · 2172×724, all WebP | Codex `--painting`, [Eirn](../../src/expeditions/eirn/eirn.css), [shores](../../src/client/styles/shores.css) `--row` at 100% × 300%, [Lethra](../../src/expeditions/lethra/lethra.css), community backgrounds | Keep three stacked shore bands and check the separate right-side crop. Compare narrow and wide layouts |
| `velthrain.webp` · 1860×846 and `rift-0.jpg` through `rift-2.jpg` · 1100×600 | [Title](../../src/client/styles/base.css) at 79% or 96% horizontal focus and [rift panels](../../src/expeditions/rifts/rift.css) via `--art` | Check title, buttons and panel edges. These backgrounds do not load into the sky |
| `crowns.webp`, `dusk.webp` · 1672×941 and `meridian.webp` · 2172×724 | Catalogued in [artwork](../../ARTWORK.md). No direct current game image reference found in source, HTML or public scripts | Treat as historical until a live consumer is identified. Keep them intact |
| Seven 1024² JPEG pairs and one single normal map | [Surface loader](../../src/render/ground-tiles.js), [masonry](../../src/render/world/masonry.js) and independent regional shaders | Follow the surface table below. Shared rock also sits behind many menus |
| Eight 512² WebP variants | Four ground pairs at mobile startup when quality < 1, resizing is available and the build lists the file | **Generated.** These have already been flipped. A bad size or load falls back to the original on the same texture |

### Surface recipes

For each pair the suffixes are `_diff_1k.jpg` (sRGB colour) and `_nor_gl_1k.jpg` (OpenGL normal directions, numeric data). The first four also have `_diff_512.webp` and `_nor_gl_512.webp`. Masonry numbers below give UV scale and roughness in `maps`. Other shaders have their own scaling, tint and blending.

| Stem | Main users and controls |
| --- | --- |
| forest_ground_04 | [Vale landscape](../../src/render/realm.js) dirt and soil, march fields, grotto, island shore, valley and steppe. The normal also feeds water detail |
| cobblestone_floor_08 | Roads and ground blends, masonry cobble 4.81 / 0.8 |
| rock_wall_08 | Ruins, granite, gates, chambers, background panels, masonry stone 3.35 / 0.84 |
| wood_planks | Wood 2.67 / 0.76, crates, casks, Mireth canals |
| grey_roof_tiles | Roof 3.16 / 0.63 |
| clay_plaster | Plaster 2.35 / 0.89, ceramics, Norrveil snow detail and Selka water |
| marble_tiles | Tile 7.84 / 0.47, Cinder Ring, Orsava glass and Lethra lake |
| fabric_pattern_05 | Only `_nor_gl_1k.jpg` for cloth, banners and Orsava detail. The mage has a separate generated weave |

### Try a warmer stone or cheek

1. In a separate local working copy, keep a byte-for-byte original and a layered master outside served folders. In GIMP open `rock_wall_08_diff_1k.jpg`. Duplicate the layer, warm its midtones slightly and use a tiled view to check edges. Leave the normal untouched. For a cheek use `visages.webp` instead and work beside the nose on one half without moving any features.
2. Export a candidate under a fresh name outside the project. Compare at 100%. For an in-game trial have the maintainer replace only the matching path in the disposable copy. Restart the dev server and reopen in a fresh test profile. Check stone in a wall and menu, or the cheek at all three mirror lights, in play and on the other body.
3. For compact stone, a maintainer with existing local `cwebp` can run `node tools/mobile-tiles.mjs --write` **only in the copy**. This can rewrite all eight. Run `node tools/mobile-tiles.mjs` without the flag to compare GPU bytes and transfer size. For changed faces regenerate the six stills separately. Check the actual requests and both variants. A stale still can survive a correct face edit.
4. Discard the trial copy or put back the original and every affected derivative together. Restart and compare the baseline. For a future accepted change record provenance and review every changed digest and compact `originalSha256` in [asset rights](../../tools/asset-rights.json). [Vite](../../vite.config.js) derives tile revisions at startup/build. A re-export alone does not update rights, package or cache records. Never paint in `dist` or change the shared browser profile.

## Compare two different collars

For a repeatable export with no plugin, see [the Blender walkthrough](../design/blender-workflow.md#first-edit-in-blender) and the [results of the roughness and first-frame tests](../design/blender-workflow.md#local-evidence).

1. Open [Art workshop](http://127.0.0.1:4177/tools/art-lab.html) on the printed local port. Choose **Try prism collar → Save example GLB**. Reopen that download with **Open GLB**. Expect 512 triangles, one draw, 1.370 × 0.070 × 1.370 m and a two-second clip.
2. Now open the [game file](../../src/expeditions/dhoram/prism-collar.glb). Expect **2,752 triangles, three draws, 1.572 × 0.128 × 1.572 m and four seconds**. Frame both, play and scrub. The left mage is a scale reference. The save button only exports the generated example.
3. Import a duplicate of the game GLB in Blender. Retain the origin, scale, node `PrismCollar`, rotation action `PrismTilt` and three materials. At 24 fps include frames 0 through 96. Change the roughness on Hammered brass. Keep Verdigris and Skyglass as references. Export the collection with the baked rotation into a new self-contained uncompressed GLB. Reopen and check the material divisions and loop at 0, 1, 2 and 4 seconds. Keep the editable scene separately.
4. **Remove** restores the lab view. To consider a game replacement, use the [mount checks](../design/visual-authoring.md#the-model-boundary). A workshop success cannot approve a mount. Only a reviewed file at the production path changes play. The [Blender generator](../../tools/prism-collar.py) writes a fresh file, never reads your edit and refuses an existing output. Rebuilding from that recipe loses manual work unless it is carried forward.

## Interface and map controls

| Family | Actual editing route | Preview and exception |
| --- | --- | --- |
| Title, loading, safety and shell | [index](../../index.html), [launch](../../public/launch.js), [base styles](../../src/client/styles/base.css), [privacy](../../public/privacy.html), [native wrappers](platforms.md). Text/CSS and launcher code | Check first paint before the world loads, offline messaging, focus, reduced space and return from background |
| Text, fonts and glyphs | [English](../../src/i18n/en) and [Czech](../../src/i18n/cs) JSON keys, keep placeholders. Base CSS imports Cinzel variable, Alegreya Sans 400/500/700 and Cormorant Garamond 600 italic. [main](../../src/main.js) replaces `data-icon` with Lucide SVGs | Try a CSS colour or font size in browser inspector, reload to undo. Verify diacritics, long lines, gamepad focus and phone rotation. It cannot edit a WebGL mesh |
| HUD, labels and panels | [HUD](../../src/client/styles/hud.css), [panels](../../src/client/styles/panels.css), [view](../../src/render/view.js) label projection, [loot labels](../../src/client/loot-label.js), [touch layout](../../src/client/touch-layout.js) and [viewport](../../src/client/play-viewport.js). See [full style list](visual-index.md#interface) for quests, roster, trade, wars, controls and diagnostics | Seven CSS keyframes in source, `rainfall`, `turn`, `pain`, `show`, `rotateRune`, `orbitTrace`, `flyShard`. The hurt overlay also animates for 380 ms in main. Check safe areas and aim after resizing |
| Local chart, travel, atlas and rehearsals | [chart](../../src/client/chart.js), district and march painters, regional `*-map.js`, [ink marks](../../src/client/atlas/ink-marks.js), [world plate](../../src/client/atlas/world-plate.js) 1200×802, `labels`, `coastlines`, `ridges`, `rivers`. [Map window](../../src/client/atlas/map-window.js) zoom 1–4 | Canvas output is regenerated. [Routes](../../src/client/atlas/world-routes.js) and playable gates own travel. Moving ink leaves travel fixed. Check selected destination, player dot, waypoint, inset and both languages |
| Web and native marks | Inkscape on a copy of [crest.svg](../../public/crest.svg). Public PNGs 180/192/512 are separate. [Swift](../../mobile/crest.swift) draws mobile 180/192/512/1024, Android copies 512, iOS catalogue aliases 1024 and 512 | Keep the aliases. Neither editing SVG nor exporting a PNG updates all marks. Check [manifest](../../public/manifest.webmanifest), title and launcher separately |
| Showcase stills and video | [Manifest-selected previews](../../tools/asset-rights.json) are outputs. Use a copied still for markup or a local free video editor for timing notes | No path back into animation or geometry. Keep transient comparisons separate from deliberate showcase art |

[Next, locate a world object](visual-worlds.md) · [Find a rig or an effect](visual-motion.md) · [Request an editor improvement](../design/visual-authoring.md#proposed-tools-in-order)
