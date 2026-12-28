---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain 0.37.3 · Adaptive graphics

## What changed on 28 December 2026

An iPad Pro player reported a freeze and unexpected loss of detail without touching Settings. The previous build could reduce the scene tier after a cluster of short hitches, then replace the lighting configuration during play. An isolated gap longer than two seconds resets the sample window. It cannot trigger a downgrade by itself.

The [tablet controller](../design/adaptive-recovery.md#keeping-detail-during-a-short-interruption) now requires sustained pressure or recurring freezes. It schedules a change after the current draw. The [lighting rules](../design/travel-preparation.md#automatic-changes-during-play) keep the selected lighting programs, adjust depth cadence and preserve explicit overrides. A manual Low start still saves more graphics memory. These changes apply across devices. The game does not infer a player's preferred detail from a model name.

## Compare the same walk

Use the [browser harness](../../tests/quality-switch-browser.mjs) in Chrome and again with `WEBKIT_BIN` set to the installed Playwright WebKit launcher. Both use a disposable loopback socket, a walking mage in Sanctuary, touch input and a 1376 × 900 viewport. The harness warms 120 frames, then presents three 460 ms intervals to the controller using synthetic animation timestamps. Actual work, WebGL submissions and the next 40 frame intervals are observed with a separate real clock. The test deliberately forces a transition and does not recreate a particular user's session.

On the existing Mac, the previous web entry `mKc4t13t` failed the regression. Both fixed controls had zero shader compilations and program links at the comparison point. The first adaptive Low draw changed the buffer to 1032 × 675.

| Browser and revision | First adaptive callback | Gap to next callback | Shader compilations | Program links |
|---|---:|---:|---:|---:|
| Chrome 0.37.2, two runs | 173.3–177.5 ms | 174.2–178.4 ms | 38 | 19 |
| Chrome 0.37.3 | 5.0 ms | 15 ms | 0 | 0 |
| WebKit 0.37.2 | 858 ms | 904 ms | 42 | 21 |
| WebKit 0.37.3 | 6 ms | 15 ms | 0 | 0 |

The frozen entry `Cp6X1vMj` made zero shader compilation or program link calls throughout all six measured windows. The following values include the entire measured window, including time between tasks.

| Setting | Chrome longest frame | WebKit longest frame | Final buffer |
|---|---:|---:|---|
| Fixed Balanced | 17.3 ms | 16 ms | 1376 × 900 |
| Adaptive Balanced | 18.6 ms | 18 ms | 1032 × 675 |
| Fixed Low | 18 ms | 16 ms | 1032 × 675 |

The [controller examples](../../tests/adaptive-recovery.test.js) also cover 60 and 120 Hz, a pair of interruptions, a brief cluster, repeated pressure, recovery and cancellation. The [display](../requirements/DD-050-displays.md) and [lighting](../requirements/DD-051-lights.md) scenarios failed before the change. A separate [shader timing check](../../tests/travel-preparation.test.js) rejects stale completion after scene cancellation.

## Limits and follow-up

These are desktop browser measurements. The original multi-second iPad Pro freeze has not been reproduced at its full duration. Other shader variants can still appear when encountering new materials. A busy client can also delay world message processing. The [optional report](../guide/diagnostic-reports.md#reading-a-freeze) separates the preceding render, shader submission, readiness, graphics changes and first draw after a change. The player reviews the report before sharing. Only the last eight freezes are included. Keep individual submissions private.

Repeat the [tester route](../../mobile/play/closed-test-feedback.md) on iPad Pro and Redmi Pad SE. Start with the player's usual preset. Compare fixed Balanced and fixed Low on the same road, then restore the player's setting. Check camera motion, legibility during the fight and recovery afterwards. Keep the 200-player ceiling. The [earlier two-hour check](save-recovery.md#reading-the-next-run) predates this build. The stopped day remains incomplete.

## Hosted update

On 28 December 2026 at 16:09 UTC the [tested revision](https://github.com/mirdadusi/velthrain/commit/164cd0efcf50856da69ccf7076564e67fe25e057) replaced 0.37.2 on [inspaired.tech](https://relax.inspaired.tech/velthrain/). This hosted update includes [walking, weather and loot](walking-and-loot.md) and [save recovery](save-recovery.md). It serves existing web, Android and iOS clients. Native version 0.32.0 and Play enrollment are unchanged. The deployment used the existing hosting allowance.

The frozen source fingerprint is `c0f8c32ae65b78cbff6fd79f6d5707706bdb8cf4e7d2ef76d2529d52c31007e0` and the bundle digest is `72a50a9d860782bf65f7fd399ade428935651c4a3e05d1f6bc0d63845f97552c`. Both browser engines exercised the upgrade from 0.37.2, worker cache change, rollback and return with the same level 20 hero and equipment. Recovery drills passed from 0.35.0, 0.36.0, 0.37.1 and 0.37.2 using disposable worlds. Follow the [rollout and recovery procedure](../design/release-checks.md#decide-and-operate). Preserve subsequent progress, bans, deletions and trades if recovery is needed.

The deployment build matched the tested source and bundle. All 1,397 game tests passed, including 253 behavior scenarios. The host passed 21 menu tests and 10 integration and retention tests. None were skipped. Chrome and WebKit passed the diagnostic preview and consent checks and resumed held movement after a simulated save delay. Chrome also passed weather, ground contact and Ultra clarity checks. Desktop and touch Ultra at 1920 × 1080 retained 64,016 hero triangles, 2048-pixel shadows, reflections and multisampling.

The server was idle at the switch. The deployment created a private checkpoint and verified it with the incoming code. All 100 deployed web files matched the tested bundle by SHA-256. A disposable Chrome profile opened the old Czech menu before the switch, then reopened on `Cp6X1vMj` with its service worker active and a local storage marker intact. A fresh WebKit profile opened the English menu. Both displayed game 0.37.3 with simulated Android or iOS launcher identifiers. Neither session signed in or submitted a report.

Three consecutive five-second samples showed a ready realm, zero save failures, no warnings and 100% world speed with zero players. This verifies startup only. The 200-player limit, device testing and [endurance work](../roadmap.md#0373--stable-graphics-during-play) remain unchanged.
