---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 17 · Choosing a mage and walking through delays

1 January 2027 · Local branch based on 62b04ba with [Phase 15](phase-15.md) and [Phase 16](phase-16.md) present. The [hosted release](rollout-0450.md) remains separate. These are synthetic observations from the local game and disposable accounts. No tester record was copied into the project.

## Two journeys

[DD-056](../requirements/DD-056-characters.md) · [Choosing a journey](../guide/cinder-ring.md#choosing-a-journey) · [Browser steps](../../tests/roster-browser.mjs)

The former Continue Journey control resumed the local world. Online sign-in selected the account’s last slot. The difference was reproducible with a fresh device save and an unrelated account. The first example failed because neither form explained the difference. A mobile check also found the solo appearance selector above the login fields.

Check that Continue solo names the local mage and The Ashen Vale says Online. In the account screen, scroll to the solo action for the same local save. Sign in with the first online name and select Your characters to inspect slots. Return to the title, open solo again and sign in again. The fixture checks the local name, two online characters, last slot, original login and a desktop password retry. The small login screen keeps the two sign-in actions ahead of solo choices. The travel tip stays on registration.

## Cloak

[DD-049](../requirements/DD-049-motion.md) · [Rig decision](../design/ADR-002-rigs.md#cloak-motion) · [Joint samples](../../tests/frame-steps.js)

The old wave multiplied changing wind by elapsed session time. The table shows the largest sampled local rotation speed in radians per second across six cloak joints, with a fixed heading and no hit, at the hour mark. Each simulated run settles for one second and measures five more. The first failing case reached 14.32 at 30 Hz. The bounded wave preserves idle motion.

| Refresh | Before | After |
| --- | ---: | ---: |
| 30 Hz | 14.320 | 0.845 |
| 60 Hz | 28.664 | 0.846 |
| 120 Hz | 46.739 | 0.846 |

Local capture `test-results/phase17-idle.jpg` uses the shipped rendering path in the development build, default male human, armor 0, staff 0, Sanctuary landscape facing north at 1280 × 800, stationary, out of combat with no hit. A still checks the model and camera. The joint samples measure the shake. The specific garment seen by the player is unconfirmed.

## A delayed walk

[DD-070](../requirements/DD-070-responsiveness.md) · [Clocks and limits](../design/walk-continuity.md) · [Walking tests](../../tests/responsiveness.test.js)

Replay east from (−5, 6), sampling controls every 33 ms. After 300 ms of confirmed play, withhold updates for 1,168 ms. Check positions every 10 ms. With host intervals of 50 and 100 ms and catch-up spacing of 0, 5 and 25 ms, the old display stopped for the final 568 ms. The new one kept moving at every sample through the gap. It covered about 0.17 m from 600 to 1,160 ms of silence. This is a pronounced slowdown. The largest single step with simultaneous catch-up remained 0.276 m. With 25 ms spacing and a 100 ms host interval the maximum remained 0.450 m.

A fixed 8 mm stride threshold had suppressed the remaining steps on faster screens. The predicted pose now uses speed. The 300 ms travel budget, command expiry, walkability, release, save pause, jump timing and server authority remain in force. Beyond 1,200 ms even a qualifying walk stops. At 1,500 ms the simultaneous catch-up can still produce a 1.70 m adjustment.

## Which direction stalled?

[DD-008](../requirements/DD-008-delivery.md) · [Transport design](../design/delivery-timing.md#isolating-a-pause) · [Fixture](../../tests/delivery-browser.mjs)

Use an isolated npm production build. Run `DELIVERY_PHASES=1 node tests/delivery-browser.mjs`, then repeat with the existing WebKit launcher in `WEBKIT_BIN`. Run without the flag to check High and Ultra including a 1,300 ms gap. The fixture keeps each test on a fresh page and uses loopback TCP. Each row below is one run at 1376 × 900 with desktop touch emulation and fixed quality 1. Deliberate interruptions lasted 1,168 ms. Values are milliseconds. Event age may be unavailable when no gap reached 250 ms.

| Condition | Chrome longest update gap | WebKit longest update gap | What distinguished it |
| --- | ---: | ---: | --- |
| Direct | 55 | 58 | No relay |
| Relay | 55 | 70 | No intentional hold |
| Control timer deferred | 131 | 71 | Seven movement renewals per engine, maximum interval 213 / 202 |
| Client to host held | 62 | 55 | Twenty consecutive stationary samples per engine after movement expired |
| Host to client held | 1176 | 1177 | Peak event ages 0 / 0, longest frames 17 / 43 |
| Handler deferred | 1169 | 1169 | Event ages 1119 / 1118 while frames continued |
| Page thread blocked | 1182 | 1189 | Longest frames 1150 / 1174, event ages 0 / 0 |

Before the visible-frame fallback Chrome took 1,354 ms between movement packets with its timer deferred and frames still at 60 fps. The fallback uses the same controls and transmission filter. It cannot run during a blocked page or send through a stalled connection. No production proxy, socket, report or server setting changed. The loopback relay excludes public Caddy, TLS and actual mobile radio and OS scheduling. The original delivery delay remains unattributed.

## Portrait phone layout

On 2 January 2027, both engines passed all seven cases on the final local build `B775A85V` with `DELIVERY_PHONE=1 DELIVERY_PHASES=1 node tests/delivery-browser.mjs`. Set `WEBKIT_BIN` for the WebKit run. This is a 390 × 844 touch viewport on a desktop with keyboard movement. One run per engine tests browser scheduling and layout. It cannot establish physical phone performance.

| Observation | Chrome | WebKit |
| --- | ---: | ---: |
| Deferred timer, longest movement renewal interval | 200 ms | 203 ms |
| Deferred timer, movement packets during the hold | 7 | 7 |
| Uplink paused, consecutive stationary states | 20 | 20 |
| Downlink paused, longest update gap | 1,186 ms | 1,179 ms |
| Downlink paused, longest frame | 17 ms | 36 ms |
| Handler delayed, event age at peak | 1,119 ms | 1,123 ms |
| Page blocked, longest frame | 1,150 ms | 1,173 ms |

The direct and unrestricted relay trials stayed below 80 ms between updates. Neither downlink interruption registered a hold at the projection limit. The deterministic position samples above quantify the remaining slowdown. Both clients received ordered acknowledgements and stopped after release.

## Verification and rollback

The local suite passed 1,912 tests including 368 Vaultbench scenarios. All four vault checks and the 1,025-entry guide passed. The [colour catalogue](../guide/visual-catalogue.md) includes the new menu caption in its 3,082 sites across 169 files.

Tablet transport and [responsiveness](../../tests/responsiveness-browser.mjs) ran on local revision `DAlb6xbi` before the final account layout changes. All 60 taps received one confirmation. The gesture appeared first on 59, including all 40 with added delay. Both engines resumed after the save pause without stale actions. The final menu build `B775A85V` passed mobile startup, roster switching and English and Czech accessibility checks in Chrome and WebKit. Local title and sign-in captures use `test-results/phase17-home360.jpg`, `phase17-home844.jpg` and `phase17-login.jpg`. They contain only synthetic data.

For rollback restore the prior client bundle as a unit. Retain the matching Phase 16 diagnostic reader. No account, slot, saved world or input format migration is necessary. A physical phone, native password manager and a live network interruption remain separate checks.
