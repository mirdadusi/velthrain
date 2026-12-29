---
type: note
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Velthrain 0.41.0 · Mainland scale

[DD-090](../requirements/DD-090-scale.md) · [Decision](../design/mainland-scale.md) · [Regional survey](../design/marches.md#regional-survey)

The [hosted update](#hosted-update) followed the local qualification below. Node v26.15.1 built `assets/index-CQA4M3xh.js`. The source fingerprint is `345acf4aa448296c1007abd904ab92eeb120d9c88ffb819c81d34c65fccfaf42`. Existing local dependencies, browser binaries and isolated test worlds cover these checks. The local checks used no production saves.

## How to reproduce the measurements

Run `node --test --test-name-pattern=DD-090 tests/behaviour.test.js` to execute the three scenarios from the requirement. Then run `node --test tests/mainland-scale.test.js tests/continents.test.js tests/march-art.test.js tests/continent-streaming.test.js tests/march-migration.test.js tests/continent-network.test.js` for the geometry, rolling renderer, saves and host.

The [independent survey](../../tests/mainland-scale.test.js) queries 2,371,200 mainland cells of 10 × 10 m each. At every sample the position lookup must return the expected province. An overlap, missing cell, disconnected province or included island would violate the coverage or connectivity checks. Tests also compare the final 5 m vertices on both sides of all nine land seams. This counts horizontal surface area inside the boundary, including ground beneath solid objects.

## What failed first

All three examples initially failed on the old grid. A fixed ten-second movement check on the original central road established 58 m of travel, and the same check now passes one kilometre east of the Vale centre. The former layout put that position in Avara. The area and travel tests went green before the frontier merchant and pack checks.

The original generator could place two boulders in different 32 m cells close enough to obstruct a guide between them. Neighbouring cells now participate in clearance. The [road tests](../../tests/marches.test.js) include starting at the edge of every solid footprint. [All 256 new destinations](../../tests/mainland-scale.test.js) have paths from both gates, sampled at intervals of at most a metre. All 64 shops resolve the expected inventory. All 192 camps admit five local enemies in their assigned level band.

The first sample cache needed 2,375,626 bytes per mainland province. The replacement reuses at most 131,072 bytes per province for height values, excluding bookkeeping. A sweep across the province then back in reverse order verifies the same elevations after reuse. This figure describes only the height samples. Mesh buffers, vegetation, simulation state, road textures and the interface have separate costs.

## Coast to coast

A deterministic simulation started at the Vale pier and followed the road through Avara to Mireth's ferry. It took 34,908 steps of 100 ms, about 58 minutes 11 seconds of game time, and covered 20,215 m. The guide did not retry, teleport or board a ship. No step exceeded 0.581 m. This accelerated test uses the real movement rules. The player interface guides one leg at a time.

## Local results

- All 278 Vaultbench scenarios passed with `npm run test:bdd`, including the three initially failing DD-090 examples. `npm run check:vault` passed four integrity checks and `npm run guide:check` verified 924 source map entries. `npm run release:check` matched the local build.
- The final full suite passed all 1,571 tests. The first run exposed an ambiguous test signal. A pause notice can mean the server is still saving after 300 ms. The [crash test](../../tests/progress-crash.test.js) now waits for the published character state on a success path. The injected failure still requires the pause and previous saved hero. All six process-kill cases passed in isolation and again in the full suite. Production saving code was unchanged.
- All eight local upgrade and rollback exercises passed. The [migration tests](../../tests/march-migration.test.js) also check the retired 0.39 and 0.40 coordinates. [Network tests](../../tests/continent-network.test.js) cover the distant playable regions.
- Chromium and WebKit passed the continental travel, atlas, march and release journeys. The runs covered desktop, phone and tablet layouts across the two engines, including province and central scales, all ten lands, hunt selection, a village shop, a pass, both ferry directions at Lantern Sound and solo save reload. The release journey exercised worker update and rollback against the local 0.38.0 bundle. The final test-only adjustment kept the built bundle identical.

## Limits

Local tests do not establish device frame rates or host capacity. Revisit the dense forest, the junction of four regions and a cold ferry arrival on a physical Redmi Pad SE and iPad. Record frame timing and memory after leaving the junction. The 200-player limit stays unchanged. Follow the [recovery procedure](../design/release-checks.md#decide-and-operate) before considering a rollback. Once players have made new progress, preserve and reconcile the latest state.

## Hosted update

On 29 December 2026 [Velthrain](https://relax.inspaired.tech/velthrain/) moved directly from 0.38.0 to [0.41.0 at 078b3db](https://github.com/mirdadusi/velthrain/commit/078b3dbba17c27c65f6c60abc9bf857d106b47f2) for another round of testing. This is the first hosted version containing [the districts and tombs](districts-0390.md) and [the land and ferry network](living-0400.md). The existing allowance covered the deployment. The GitHub push required no runner, and no store binary, paid capacity, proxy configuration or admission limit changed.

The deployment repeated all 1,571 game tests, 21 Relax tests and 10 integration and retention checks. The realm was idle and the operator dashboard had no alerts. After the service stopped, the previous loader created a private backup of one world. The incoming loader verified it before the switch and again afterwards. The previous runtime and restricted backup are available for [recovery](../design/release-checks.md#decide-and-operate).

The first loopback probe reached the service while it was starting. Its automatic retry passed. The service became active at 11:38:27 UTC with zero automatic restarts. SHA-256 checks matched all 100 web files, 500 source files, 19 WebSocket dependency files, the server entry point and the package manifest. The web bundle digest is `1daef43ff70548a39422663c89d6d137abb415b01239e2d975243bc9749f5d53`. The HTTPS index, entry module and worker also matched byte for byte.

- A Czech Chromium profile using the Android 0.32.0 launcher identifier reopened under the existing 0.38.0 worker. It loaded `CQA4M3xh` and retained a local storage marker. A fresh English WebKit profile using the iOS 0.32.0 identifier opened the same revision. Neither opened a multiplayer socket.
- A separate isolated browser played solo on the public URL. The [atlas journey](../../tests/world-atlas-browser.mjs) checked all ten lands, the area, village and hunt selection, the Othrys route and zoom. Closing the map preserved the saved mage. This run allowed only GET requests.
- Three successive five-second private samples showed 99%, 100% and 101% simulation speed with no warnings or failures. The realm was empty. These measurements cover startup and idle health only. The limit remains 200. Physical device performance, group play and extended observation still need [tester feedback](../../mobile/play/closed-test-feedback.md#29-december-2026--mainland-testing-in-0410).
