---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 6 · Character workshop verification

[DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/character-workshop.md) · [Artist walkthrough](../guide/character-workshop.md)

Local 0.44.0 work on `2f04859` with unrelated work in progress, 30 December 2026. Used existing Blender 5.3.0 in background and offline mode, local Node, Vite, Chrome and the simplifier bundled with Three. The installed Vaultbench extension did not expose direct operations. Used the project's native Markdown and checks. No trial art was accepted into the shared checkout.

## Exchange

* Two new DD-097 examples first failed on missing steps and then on missing modules. The completed checks cover keyed endpoints and midpoint plus rejection of an open surface. [Focused tests](../../tests/character-art.test.js) also check release, interruption, support leg, unknown bones, stale rigs, expression budgets, bad indices, winding and missing grips.
* [The Blender test](../../tests/blender-character.py) keyed head, arm and knee, reused the action on the knight, archer, warden and resident editing rigs and accepted the mage run and knight attack. A shared world head received one point on each of three shape keys. The trial changed a staff and badge, saved and resumed the draft, compared, accepted, reopened and undid it. The staff reduced from 76 to 26 triangles. The small badge retained 80. The [runtime exercise](../../tests/character-runtime.mjs) checked the resulting full, reduced, compact and distant paths, weights, crop boundary, face driver and effect marker.
* The Phase 5 restart and recovery test, direct art test and original visual panel test passed. The preview sweep exported 140 studies with geometry and 95 with animation. The exporter still reports unsupported shader materials and some normalized normals. Blender cannot reproduce every game shader.
* 154 focused Node checks, four vault checks and 346 BDD scenarios passed in the last full run, including nine for DD-097. The refreshed source map covered 1,007 entries, including concurrent changes to the loading flow that were outside the matched build comparison. The source audit counted 510 source entries, 475 browser, 141 host, 110 shared and 105 simulation with no cycles or unreachable modules.

## Cost comparison

The reference was the working source immediately before Phase 6. Matched isolated builds with an empty art record had byte-identical production output. The edited build used the five entries above. Uncompressed JavaScript increased from 2,953,165 to 2,963,826 bytes (+10,661). The pre-existing large chunk warning remains.

The [asset budget route](../../tests/asset-budget-browser.mjs) ran separately in the isolated reference and edited copies. For the matched face measurement the temporary harness selected the human woman on the local hero in both copies. Both profiles passed their existing absolute budgets. Counts below are for that scene. Storage estimates are bytes. Art traffic excludes JavaScript.

| Profile | Street and sanctuary draws, both builds | Peak texture before → after | Peak geometry before → after | Encoded art, both builds |
| --- | --- | ---: | ---: | ---: |
| Low | 404 and 284 | 61,616,332 → 62,263,180 | 32,259,991 → 32,187,627 | 9,249,800 |
| Ultra | 667 and 530 | 156,952,932 → 157,599,780 | 39,087,607 → 38,972,672 | 13,331,915 |

Three expression targets on the 13,476-point head added 646,848 texture bytes. The sample staff is simpler than the original. Its geometry reduction cannot be generalized to other meshes. No physical device, frame-time percentile, manual brush, visible panel, all-outfit clearance, large library stress or multiplayer sign-off is claimed. Check speech, eyes, staff clipping, character selection, lower detail and gameplay before shipping actual artwork.

## Repeat locally

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 --python tests/blender-character.py
node --test tests/character-art.test.js tests/actor-pressure.test.js tests/rig-construction.test.js
node tools/art-review.mjs --check
npm run guide:check
npm run check:vault
npm run test:bdd
```
