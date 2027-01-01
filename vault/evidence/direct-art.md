---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Direct Blender editing verification

[DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/direct-art.md) · [Walkthrough](../guide/direct-art.md) · [Earlier synchronization checks](visual-sync.md)

Local 0.44.0 work on `2f04859` with unrelated work in progress, 29–30 December 2026. Used existing Blender 5.3.0 in background and offline mode, Node 26.15.1, Vite and local Chromium. Vaultbench 0.5.1 was installed. Direct extension operations were unavailable, so the project Markdown, source map and executable checks were used. No release, software installation, hosted service, player data or live art change.

## Exchange checks

* Two new DD-097 examples failed on missing definitions before implementation and now cover the three-influence layout, curve window and material expression. The [negative checks](../../tests/direct-art.test.js) exercise invalid editable records, stale revision, duplicate joints, excessive influences, over-budget graphs and preserved static indices.
* [The extended Blender test](../../tests/direct-art.py) opened **139 direct editing targets and 418 mesh patterns** with no pending changes on entry. The rehearsal selector still exports all 140 studies, 95 with animation in the sampled modes. The separate lantern and barrel test board has no production batch identity. It keeps numeric and colour controls. Counts refer to the selected study combinations, not every possible outfit or appearance.
* Initial checks found dropped unused vertices in wildlife and a crypt, plus four identically named hoof bones. The final importer compares exactly the IDs referenced by triangles and uses distinct names for the temporary hoof groups. No game bone was renamed.
* In temporary files the test moved a mage vertex, rejected an excessive move and a fourth weight, accepted three weights, rejected topology edits and reloaded the position and weights. It also changed a crypt stone batch and reset that pattern. Reapplying a stale proposal failed without changing the source. The direct scene and the original numeric panel tests both passed.
* An edited Fireball Bézier curve reopened with a peak of 0.65. The 129 generated values agreed with Blender at their sample points within 0.0001. This bound applies to the tested curve at those points. A stone material using linked Facing, Value and Add nodes and a tint survived acceptance and reopening. The test rejected an unsupported clamped node.

## Production comparison

The reference was the working tree before direct editing, including the earlier numeric and colour workflow. The new empty record produced identical production files in matched isolated builds. A separate disposable checkout accepted five changes in one transaction. They covered a mage position and three weights, one Meridian metal vertex, Fireball recovery, stone shading and the actor cloth mask. Only that accepted record was carried into the matched build for comparison, excluding concurrent changes to the loading screen and renderer. Compiled output contained sparse positions and weights, the sampled curve and shader expressions. A native Node check built the mage from this record and verified the corrected height of 1.715 m and three weights of 0.10, 0.85 and 0.05 with the fourth lane clear. No test correction was copied into the shared project.

| Local build | JavaScript bytes before compression | Delta |
| --- | ---: | ---: |
| Matched baseline | 2,956,868 | 0 |
| New editor with no accepted edits | 2,956,868 | 0 |
| Five trial entries | 2,960,290 | +3,422 |

The existing large-chunk warning remains. [Chromium asset checks](../../tests/asset-budget-browser.mjs) compared reference and edited worktrees via local Vite. At Low the street and sanctuary used 404 and 284 draws. At Ultra they used 667 and 530. Triangle counts, geometry storage, texture storage and encoded art network bytes matched the reference. The art metric excludes the JavaScript increase above. These checks cover resource counts and WebGL errors. They do not measure frame-time percentiles or mobile performance.

## Review limits

The [normal panel test](../../tests/visual-sync.py), the [study exporter sweep](../../tests/visual-preview.mjs) and 289 focused Node checks across 55 files passed. The refreshed source map passed with 996 entries. All four vault checks and 340 BDD examples passed, including six for DD-097. The source audit found 509 source entries, 474 browser, 141 host, 110 shared and 105 simulation with no cycles or unreachable modules. No UI, editor or filesystem code entered the simulation or host graph.

Background tests did not manually exercise brushes, interactive file dialogs or visual judgement. Check final clearance, seam quality, all affected users of a shared pattern, low-detail variants, warnings, multiple clients and physical devices before shipping new art. There is no arbitrary mesh replacement, full action retargeting or general node compiler. [Rollback](../guide/direct-art.md#export-and-review) preserves the old generators and the independently accepted visual values.
