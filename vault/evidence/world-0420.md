---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# World encounters and practice · 0.42.0

29 December 2026 · Compared with hosted 0.41.0 at `65c9af1`. The [three investigations](../guide/world-testing.md) used local, disposable worlds. Read their original failures as baseline evidence. No live players, accounts or diagnostic uploads were used.

## Coverage by area

| Land | Hunt packs | Scripted ordinary observations | First-journey bosses | Scheduled bosses within that count | Outdoor arena |
| --- | ---: | ---: | ---: | ---: | --- |
| Vale | 64 | 268 | 24 | 3 | Lantern Court |
| Eirn | 20 | 3 | 1 | 0 | Saltwind Circle |
| Orsava | 44 | 6 | 2 | 0 | Vermilion Court |
| Norrveil | 44 | 6 | 2 | 0 | Rime Court |
| Selka | 44 | 8 | 2 | 0 | The Reed Ring |
| Dhoram | 44 | 10 | 2 | 0 | Anvil Court |
| Lethra | 44 | 12 | 2 | 0 | Quartz Circle |
| Avara | 44 | 12 | 2 | 0 | Kitegrass Court |
| Mireth | 44 | 10 | 2 | 0 | Heron Circle |
| Othrys | 20 | 10 | 2 | 0 | Chalk Court |
| **Total** | **412** | **345** | **41** | **3** | **10** |

The [ordinary census](monster-coverage.md) combines 2,060 homes in 412 five-member packs with 345 scripted or event observations across locations and times. The 2,405 observations include 923 wraiths, 972 knights and 510 archers. Each level from 1 to 100 has a hunt. Every central road and every outer circuit stays outside the 18 m activation radius. Follow a marked fork to find a pack. Players who stay on the trading loop can complete 15 km without triggering one.

The [boss survey](boss-coverage.md) lists the home, trigger, level and return condition of 41 encounters with 29 names. Nineteen are level 10 or below. The three timed hunts cluster within 82 m of Sanctuary and can leave a 28-minute gap in public play. No fixed first-journey boss occupies levels 17–19 or 62–100. The Ascended Crown scales through 100. None of the 20 rear tombs has its own boss. Keep current tuning during the test. A future balance trial could rotate hunts beyond the Vale and add late-game tomb objectives. Measure travel, wait, eligible group size and victory rate before changing rewards.

## Changes checked

- [Pack pursuit](../design/hunting-grounds.md) now includes the outer tangent at exactly 48 m. Wounds persist until the last visitor moves farther away.
- [Hunt cleanup](../design/raid-parties.md) removes only the defeated hunt's surviving guards and associated hostile shots. The three-slot regression went from 2, 4, 6 survivors to 0, 0, 0. A legacy arrow whose shooter vanished before saving has no certain owner and expires normally.
- [Practice](../design/practice-arenas.md) adds ten walkable circles plus the original interior. The [baseline](arena-coverage.md) showed an invalid Cinder map lookup and duplicate positions. Check the chart, separate starts, crossing projectiles, independent matches, restore, disconnect and boundary exits. Blink used to keep the second mage in practice for one extra step. Both orders now end pending and active matches on the same step.

## Verification on the Mac

Local Node 26.15.1, candidate `0.42.0`, browser entry `RQRh9Fzy`. The [suite guide](../guide/world-testing.md) lists the commands. Test selections overlap.

The full `npm test` run passed 1,695 of 1,695 tests with no skips. This includes 280 executable Vaultbench examples. The dedicated Vaultbench and English/Czech checks also passed. The local server on port 4400 returned 0.42.0 and the same main script as the recorded build. Vite flagged the 714.83 kB minified view chunk against a 700 kB warning threshold. Check cold loading and tablet frame times on physical devices.

- [Four WebSocket clients](../../tests/practice-network.test.js) used standard and packed updates, walked 60 m each after staged arrivals in the Vale and Othrys, fought independently, yielded in one court and dealt damage in the other. A clean server shutdown during the second match and a disk-backed restart recovered all four original IDs, health and meeting positions without duels or marks. A first simultaneous registration burst exceeded the sign-in limit. The final fixture signs in sequentially. Burst capacity remains unmeasured.
- A separate isolated simulation reserved 200 distinct starts for 100 pairs in each of three sampled arenas. All twenty Vale pursuit tangents passed lookup checks. Nine had walkable points at 48 and 48.01 m for the two-visitor test. The other eleven cross the map edge or inaccessible ground.
- Chromium and WebKit ran [the map journey](../../tests/practice-map-browser.mjs) from a staged solo save in The Wold of Lanterns. Desktop English and Czech touch profiles followed the guide and opened the practice panel. [Road tests](../../tests/march-browser.mjs) checked the gates, trade and reload in the Vale and Othrys. [Two Chromium sessions](../../tests/ring-browser.mjs) checked the Cinder map, challenge, touch acceptance, spell damage, yield and return. The [open-world PvP check](../../tests/open-combat-browser.mjs) confirmed targeting and release on desktop and Czech touch.
- All nine [upgrade and rollback drills](../../tests/recovery-drill.test.js) passed, including a direct test from the 0.41.0 source at `65c9af1`. Disposable accounts recovered after a failed upgrade and a later crash. Recorded deletion, credential rotation and trade results persisted. The [hunt save tests](../../tests/hunt-guards.test.js) exercise 0.41-style records separately. Adding the four-client regression and 0.41.0 baseline changed the test inventory. The rebuilt browser bundle remained byte-identical.

## Limits and rollback

