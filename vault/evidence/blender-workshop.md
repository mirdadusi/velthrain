---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 5 · Local verification

[DD-097](../requirements/DD-097-visual-sync.md) · [Workshop guide](../guide/blender-workshop.md) · [Design](../design/blender-workshop.md) · [Direct edit limits](direct-art.md)

Local 0.44.0 working tree on `2f04859`, 30 December 2026. Other changes were in progress. The Vaultbench 0.5.1 extension was installed. Its direct controls were unavailable, so validation used the native project Markdown, source map and local checks. The trial ran in disposable checkouts with Blender 5.3.0, Node 26.15.1 and installed Chrome. No source artwork was accepted in the shared project.

## Editor checks

* The new DD-097 example first failed on an undefined step. The implemented case rejects a stone slider hidden by a shader expression and allows a tint-only graph. All seven focused examples passed.
* [The workshop exercise](../../tests/blender-workshop.py) launched two separate background Blender processes. The first changed width, brass, Fireball roll, RGB, a mage vertex and three weights, a recovery curve and a stone finish. Duplicate finish targets and a masked slider failed before publication. The second reopened the draft after an unrelated edit, verified the re-export, and built the source and draft studies. An edit after comparison and a changed source were rejected.
* The isolated game used the candidate width and served its health endpoint. Local Chrome reached the application's ready state with no page exception. Stopping the preview left the source checksums unchanged. The first run could not find the matching Playwright browser binary. The test now uses the project's installed Chrome fallback.
* Acceptance in the temporary checkout regenerated the brass collar and checked both mounts. The accepted source retained the edited weights, curve and shader. A later source edit blocked rollback. Undo restored the previous bytes. The harness also simulated a journal with only one destination replaced and a failure on the second guarded write. Both recovered the original files.
* The existing [visual panel](../../tests/visual-sync.py) and [direct editing](../../tests/direct-art.py) tests passed. Nineteen focused Node tests passed across the visual bindings, direct art, rig construction, prism and choreography suites. The Mac launcher passed zsh syntax validation. The installed Blender API exposed the panel icons and confirmation arguments used here.

The regenerated source map passed with 1,001 entries. Four vault checks and 341 BDD scenarios passed.

## Scope of the checks

This change is confined to local authoring, tests and documentation. The source audit reported 509 source entries, 474 browser, 141 host, 110 shared and 105 simulation with no cycles or unreachable modules. The workshop introduces no game-side modules. No production frame-time or device benchmark was rerun for this phase.

The tests exercise the operators in background mode. They do not cover Finder double-click, the visible sidebar layout, manual painting, a physically interrupted filesystem operation, every subject, playback quality or a multiplayer session. The browser test stops at application readiness. Review actual art and affected gameplay before shipping. Blender changes the local working copy only after acceptance or rollback.

## Repeat locally

Use the existing installation from the project folder. The integration test creates and removes its own temporary checkout and configuration.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 --python tests/blender-workshop.py
node --test --test-concurrency=2 tests/{visual-bindings,direct-art,rig-construction,prism,choreography}.test.js
npm run guide:check
npm run check:vault
npm run test:bdd
```
