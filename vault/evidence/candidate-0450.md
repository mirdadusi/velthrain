---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 13 · Velthrain 0.45.0 web candidate

For the later deployment and Android bundle see the [hosted update](rollout-0450.md).

[Entry requirement](../requirements/DD-059-arrival.md) · [Renderer design](../design/renderer-pacing.md#cold-entry-and-cave-previews) · [Release requirement](../requirements/DD-081-release.md) · [Rehearsal](../design/release-checks.md#local-045-rehearsal) · [Device route](#device-route)

31 December 2026 to 1 January 2027. **Local testing only.** Keep the 200-seat limit. No publication, CI, hosted load, store activity, installation or additional cost. The checks use Vaultbench's native Markdown and project commands. Direct extension operations were unavailable.

## What came together

The session named Velthrain 0.43.0 continued into [0.44.0](world-0440.md) in the same working tree on `2f04859`. There was no second branch to merge. The isolated candidate includes tracked edits and untracked project files. All 506 paths under `src` in the preserved [0.43.0 runtime](world-0430.md) remain present, with 17 additional files. File presence alone cannot establish behavior.

* Retain 104 [patrol pairs](../requirements/DD-094-road-patrols.md), 20 [tomb encounters](../requirements/DD-093-tombs.md), nine [regional openings](../requirements/DD-092-regional-hunts.md), central clearings, [route guidance](../requirements/DD-095-regional-guide.md) and 32 [lost waymarks](../requirements/DD-096-discoveries.md). Keep the newer sign-in form and translations. Restoring the older files wholesale would also restore older entry and battle delivery behavior.
* Keep the [Blender bridge](../requirements/DD-097-visual-sync.md), [art compiler](../../tools/art-compiler.mjs), [first snapshot changes](snapshot-0440.md) and [character return work](character-return.md). There is no Blender or profiling dependency in the live drawing loop.
* Phase 13 changes [loading](../../src/render/loading.js), [view setup](../../src/render/view.js) and [cave preparation](../../src/render/world/grotto.js). The first outfit uses terrain preparation time. The detached cave spreads optional work across frames. No new polling loop, server message, combat timing, collision change, image downgrade or admission change.

## How to identify the build

| Item | Value |
| --- | --- |
| Runtime | Node 26.15.1 |
| Local 0.43.0 reference | `index-DZ-Bi-T9.js` |
| Pre-change 0.44.0 reference | `index-B3psByWE.js`, rebuilt from the combined local sources |
| First 0.45.0 comparison | `index-CZNrqTPQ.js` |
| Current 0.45.0 candidate, 1 January 2027 | `index-tVsQAa3L.js` |
| Source fingerprint | `3900f7bfca6169039f5519e959036da116af207d519be32c6d7ff122553fce50` |
| Web bundle SHA-256 from the release check | `7ac3ede95d5dec263e520ea5c8ae9e63731ced1d9a7e0ff51ea4cdea009eb2d6` |

The web digest covers file names, lengths and contents under `dist`. Keep the private receipt with the exact source. The [release checker](../../tools/release-check.mjs) also fingerprints tools and tests, so fixing a test requires a fresh receipt even if the web bytes stay identical.

## Earlier cave preparation

[DD-060](../requirements/DD-060-crossings.md) · [Scheduling](../design/travel-preparation.md#preparing-the-graphics-driver) · [Test route](../guide/frame-time.md#first-entry-and-the-waterfall)

The first candidate waited for the entire chamber before starting optional links. The [updated generator](../../src/render/world/grotto.js) starts five small shader batches as the first grid begins. Each batch uses the same material objects as the finished chamber. The first isolated prototype omitted position and normal attributes and linked extra variants. The corrected empty meshes match those flags. The game still finishes the actual room immediately on a server crossing. A cancelled request cannot restart when the traveller turns back.

The [new checks](../../tests/streaming.test.js) failed on the earlier renderer and then caught a second case where the old preview became eligible before the retry's first task. They now check cancellation, material identity after retry, sample layout and actual room entry. The [approach scenario](../requirements/DD-059-arrival.md) checks that the preview stops without waiting for unfinished driver callbacks.

Run `CAVE_HOLD_MS=120 ROUNDS=1 node tests/travel-profile.mjs redmi /path/to/dist` in a fresh browser per invocation. Compare the first 0.45 candidate with the current one in order ABBA B on the same M2 Pro. Keep the 822 × 494 drawing buffer. The synthetic server advances after a minimum 120 ms and four draws per stop. Each process checked both mouths, interiors, exits and Sanctuary.

| Engine | Earlier Glass Hollow maximum callback gaps, ms | Current gaps, ms | New links after the interior state, earlier → current | Current peak links per sampled interval |
| --- | --- | --- | --- | --- |
| Chrome 159 | 67, 67 | 17, 17, 17 | 10 → 0 on all three visits | 2 |
| WebKit 27.2 | 110, 115 | 74, 84, 61 | 10 → 2 on all three visits | 2 |

Ten programs linked across approach and entry in every run. Some WebKit links fell between ending the outdoor sample and receiving the next state. The first draw after the interior state in WebKit took 49 and 52 ms before, then 59, 59 and 60 ms. The longest interval improved in these samples, while that first draw came later. A separate 500 ms minimum run on each engine showed zero new links after the interior state with gaps of 17 ms in Chrome and 24 ms in WebKit. These are small desktop samples. Keep the [earlier 236 ms observation](character-return.md#did-world-updates-arrive-in-the-gap) and busy-machine crossing checks open.

Two 30-second WebKit adaptive circuits on the current production bundle measured **63 and 64 ms** maximum callback gaps at Veilfall and 66 and 63 ms between draws. The two full routes peaked at 76 and 79 ms. Both reached 92 live programs at Veilfall with ten new links and a peak of two. Neither had a 250 ms freeze. The initial cover took 908 and 927 ms. In the 120 ms fixed-quality route, the three cold entries on the current build took 734–754 ms in Chrome and 920–985 ms in WebKit. Cold startup remains variable.

A temporary local Three comparison checked each cave at four combinations of location, clock and shrine mask. Each side sampled 452 renderable objects per cave across the four states. The hashes matched for geometry and index bytes, world matrices, visibility, selected material properties, generated vertex and fragment shader text and sampled uniforms. This used stubbed image loading. It does not compare the final pixels of every live camera angle.

## What the long frame tells us

The following December measurements through the rapid crossing table refer to the first 0.45.0 comparison build, `CZNrqTPQ`. See the [January follow-up](#earlier-cave-preparation) for the current candidate.

The [earlier observation](character-return.md#did-world-updates-arrive-in-the-gap) recorded 236 ms between callbacks, 193 ms between draws and 190 ms outside the callbacks. No program linked between those two draws. A separate local diagnostic tagged all ten links in a roughly five millisecond burst at Veilfall as preparation for the detached cave. This makes the burst worth removing. It does not identify the cause of the earlier gap.

The first prototype limited submissions to two objects and still produced four links in a sampled interval. Three can link the front and back of a transparent surface separately. The [approach example](../../tests/crossing-steps.js) failed when a transparent and an opaque surface shared the same frame. The final rule reserves both slots for a transparent object. The [entry examples](../../tests/words-steps.js) also check readiness and disposal on ground failure.

[Geometry comparison](../../tests/cavern-profile.mjs) used a shared Three installation for the image stub. Both geometry hashes matched the previous source. The Glass Hollow had 183,425 vertices and 848,124 indices. Cinderdeep had 181,328 vertices and 837,588 indices.

## Cold start

On an M2 Pro on external power, run the [production travel probe](../../tests/travel-profile.mjs) serially with `ENTRY_ONLY=1 node tests/travel-profile.mjs redmi /path/to/dist`. Repeat with the installed `WEBKIT_BIN`. Use a new browser process each time. Alternate 0.44 and 0.45 in the order ABBA BAAB. This simulates the tablet layout at 1097 × 659, DPR 1.75, fixed 0.75 quality and an 822 × 494 drawing buffer. OS caches may persist. These are desktop browser runs.

| Click to final cover dismissal in ms | 0.44.0, four visits | 0.45.0, four visits | Median before → after |
| --- | --- | --- | --- |
| Chrome 159 | 787.8, 735.6, 782.4, 734.9 | 750.8, 738.1, 757.2, 750.4 | 759 → 750.6 |
| WebKit 27.2 | 952, 905, 906, 926 | 901, 922, 920, 915 | 916 → 917.5 |

All 16 runs started with 79 links and 373 live buffers. Use `arrivalMs` for the wait the player sees. `entryMs` includes the automation wait. Neither set establishes a repeatable reduction in total entry time. The actor can start earlier but still shares the main thread and waits for terrain and GPU readiness.

### First return to an interior

Use `MOBILE_RETURN=1 RETURN_LIGHT=1 RETURN_TRACE=1 RETURN_ROUNDS=3 node tests/return-browser.mjs` on each source tree with Chrome and WebKit. This is a separate development renderer trace with a cleared title and no host, so compare only like rows. The [trace](../../tests/return-browser.mjs) checked all 32 arrivals for one matching head, outfit and inlay, correct disposal behavior and no WebGL error.

| First readiness in ms, 0.44 → 0.45 | Vale | Crypt | Cathedral |
| --- | --- | --- | --- |
| Chrome | 99 → 100 | 118 → 110 | 96 → 93 |
| WebKit | 128 → 133 | 156 → 164 | 117 → 115 |

One process per build and engine cannot establish a typical delay. WebKit took 144 ms before the first fence on the candidate's cold Crypt entry and another 20 ms through the end of the second fence. Removing the safety waits would leave most of this cost. The previous 661 ms Cathedral delay did not recur. Four of ten repeat visits on the candidate had changed geometry IDs, taking 44–53 ms. The other six took 16–22 ms. The control reused the IDs on all ten visits. The [weak cache](character-return.md) permits collection. Measure repeated runs and memory before considering longer retention.

## Veilfall on WebKit

Repeat `SOAK_SECONDS=30 node tests/travel-profile.mjs adaptive /path/to/dist` with WebKit and the same harness against both production directories. Each process visited Rookhaven, the Crypt, Veilfall and Sanctuary. The harness counted [link calls per frame interval](../design/sustained-play.md#read-the-output) without modifying the production bundle.

| Build in run order | Veilfall links total / peak | First draw, ms | Longest callback gap, ms | Longest draw interval, ms | Worst callback gap across all stops, ms |
| --- | --- | --- | --- | --- | --- |
| 0.44 | 10 / 10 | 62 | 74 | 67 | 91 |
| 0.45 | 10 / 2 | 51 | 60 | 65 | 107 |
| 0.45 | 10 / 2 | 54 | 60 | 66 | 82 |
| 0.44 | 10 / 10 | 48 | 55 | 60 | 80 |

All four visits ended with 92 live programs and an 822 × 494 drawing buffer at Veilfall. No 250 ms freezes appeared. The 236 ms spike did not recur on either version. This confirms less concentrated linking. The two samples per build are too few to establish a lower tail latency. The candidate's worst callback gap came at the Crypt. Both candidate peaks at Veilfall were around the first draw. Neither peak draw interval included a link. Check the first two draws and late socket events again under sustained load on a physical device.

### When the player crosses immediately

Use an isolated copy of the [travel harness](../../tests/travel-profile.mjs) with the fixed redmi layout. Visit the mouth, interior and exit for each cave in order, then Sanctuary. Keep the existing zone, prompt, WebGL and buffer checks. Change only the stop list and minimum sample duration. Require at least four draws at each stop. The durations below are minimums before the harness advances. This is a forced state change over loopback, not a timed walk from the waterfall. The original shortened route was temporary. The [new option](../design/sustained-play.md#rapid-crossings) makes the same route repeatable.

A rapid Glass Hollow entry in a busy functional run reached **383 ms in Chrome and 315 ms in WebKit**. These overlap other checks. On a quiet machine, the following fresh processes gave these maximum callback intervals inside the first cave.

| Engine and minimum stop | 0.44, ms | 0.45, ms | New links after entering, both builds |
| --- | --- | --- | --- |
| Chrome, 120 ms | 33, 33, 67, 33 | 67, 67, 67, 67 | 10 |
| WebKit, 120 ms | 340, 84 | 111, 93 | 10 |
| Chrome, 500 ms | 17 | 17 | 0 |
| WebKit, 500 ms | 27 | 21 | 0 |

Use ABBA BAAB for the short Chrome runs and ABBA for WebKit. Both caves passed their entry and exit checks. At the original 1,150 ms minimum both candidate interiors linked zero new programs on both engines. There is **no player wait requirement**. At 120 ms the crossing can outrun the preview. Chrome's intervals were worse in the paired runs. In a separate experiment the unmodified candidate also recorded 33 ms in Chrome and 92 ms in WebKit. A temporary extra compile at attachment measured 33 and 33 ms in Chrome, 84 and 68 ms in WebKit. It still linked all ten during the crossing and added a full traversal even on warm entry. Left it out of the candidate. Keep instant crossings and concurrent load open for investigation.

## Verification

### Current candidate · 1 January 2027

* All 1,893 tests passed on the updated renderer, including the 361 behavior examples. The [art comparison](../../tools/art-compare.mjs) passed on Low and Ultra. The generated guide, Vaultbench and language checks passed.
* All twelve host recovery drills passed. Rollback before admission took 674 ms from 0.43 and 664 ms from 0.44 in this run. All six browser switches passed. Both Chrome and WebKit updated and rolled back from each of 0.42, 0.43 and 0.44. These are isolated functional checks.
* The original ZIP failed the [Vaultbench link check](../../tests/vault.test.js) after extraction. The packager now includes the Blender launcher, workspace guidance and both reviewed workflow definitions. It checks the staged vault before compression. The six packaging, cost and release checks passed after this packaging-only change. Re-freezing gave the same browser entry and full web digest. No workflow ran remotely.

### First comparison · 31 December 2026

* Reviewed the generated [source map](../guide/source-map.md). The guide checked 1,023 entries. The four Vaultbench checks, four language checks, 361 behavior examples and full 1,892-test suite passed. The full suite includes the behavior examples. The two new scheduling examples initially failed against the earlier renderer and all 24 DD-059 examples now pass.
* [Source and compiled art comparison](../../tools/art-compare.mjs) passed on Low and Ultra in Chrome for the street, Sanctuary and Meridian. The six views stayed within the pixel thresholds, draw counts, triangle counts and storage limits. This covers the compiled runtime path. It does not exercise every Blender edit.
* The [twelve host rollback and recovery drills](../../tests/recovery-drill.test.js) passed, including 0.43 and 0.44. The drills stop before public admission, restore the previous host and later check crash recovery, credentials, deletion and trades. The two local preview drills took 772 and 696 ms to roll back on this machine with other functional tests running. Do not use these as service guarantees.
* Both Chrome and WebKit passed the [accessibility](../../tests/accessibility-browser.mjs), [launcher readiness](../../tests/mobile-startup-browser.mjs), [diagnostics](../../tests/diagnostics-browser.mjs), [regional](../../tests/regional-browser.mjs), [discovery](../../tests/discovery-browser.mjs) and [road fork](../../tests/forks-browser.mjs) checks. These ran as functional tests alongside other work. Their durations are unsuitable for benchmarking.
* The [asset and notices check](../../tools/notices.mjs) verified 186 asset paths and digests, including 23 texture maps. Keep the rights review separate from file verification.

## Workshop readiness

[DD-097](../requirements/DD-097-visual-sync.md) · [Launcher design](../design/blender-workshop.md#local-readiness) · [Artist checklist](../guide/blender-workshop.md)

The web ZIP carries the compiled browser game, source, workshop scripts and the WebSocket server dependency. Blender editing uses the prepared development folder with Three.js and Vite. In a clean extraction the panel originally failed to import Three.js. The [launcher](../../Blender%20Workshop.command) now explains the missing setup before opening Blender. `"./Blender Workshop.command" --check` stopped with that guidance on the runtime-only copy and loaded the real catalogue in the development checkout and in a fresh extraction with the existing local dependencies. No downloads or global configuration changes.

On 1 January 2027 the extracted project passed all 1,893 Node tests with a temporary copy of the development dependencies. A later Blender run found that copy incomplete. A fresh extraction and fresh copy restored the missing package metadata. The offline checks used Blender 5.3.0 in background mode with factory settings, automatic execution disabled and temporary home and configuration directories.

* [Character editing](../../tests/blender-character.py) passed action sharing, three facial keys, staff and badge, reduced and distant suits, resume, acceptance and undo.
* [World editing](../../tests/blender-world.py) passed paint, UVs, sculpting, masks, modules, lights, curves, resume, acceptance and undo.
* [Workshop](../../tests/blender-workshop.py) passed a separate process restart, batch review, conflicts, before and after comparisons, local Chromium preview and protected undo.
* [Direct editing](../../tests/direct-art.py) with `--all-patterns` checked bind identity on 139 targets and 418 mesh patterns. The edit and reload cases passed for vertex positions, three bone weights, a recovery curve, a material node link and a crypt surface. Stale proposals and reset also passed. The identity sweep does not edit every pattern.

These are isolated background runs. The launcher and guides sit outside the browser digest and source fingerprint. Check the launcher separately. The interactive desktop and physical mobile journeys remain manual checks.

## Release boundaries

The [regional compatibility run](../../tests/regional-upgrade.mjs) exercised the real 0.43 writer in solo, invitation and public worlds, including all nine original homes, reloads, expiry and claims. Existing attempts retain the old location. Later attempts use the new clearing.

Supplying the 0.43.0 directory as 0.44.0 correctly stopped the host rehearsal on a version mismatch before starting any baseline.

The first [browser switch](../../tests/release-browser.mjs) passed on Chrome and WebKit from each of the pinned 0.42.0 sources, preserved 0.43.0 and combined 0.44.0. It verified the old solo save, worker update, rollback and private monitoring on a temporary origin. The first combined host drill exposed a stale reference in the new test's version assertion for local previews. The fix checks the matching map entry. Re-freezing after this test change reproduced the exact browser digest.

The optional client archive check rejected the existing Android debug and iOS simulator files, both 0.31.0 (3100). Exclude them. Android sources now report 0.45.0 (4500). iOS sources retain 0.32.0 (3200). No native build or distribution was performed. Keep the existing Alpha separate. Physical touch, thermal behavior, public-path capacity, human play and the full [continuous observation sequence](../design/release-checks.md#continuous-observation) remain open. The Mac was running on battery during the final workshop review. Leave powered endurance qualification open. Obtain the channel decision before any deployment.

## Device route

1. Use a disposable profile on a local test host. Check the game version and revision in Settings. Keep the same power mode, graphics setting and screen size across both builds.
2. Start a new mage and time the click until the cover clears. Check the first outfit and ground together. Return to the title, switch characters and repeat. Keep first visits separate from returns.
3. Approach Veilfall. Once, wait outside. Next time, enter immediately. Check water, rock cutaways, glow, sound, movement and the first spell. Compare the longest frame in Settings with the wait at entry. Try the [regional route](world-0440.md#tester-route) with a fresh slot.
4. To compare older builds, use a separate origin or the isolated browser rehearsal. Keep live profiles and host data untouched. Before accepting writes, roll back to the matching old program and its own snapshot. After writes, close admission and [reconcile current state](../design/realm-ops.md#stage-a-recovery-copy).

### Česky

V dočasném profilu zkontrolujte verzi a revizi v Nastavení. Při stejném napájení a kvalitě obrazu změřte čas od kliknutí do zmizení načítací obrazovky. Zkontrolujte postavu i terén, vraťte se na úvod a změňte postavu. První návštěvu měřte zvlášť. U vodopádu Veilfall jednou počkejte venku a podruhé vstupte ihned. Sledujte vodu, skály, záři, zvuk, pohyb a první kouzlo. Zapište nejdelší snímek a zopakujte [regionální trasu](world-0440.md#český-postup). Pro starší sestavení použijte oddělený profil a testovací svět.
