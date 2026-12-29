---
type: note
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Velthrain 0.40.0 · The Living Continents

[DD-089](../requirements/DD-089-continents.md) · [Design](../design/living-continents.md) · [Atlas](../design/world-atlas.md) · [Survey](../design/marches.md#regional-survey)

## Candidate

This is a local build using the existing Mac, browser caches, dependencies and disposable save directories. The frozen client is `assets/index-PjK_rN5T.js` on Node v26.15.1. The source fingerprint is `fb36ab5c3e1dd3a8c86628bac79878deac62d28ea2056ccc992f8cf913d7bd02`. The [previous hosted build](hunting-0380.md#hosted-update) and Play track are unchanged.

## From failing examples to playable routes

The first examples could not walk north into another province. A ridge closed the shared edge and trees used the old origin. The [world checks](../../tests/continents.test.js) now require agreement at every shared terrain vertex, clear movement in both directions along every crossing, a reachable walking path for all 56 ordered mainland journeys and refusal of a walking path across water. [Terrain streaming](../../tests/continent-streaming.test.js) checks a four-way corner, both sides of each pass, return to a two-hall cache and preparation at a ward gate. [Art checks](../../tests/march-art.test.js) cover the shoreline, deck clearance, animation, normals, resource lifetime and height agreement.

The initial local route menu offered no pass. A weather probe caught an abrupt change into snow, and a radar probe found an empty strip on the other side. The guide now walks past each land boundary and waits for an explicit boarding action at each quay. The snow fraction at realm time 20 s on the northern Vale road is 0, 0.5 and 1 at Z values −450, −540 and −630. The minimap uses one cached detail canvas even at a junction.

The [atlas tests](../../tests/world-atlas.test.js) check all 130 stops and the projection of the piers. Moving the boarding point to the water exposed a bend of the Selka coastline that intersected a ship route. The revised ink outline clears the ship route while keeping both endpoints on the actual docks. The campaign still uses its own [crossings](../../tests/world-routes.test.js).

## Public host and saves

[Two local clients](../../tests/continent-network.test.js) on different wire encodings saw each other across Hoarfrost Pass, walked across and reconnected after a server restart. A second scenario sailed to Eirn, checked the separation from the Vale after reconnect and returned. [0.39 migration tests](../../tests/march-migration.test.js) use old coordinates for all ten regions, including a dormant roster, an invitation, pending loot and attacks. They exercise a second load and unchanged campaign positions.

## Browser verification

Both Chromium and WebKit ran [the new walking and ferry journey](../../tests/continents-browser.mjs), [the local road journey](../../tests/march-browser.mjs), [world atlas](../../tests/world-atlas-browser.mjs) and [browser upgrade](../../tests/release-browser.mjs) against the frozen client. The travel tests seed short approaches and exercise real movement, controls and saved coordinates. The atlas test selects all ten labels, distinguishes the three physical legs and five expedition legs to Othrys, zooms and returns without changing the saved character. The desktop and Czech touch layouts include landscape checks. The browser upgrade test switches a loopback proxy between trusted 0.38.0 and 0.40.0 builds, verifies the old solo character, updates the service worker and checks rollback and recovery.

[The earlier district tour](../../tests/districts-browser.mjs) passed in both browsers from Sanctuary to Lantern Ward, through Mara’s market and The Wax Sepulchre, and back. The separate [expedition atlas tour](../../tests/atlas-browser.mjs) passed keyboard, touch and rotation in Chromium.

## Verification totals

| Check | Result |
| --- | --- |
| `npm test` | 1,550 passed, zero skipped |
| `npm run test:bdd` | 275 passed, included in the full total |
| `npm run test:upgrade` | Eight separate rollback and recovery drills passed, covering 0.35.0, 0.36.0, 0.37.1 through 0.37.5 and 0.38.0 |
| `npm run guide:check` | 921 entries, including the new travel and migration tests |
| `npm run check:vault` and `npm run check:i18n` | Four checks each, all passed |
| `npm run notices:check` and `npm run release:check` | Asset digests, notices, build and source fingerprints matched |

The [shared hunt example](../../tests/march-steps.js) exercised 200 simulated mages at separate sites, a move to the remaining sites and departure. Two occupied snapshots each held 1,000 active enemies, with 1,100 distinct hunting slots covered in total. Restoring each snapshot preserved the slot list.

### Crowded crossings

A separate in-memory probe used 100 pairs distributed round-robin across all nine borders. Start the two travellers 5 m on either side, with 1 m spacing between pairs along the border. Walk them toward one another for 40 steps of 50 ms, build [public updates](../../src/server/realm-stream.js) after every second step and decode alternating normal and packed clients. All 200 reached the other province in both runs without travel events or temporary protection.

A first expectation that every arbitrary pair would remain together failed. With 22 or 24 travellers at one crossing, the ordinary list is limited to 12 selected characters per cell, plus the recipient when needed. Unrelated partners appeared in 2,410 of 4,000 decoded views. Repeat with reciprocal friends. The existing friend priority kept the paired traveller in all 4,000 views. This measures selection and correctness only. The probe bypasses the socket, transport and disk.

## Limits

Local multi-client tests cannot establish public capacity. The 200-player admission setting is unchanged. No paid services, public deployment, mobile store submission or new endurance run were used. Browser emulation leaves physical Redmi Pad SE and iPad performance open. Use the [test route](../../mobile/play/closed-test-feedback.md) to record frame times, memory pressure at a four-way junction, missing terrain and input delays on the real devices.
