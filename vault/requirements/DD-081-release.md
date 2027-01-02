---
id: DD-081
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Identify the game that players will receive

An operator needs to trace a candidate from source to the built browser files and a complete local observation. The same version label can describe different builds. Stop if a runtime file changes, a release entry is missing or endurance evidence belongs to another revision. Retain the operating limits and describe any device or store gaps before authorizing a release.

For the [0.45.1 Alpha patch](../design/release-checks.md#alpha-patch-0451), identify the published 0.45.0 source and exercise the browser and host rollback path with that exact baseline. Confirm the Android upload certificate against 4500. Keep the existing closed Alpha audience and record publishing review separately from availability.

For the [0.45.2 Alpha patch](../design/release-checks.md#alpha-patch-0452), rehearse upgrade and rollback from the exact published 0.45.1 source. Verify [the Low silhouette](DD-071-hero-detail.md#verification), tablet quality recovery and steering. Check Android code 4502 against the 4501 signing certificate. Preserve the existing Alpha audience and record each channel independently in [the release record](../evidence/rollout-0452.md).

## Acceptance criteria

The [editable archive](../design/release-checks.md#local-045-rehearsal) must include the offline Blender launcher, workspace guidance and both reviewed workflow definitions. Check local Vaultbench links in the staged tree before creating the archive. Fail packaging on broken references without replacing the last good ZIP.

When two [local previews](../design/release-checks.md#local-045-rehearsal) share a checkout history, validate each supplied version independently. Rehearse a rollback with that version's own host, save and browser origin. Reject a mislabelled baseline before switching. Identify untested channels separately.

```gherkin
Scenario: Catch an edited host even when the version stays the same
  Given a release rehearsal with a recorded source fingerprint
  When only the server entry point changes
  Then the earlier rehearsal cannot qualify this source

Scenario: Catch a changed bundle in the release directory
  Given a release rehearsal with a recorded source fingerprint
  When a built module changes without changing its filename
  Then the candidate must be built and checked again
```

## Decisions

[Release checks](../design/release-checks.md) · [Continuous observation](DD-080-observation.md) · [Recovery](DD-078-recovery-drill.md)

## Implementation

[Candidate checks](../../tools/release-check.mjs) · [Supervisor](../../tests/observe-realm.mjs) · [Packaging](../../tools/package.mjs)

## Verification

[0.45.0 candidate](../evidence/candidate-0450.md) · [Local rehearsal](../design/release-checks.md#local-045-rehearsal) · [Host rollback](../../tests/recovery-drill.test.js) · [Regional saves](../../tests/regional-upgrade.mjs)

[Steps](../../tests/release-steps.js) · [Receipt tests](../../tests/release-check.test.js) · [Browser update](../../tests/release-browser.mjs) · [Release decision](../evidence/qualification-0372.md)
