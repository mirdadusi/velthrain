---
id: DD-054
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Prepare the next scene during exploration

A long journey must keep the same visible geometry while bounding the work retained from previous regions.

Walking or travelling into a [hunting ground](DD-082-hunting.md) keeps the same tile size, detail settings and cache budget. All three detail settings must agree on tile edge heights beyond the former border.

## Acceptance criteria

```gherkin
Scenario: Leave a prepared journey at the mobile title screen
  Given settled ground in Sanctuary and an off-site Veilfall preview
  When the mobile session releases its idle terrain and the worker answers late
  Then only visible ground survives and returning to the same place refills the reserve

Scenario: Share an unfinished build
  Given a plot with a partially prepared arch
  When the player arrives before the idle task finishes
  Then one complete arch is published with no duplicate steps

Scenario: Turn away mid-build
  Given a partially built patch at the origin
  When the mage moves eight terrain cells east
  Then the old job stops and only the new region remains

Scenario: Walk across an outdoor tile boundary
  Given a settled terrain patch and an available worker
  When walking brings new ground into the hidden preload ring
  Then the worker prepares the new ground before a local build begins

Scenario: A different spawn is confirmed while the loading cover is up
  Given four pending terrain requests under the starting mage
  When a distant landing replaces the expected starting position
  Then only the confirmed landing has ground and the original replies are ignored

Scenario: Use the terrain already being prepared
  Given four pending terrain requests under the starting mage
  When the worker replies between two startup slices
  Then all four visible tiles use their worker data without a second build

Scenario: Arrive before the worker
  Given four pending terrain requests under the starting mage
  When the first live frame arrives before any terrain reply
  Then the floor is complete immediately and the four late replies lose ownership

Scenario: Prepare the first tile beyond the landing
  Given settled ground in Sanctuary and an off-site Veilfall preview
  When the worker finishes the next terrain samples before the crossing
  Then the first outer tile uses those samples without an extra preview mesh

Scenario: Stream the existing Low ground detail directly
  Given the same forest material on a Low tablet and an Ultra desktop
  When each renderer asks twice for the forest normal
  Then each fetches one revision and only the tablet asks for the prefiltered map

Scenario: Recover a missing prefiltered tile
  Given a Low startup where the small forest colour map cannot be decoded
  When the original image finishes loading
  Then the same material receives the original with its colour and orientation intact
```

## Decisions

[Changing a paired texture](../design/texture-delivery.md#rebuild-or-replace-a-map) · [Artist procedure](../guide/visual-editing.md#surface-recipes). The compact and full variants should depict the same surface with the same orientation. A compact-only repaint is lost on regeneration.

[Pace cold crossings](../design/renderer-pacing.md). When a cut beats a forest preview, keep nearby trees and rocks in place from the first frame. Spread optional grass and litter sampling over subsequent frames. Verify the same blocker transforms before and after the cover appears in the [forest replay](../../tests/streaming.test.js).

[Terrain streaming](../design/terrain-streaming.md) keeps the 42-tile limit and the full local catchment. During startup and travel previews, give pending worker replies a bounded opportunity to supply the original vertex and detail buffers. A live arrival must complete the ground underfoot in that frame. Retire obsolete work when the player changes destinations or leaves the realm. After preparing a distant landing, use only spare worker slots for the next urgent tiles. Keep the current catchment, preview mesh count and first-frame visibility unchanged. Never wait for these optional replies.

[Texture delivery and GPU budgets](../design/texture-delivery.md) preserve full-size faces, armor detail, foliage and geometry. Limit mobile substitutions to the eight ground maps already reduced before first draw. Keep the existing 1K originals for other settings and recover a missing file before the loading batch finishes.

[Implementation guide](../guide/cinder-ring.md)

At the mobile title screen [release idle terrain](../design/terrain-streaming.md#mobile-session-exit) and unowned costumes. Keep visible ground and shared actors valid. Preserve warm reconnects, brief menus, active journeys and desktop cache policy. Check repeated departures and returns with the same renderer.

## Implementation

[Session exit](../../src/main.js) · [View lifetime](../../src/render/view.js) · [Outfit pins](../../src/render/actors/pattern-cache.js)

[Realm previews](../../src/render/realm.js) · [Device jobs](../../src/client/world-jobs.js) · [Vertex and index buffers](../../src/render/terrain-data.js)

[Surface library](../../src/render/ground-tiles.js) · [Upload queue](../../src/render/loading.js) · [Asset revision checks](../../src/server/static-site.js)

[render/slices.js](../../src/render/slices.js) · [render/terrain-cache.js](../../src/render/terrain-cache.js) · [render/world/architecture.js](../../src/render/world/architecture.js) · [server/static-site.js](../../src/server/static-site.js)

## Verification

[Phase 14 cold starts and crossings](../evidence/phase-14.md)

[Mobile character return](DD-067-return-loading.md) · [Phase 12 measurements](../evidence/character-return.md)

[Phase 11 evidence](../evidence/session-pressure.md) · [Return to play](../../tests/return-browser.mjs) · [Shared outfits](../../tests/actor-pressure.test.js)

[Terrain steps](../../tests/terrain-steps.js) · [Terrain scheduling](../../tests/terrain-cache.test.js) · [Worker transfers](../../tests/world-worker.test.js)

[Streaming steps](../../tests/asset-steps.js) · [Lossless encoding check](../../tools/mobile-tiles.mjs) · [Allocation budget](../../tests/asset-budget-browser.mjs) · [Release measurements](../evidence/textures-0342.md)

[Steps](../../tests/ring-steps.js) · [streaming.test.js](../../tests/streaming.test.js) · [travel-profile.mjs](../../tests/travel-profile.mjs) · [cache-browser.mjs](../../tests/cache-browser.mjs) · [Measurements](../evidence/cinder-ring.md)
