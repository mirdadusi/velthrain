---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Walking, ground loot and weather

This follow-up to [hosted 0.37.2](qualification-0372.md) was developed in a separate checkout and shipped with [0.37.3](graphics-0373.md#hosted-update). The earlier revision with the corrected traveller passed two hours before a Mac restart [interrupted the day stage](qualification-0372.md#interrupted-day-on-28-december). The hosted build still needs its own endurance check. Keep the 200-player admission limit and [physical tester checks](../../mobile/play/closed-test-feedback.md) open.

## What the tests reproduce

On 27 December 2026 the local production build passed. Running `node --test --test-concurrency=3 tests/*.test.js` passed 1,366 tests with zero skips, including 245 Vaultbench scenarios. The source guide covered 863 files. Run `npm run guide:check`, `npm run check:vault`, `npm run check:i18n` and `npm run test:bdd` for the targeted checks.

| Report | Before | Candidate check |
| --- | --- | --- |
| A pause or backwards pull while walking alone online | A synthetic 230 ms update gap could reverse the visible walk, even with frames arriving normally. | [48 straight walks](../../tests/responsiveness.test.js) at two input strengths and two update rates progress through gaps up to 299 ms. The 330 ms case holds at the bound, then resumes. A wall, turn and expired input have separate cases. |
| Terrain preparation during steady movement | A hidden square could begin building locally before the worker received its first request. | The [42-second route](../../tests/terrain-cache.test.js) at 5.8 m/s and 30 frames/s reduced local builds from 41 of 73 to zero with next-turn replies. Visible tiles matched the no-worker route on all 1,260 frames. This is a scheduling test with a stub worker. |
| Uncollected drops clutter the road | Spare items could remain available indefinitely, including after a save. | [Kill and return tests](../../tests/ground-loot.test.js) cover the 120-second deadline, inventory protection, filtering after an absence and one explicit removal for the owner. The [label test](../../tests/loot-label.test.js) covers the final 15 seconds. |
| Rapid weather and dense fog | Eleven periods per day, five-second fades, a clear dip between rain and thunder, full fog at 22.4 m on a standard landscape road. | [Forecast examples](../../tests/heavens-steps.js) sample two days. Seven periods per day, one fog period and a continuous downpour. The [fog and tide tests](../../tests/weather-quality.test.js) check four preference settings and Selka's river. Full fog on that road now arrives at 29.4 m. |

## Browser checks

Use the local production build and disposable game data. Run each command separately in Chromium and with an installed Playwright WebKit launcher in `WEBKIT_BIN`.

* [Diagnostics](../../tests/diagnostics-browser.mjs) delays ordered updates by 350 ms on public v2 and party v3 streams. Both browsers detected the pause. The party preview stayed local. The public report was explicitly submitted to a loopback host, reviewed and deleted.
* [Responsiveness](../../tests/responsiveness-browser.mjs) checked 60 taps across both engines at 0, 80 and 150 ms of added round-trip time. Every local cast began before confirmation. This measures feedback timing separately from walking.
* [Rendered weather](../../tests/weather-browser.mjs) checked desktop and touch, clear skies, fog, lightning, blood moon, snow, a cave and settings changes. A crossing of the snow line submitted one precipitation field with 4,185 instances.

The [Chromium hunt and pickup route](../../tests/hunts-browser.mjs) checked scheduled boss appearances, midnight, a kill with three loot types and a full-belt save with six seconds left on a spare potion. The last-second prompt appeared, the drop disappeared and all five carried potions survived a reload.

Run `CLARITY_SWEEP=1 node tests/ultra-clarity-browser.mjs` in Chromium. The old cathedral point at (−40, 4.35) was inside a solid footprint. Both the unmodified baseline and candidate produced 36 blended views there. The [test](../../tests/ultra-clarity-browser.mjs) now reads the [actual entrance](../../src/world/houses.js) and rejects unreachable fixtures. Across desktop, touch and compact layouts, the mage appeared in all 324 orbit samples. At each layout 19 street angles and four door angles used the blend pass. None did inside the nave. The ten sky phases per layout stayed below the isolated dark pixel limit with no WebGL errors.

## Limits and next decision

Use [the new counters](../guide/diagnostic-reports.md#walking-and-world-updates) and a server timing sample on the same route. A gap longer than the 300 ms prediction window can still stop movement. The previous report cannot identify the cause of each gap. Browser emulation cannot establish sustained frame times on a Redmi Pad SE, iPad or MacBook. Check a fresh session with one player and compare the same graphics settings before wider rollout.

Deploy the report validator with the client. An earlier host can reject reports containing the extra counters. Checkpoint before a rollout and follow [release checks](../design/release-checks.md) for rollback. Reverting software cannot recover ground items already removed from a saved world.