Local verification cannot establish Android frame times, production capacity, balanced human encounters or Play eligibility. See the [physical retest plan](../../mobile/play/closed-test-feedback.md) and [test strategy](../guide/world-testing.md). For [rollback](../design/release-checks.md#decide-and-operate), preserve the paired server, client and private save snapshot. After new writes, reconcile the latest state before reopening.

## Hosted update

On 29 December 2026 at 12:18:36 UTC [Velthrain](https://relax.inspaired.tech/velthrain/) switched from 0.41.0 to [0.42.0 at dbd4e6d](https://github.com/mirdadusi/velthrain/commit/dbd4e6d714d5ac375fa624dbf63e2a4c1c1ab63f). The normal deployment used the existing allowance. GitHub reported no workflow run for the push. The public route, service definition and Relax menu were identical before the switch. No launcher release or Play metadata change was part of the server rollout.

The [browser rollout check](../../tests/release-browser.mjs) accepted the previous 0.41.0 build after its baseline list was extended. On loopback, Chromium and WebKit updated the worker, rolled back and reapplied the release while preserving an equipped level 20 solo character. The hosting tree matched the recorded source. All 1,695 game tests, 21 Relax tests and 10 hosting checks passed. The idle service stopped, flushed its state and produced a private backup of one world. The incoming loader verified it before activation and again afterwards. The previous program remains available for recovery.

The first loopback request preceded readiness. Its retry passed. All 623 hosted files matched by SHA-256, including 100 web assets, 502 source files, 19 WebSocket dependency files and two server entry files. The deployed web digest was `9115f929f4ccee25f068356c7815072c8b05063614a42cebfec364a5bfe3308c`. The HTTPS index, entry module and worker matched the local files byte for byte. Three five-second samples showed 100% simulation speed with no warnings, failures or automatic restarts. The realm was empty with 200 seats.

On the public URL, isolated Chromium and WebKit profiles using the Android and iOS 0.32.0 identifiers loaded `RQRh9Fzy`. Each completed the 60 m guided walk, checked the map and opened the practice panel in a disposable solo campaign. The profiles allowed only GET requests to the game and blocked WebSockets. These are browser results. Human reports and physical devices remain separate checks.

### Safari sign-in update

On 29 December 2026 at 19:32:06 UTC, the hosted game switched to [ed4e6ed](https://github.com/mirdadusi/velthrain/commit/ed4e6ed4af1d92ae98e060b2d1ce326f5979bb0b), still **0.42.0**, with web revision `CX4dgVQQ`. The [sign-in checks](cinder-ring.md#sign-in-form-checks--29-december-2026) cover the change and local rollback. The 1,698 game tests, 21 Relax tests and 10 hosting checks passed locally. The deployment used the existing allowance. GitHub reported no Actions runs for the push. The mobile packages, service definition, routing and Relax menu stayed unchanged.

The first preflight stopped before the switch when the dashboard command returned no output through the current release symlink. Resolve the physical release directory before invoking the dashboard. The retry checked the same build and found an idle realm. The protected one-world backup verified, and the previous release was retained. All 624 deployed files matched the local hashes. The web bundle digest was `8cad48a86d4ccca0780bee1338e002dd774587a068da43f90bdb5556a94dc1bb`.

The HTTPS index, entry module, worker and both language bundles matched. Fresh WebKit (Czech) and Chromium (English) profiles switched from registration to sign-in and reloaded with a synthetic remembered name. Only one current-password field was present. No credentials were submitted. Safari's native password suggestion requires a device check. Three successive five-second samples showed a ready realm, 200 places, 99–100% simulation speed and zero failed writes or automatic restarts. These were idle checks.

## Android 4200

The hosted update originally reached build 3200 through its shared URL. Its Android version stayed at 0.32.0. Two failing examples in [DD-069](../requirements/DD-069-return-client.md) and [the client tests](../../tests/client-build.test.js) demonstrated the source mismatch. The [version helper](../../mobile/android/version.mjs) now sets the manifest and WebView agent from the package version and rejects version regressions. The existing iOS source still identifies build 3200.

On 29 December 2026 JDK 17 and verified bundletool 1.18.3 built and checked a signed Android 0.42.0 bundle with code 4200. Its upload certificate matched 3200. The decoded manifests matched after removing just the two version fields. The application ID, SDK range, permissions and endpoint remain the same. The signed bundle SHA-256 is `d512b14e5fbac24846c49a7104ee72113f06050e1427d12de62959985ddd8020`. It is intentionally excluded from Git.

The [local mixed-client check](../../mobile/checks/cross-platform.mjs) exercised Chromium with the Android 0.42.0 agent and WebKit with iOS 0.32.0. Both reported game 0.42.0, shared a realm, exchanged chat and took a quest. One mage resumed on the other engine. This checks the browser game and version display. A Play-delivered in-place upgrade still needs a device retest. See the [Play instructions](../../mobile/play/README.md#update-existing-closed-testers).

With the Android update included, all 1,697 automated tests passed, including 281 Vaultbench examples. The source guide verified 937 entries. The web bundle digest remained unchanged.

### Google Play review

On 29 December 2026 Google Play accepted one submission for review on the existing closed Alpha track, build 4200. The review preview reported no change to supported devices. The only warning concerned the missing deobfuscation file. The [D8 build](../../mobile/android/build.sh) does not obfuscate with R8 or ProGuard and produces no such mapping. The rollout preview displayed zero active device installations, a separate metric from enrollment. The track remained active and its two lists remained selected after submission. No testers were invited or moved. Internal testing stayed on 3200. Approval and delivery were still pending when this entry was recorded.

For updates, retain the account, test track and package. Google documents [test track eligibility](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en), [continuous enrollment](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) and [app update delivery](https://support.google.com/googleplay/android-developer/answer/9859350?hl=en). Record actual [participant feedback](../../mobile/play/closed-test-feedback.md) separately from developer release notes.
