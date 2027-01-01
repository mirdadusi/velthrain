---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Blender and source editing

For the next local implementation see [direct mesh, weight, curve and shader tests](direct-art.md). The counts and limitations below describe the preceding stages.

[DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/visual-sync.md) · [Reproduction and rollback](../guide/blender-sync.md)

29 December 2026 on a local Mac. Base `b884343`, working package 0.44.0, Blender 5.3.0, Node 26.15.1 and Three.js 0.187.0. Other 0.44 work was in progress. Comparisons used temporary copies of the same tracked and non-ignored untracked source and local dependencies. No release, live world, user preference, versioned asset or rights record was changed by the experiment.

## Phases 3 and 4 in local 0.44

The baseline was the local working tree on `b884343`. The shared checkout advanced to `2f04859` during unrelated Safari work. The 40 bound modules, source record, ranges, build transform and Vite configuration still matched the isolated comparison files. Source map generation in a disposable copy produced 990 entries. Review of the final delta found only the two expected Python line counts. The source audit reported 507 entries, 472 browser, 141 host, 110 shared, 105 simulation, no unreachable files and no cycles. The project guide check, four Vaultbench checks and all 332 BDD examples passed locally. The native Vaultbench Markdown and project checks were used without driving the VS Code extension UI.

The new DD-097 examples first failed on missing steps. They now verify one batch per finish and compare five gestures at 30, 60 and 120 Hz. The [sampler](../../tests/visual-poses.mjs) isolates module state. At the nearest frame to 175 ms the early pose matches. At 300 ms the edited Fireball wrist differs. At one second the pose matches again. The other four spells and all five clocks agree.

* [Blender in background](../../tests/visual-sync.py) exercised every numeric field in a single proposal and validated the result. A separate mixed change to width, roughness, stone and Fireball passed review, application and refresh on temporary files. The colour test selected an actual interior swatch, checked a dry run, changed only the intended digits, rejected stale reapplication and reloaded the accepted colour. The test exposed and resolved a CLI entry check that failed on a temporary path with a symlink.
* The [sweep](../../tests/visual-preview.mjs) exported geometry for 140 targets. 95 included animation in the sampled mode. It exercised the eleven mage choices, including all five spells, and compared the early and recovery staff positions across a changed roll. Three.js normalized some normals during export. This checks GLB construction, not visual fidelity of every study.
* Blender imported the 37-bone elf mage with tier 5 weapon and armour. The largest staff-tip deviation from the game sample across 61 frames was 0.00164 m after axis conversion. Two imports and removals returned the same object, mesh, action and material counts. The original collar recipe also passed the [mount checker](../../tools/check-collar.mjs).
* A separate trial exported five Blender changes to a disposable checkout. All four DD-097 examples passed after acceptance. The production chunks contained the requested values for globe spin (0.123), stone roughness (0.673), Fireball roll (0.126), Yrsa’s jaw (0.923) and grass bend (0.414). No trial values were applied to the shared checkout.
* The matched baseline included the earlier two-control pilot. With default values the two isolated production builds had **100 identical files**, 26,998,192 bytes total and 2,956,207 JS bytes. The existing large-chunk warning remains. No editor record or lookup was added to the output. Unrelated simultaneous development was excluded from this comparison.
* Local Chromium [asset budget](../../tests/asset-budget-browser.mjs) results matched at both presets. Street and sanctuary draw counts were 404 and 284 on Low, 667 and 530 on Ultra. Triangle counts, geometry bytes, texture bytes and network bytes matched the reference. Browser checks for Combat Codex, mirror and equipment inspection passed. 219 targeted Node checks passed across 40 files.

