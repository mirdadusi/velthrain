---
id: DD-068
type: requirement
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Animate a reviewed GLB alongside a procedural mage

The instrument remains usable during a failed asset load. Attachments are cosmetic and cannot alter the spell origin or activate a quest.

## Acceptance criteria

```gherkin
Scenario: Unavailable model
  Given Sada’s instrument before the first quest step
  When the optional model cannot load
  Then the original prism remains usable and nothing was attached
```

## Decisions

[DD-097](DD-097-visual-sync.md) links [shared brass roughness](../design/visual-sync.md) to the recipe. A pending material proposal leaves the current mounts untouched. A changed source needs a reviewed bake.

[Model handoff](../design/visual-authoring.md#the-model-boundary) · [Artist comparison](../guide/visual-editing.md#compare-two-different-collars)

The station and eligible local staff display the same tilt at the same world time. The mount owns position and scale. Losing the named part or usable clip leaves the decoration absent and the instrument usable. The workshop example has a separate duration and cannot publish a replacement.

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[Production GLB](../../src/expeditions/dhoram/prism-collar.glb) · [Generator](../../tools/prism-collar.py) · [Local staff](../../src/render/view.js) · [Workshop only](../../tools/art-lab.js)

[prism.js](../../src/expeditions/dhoram/prism.js) · [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js) · [rights.mjs](../../tools/rights.mjs) · [static-site.js](../../src/server/static-site.js)

## Verification

[Blender round trip and negative controls](../design/blender-workflow.md#local-evidence) · A named four-second clip can still lose its first pose. Compare sampled rotation at both mounts when reviewing material-only changes.

[Workshop export and reload](../../tests/art-lab.mjs) · [Test boundaries and proposed checks](../design/visual-authoring.md#what-was-checked). The executable example above covers the failed request. The paired mounts and retry belong to the separate prism tests.

[Steps](../../tests/return-steps.js) · [prism.test.js](../../tests/prism.test.js) · [asset-rights.test.js](../../tests/asset-rights.test.js) · [dhoram-browser.mjs](../../tests/dhoram-browser.mjs) · [Test record](../evidence/safe-return.md)
