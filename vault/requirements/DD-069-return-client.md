---
id: DD-069
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Understand the same world on different clients

Show both versions and deliver translatable feedback with a stable action ID. Clients with legacy notices must still show readable messages.

## Acceptance criteria

```gherkin
Scenario: Wrapper version
  Given an existing iPhone launcher on the shared web build
  When the player opens version diagnostics
  Then the current game and the 0.31.0 shell are identified separately

Scenario: Android update identity
  Given the Android candidate and an installed build 3200
  When each opens the same hosted game
  Then only the candidate reports the current Android release and the old client keeps its real version

Scenario: Combat travel
  Given a returning mage carrying a passage scroll during combat
  When the mage tries to travel to the first stone
  Then the travel warning has a Czech translation and the scroll is kept
```

## Decisions

Match the Android candidate's displayed version and WebView agent to the game release. Use a strictly increasing Play code for the same package and maintain the existing Alpha track, eligible testers and countries. Previously installed clients must keep reporting the installed version even when the hosted game advances. Leave the separate iOS build unchanged until its own update.

Supply the hosted version at build time and preserve the native version from the launcher. Match optional packaged launchers to their own manifests and current notices. Reject mismatches before producing an archive. A web-only release always omits the native binaries. Keep package scripts and dependency metadata out of the web client. See the [build boundary](../guide/platforms.md) and [asset reuse](DD-052-bundles.md).

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[mobile-runtime.js](../../src/client/mobile-runtime.js) · [Project packaging](../../tools/package.mjs) · [Native archive checks](../../mobile/checks/archives.py) · [index.js](../../src/i18n/index.js) · [sim.js](../../src/core/sim.js) · [Android version helper](../../mobile/android/version.mjs) · [Manifest and agent verification](../../mobile/android/verify.py)

## Verification

[Android alignment and rollback checks](../../tests/client-build.test.js) · [Hosted and installed versions](../../tests/return-steps.js) · [Android release evidence](../evidence/world-0420.md#android-4200)

The [0.37.2 hosted check](../evidence/qualification-0372.md#hosted-update-for-closed-testers) exercised a returning Czech profile and a new English profile with different Android launcher identifiers. Compare game and launcher versions independently after a cached restart.

[Steps](../../tests/return-steps.js) · [notice-events.test.js](../../tests/notice-events.test.js) · [client-build.test.js](../../tests/client-build.test.js) · [client-archives.test.js](../../tests/client-archives.test.js) · [cross-platform.mjs](../../mobile/checks/cross-platform.mjs) · [Test record](../evidence/safe-return.md)

For the 0.37.2 candidate, the first Settings assertion exposed a simulated client version taken from the web package. With the identifiers read from the native projects, WebKit and Chromium showed game 0.37.2 with iOS and Android 0.32.0 respectively. Two local accounts exchanged chat, rotated and took an elder quest. The WebKit mage signed back in through Chromium with its quest intact. The archive check rejected both local 0.31.0 (3100) test binaries and accepted the explicit web-only selection. These checks cover local browser engines and packaging. Physical upgrades, device performance and store availability remain separate checks.