The [extended Blender check](../guide/blender-sync.md#verify-and-undo) imported every study in a clean background session, sought to its midpoint and cleared the preview. All 140 returned to the starting object, mesh, action, material and collection counts. A separate local check resolved the sidebar property paths and found all four Fireball controls with the search field.

These are authoring and default regression checks. They do not measure frame times on physical devices, qualify every combination of slider extremes, test interactive panel layout, validate every colour or guarantee a new composition clears equipment, remains readable or works on two clients. Full shader, texture, animation-curve, topology and physics round trips are outside the contract. The [walkthrough](../guide/blender-sync.md) distinguishes study controls from real game checks.

## Original two-control pilot

The following records the earlier baseline and its own test counts.

## Two directions

* The two new [BDD examples](../requirements/DD-097-visual-sync.md) failed on the missing source before implementation. The [Blender test](../../tests/visual-sync.py) then changed both source fields in its own copy to 0.40. Refresh updated the twelve linked marks and the real collar material. In the opposite direction the artist values 0.53 m and 0.45 reached a proposal, review, explicit application, clean refresh and regenerated collar. Reapplying left the modification time unchanged.
* The same test refused an empty export, an existing destination, a project destination, unknown properties, duplicate JSON keys, booleans, strings, excessive precision, non-finite numbers and invalid ranges. Changing the source roughness to 0.37 while the 0.45 edit was pending blocked both refresh and application. The earlier edit and both source values survived. Explicit reset restored the accepted width.
* A separate CLI replay exported both changes from Blender and used the [review command](../../tools/visual_sync.py). Width passed immediately. DD-097 correctly rejected the old brass. After a temporary recipe bake, [candidate verification](../../tools/check-collar.mjs) passed and both examples passed with the candidate in the disposable game copy. The same candidate failed when checked against the original 0.31 source. The original recipe values regenerated the approved 81,592-byte GLB byte for byte.
* The existing build rights check rejected an unreviewed replacement digest, as required. No bypass or automatic hash approval was added. Restoring the original brass and GLB while keeping the 0.53 m test width produced a valid build with 0.53 in the room builder. The checked-in defaults remain 0.43 m and 0.31.

## Cost and gameplay

Compared `npm run build` on matched copies after checking disk and capture policy. The first direct JSON import retained the unused brass value in a browser chunk. The final [Vite constant](../../vite.config.js) removed both source keys and the record path from the built JavaScript. No Blender, review or schema code is imported by the game. Both builds reported the existing large-chunk warning above 700 kB.

| Metric | Baseline | Pilot with original values |
| --- | ---: | ---: |
| Generated files | 100 | 100 |
| JavaScript bytes before compression | 2,955,284 | 2,955,286 |
| Halls chunk bytes | 81,052 | 81,054 |
| Observatory mesh objects | 21 | 21 |
| Observatory mesh triangles | 48,609 | 48,609 |
| Sum of mesh attribute and index bytes | 3,042,636 | 3,042,636 |

For the one-off mesh comparison, fix the random sequence at seed 937, use [masonryKit and furnish](../../tests/houses.test.js) on BUILDINGS[1] and traverse mesh objects only. Sum index or vertex counts divided by three. Hash the attribute arrays followed by the index per mesh. The baseline and pilot matched. At 0.53 m the position data changed with the same counts and sizes. These sums count references, not measured GPU allocation.

* [Browser asset budget](../../tests/asset-budget-browser.mjs) against the original copy passed Low and Ultra. The street and sanctuary profiles had equal draw and triangle counts, texture and geometry storage, and encoded asset bytes, with 18 asset requests per profile. These routes complement the separate Meridian mesh check.
* [Chromium door tour](../../tests/doors-browser.mjs) on the built pilot passed the cathedral and observatory interactions, map handoff, mobile layout and solo and shared save checks. It exercised the original artwork.
* [Architecture audit](../../tools/code-atlas.mjs) found 506 source entries, 471 browser, 141 host, 110 shared, 105 simulation, no cycles and no unreachable entries. The extra browser source is the value record. The production loop and server have no new synchronization work.

## Coverage boundaries

The initial shared snapshot had three missing DD-059 step definitions from simultaneous loading work. The subsequent snapshot included those definitions. In the final isolated snapshot, `npm run guide:write` left the 982-entry source map unchanged. `npm run guide:check`, all four `npm run check:vault` checks and all 329 `npm run test:bdd` examples passed, including both new DD-097 examples. The 44 focused checks passed across houses, streaming, prism, asset rights, choreography, wardrobe and ground sampling. The Blender test runs separately from Node and requires a local Blender installation. See [commands](../guide/blender-sync.md#verify-and-undo).

Headless Blender exercised scene creation, edits, refresh, reset, the export operator and the recipe. Interactive sidebar layout and the file chooser were not manually verified. The collar checker is deliberately specific to a material-only bake from the existing recipe. No general scene round trip, animation editing, physical-device measurement, frame-time claim or automatic deployment is covered.
