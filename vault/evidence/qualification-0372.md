---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain 0.37.2 release decision

**Hosted game live from 27 December 2026.** The owner authorized delivery to existing closed testers before the endurance run. See the [hosted verification](#hosted-update-for-closed-testers). Keep the limit at **200 simultaneous players**. Native distribution, production store access and capacity increases remain separate decisions.

**Initial decision on 26 December.** The candidate passed the local upgrade, rollback and gameplay checks. The rollout was held at [0.36.0](reliability-0360.md#live-rollout) pending review. The evidence below records that assessment.

## Tested build

The [procedure](../design/release-checks.md) used the existing Mac with Apple M2 Pro, Node 26.15.1, Chromium 159 and Playwright WebKit. It used the existing dependency installation for the candidate and the [0.36.0 reference](https://github.com/mirdadusi/velthrain/commit/a80fed5676027bac47e1fad9b0c5dedbc466f7cc). The reference recreates the source revision locally. The deployed bytes were not fetched.

| Identity | Value |
|---|---|
| Web entry | `assets/index-mKc4t13t.js` |
| Source and checks, SHA-256 | `21292264c3fda561c1fd8aa986ec06ab4ad5ec72efbd25407f7466cf319a4ad4` |
| Production directory, SHA-256 | `4ed2234240ba63ab425b299fcca80eddec2248db3cdba9cdf9d2e619b0509061` |
| Native source versions | Android and iOS 0.32.0, build 3200 |

The repository suite passed 1,337 tests with zero skips, including 238 Vaultbench scenarios. Separate vault and language checks passed four tests each. The regenerated source map contains 859 entries. The [architecture audit](../guide/stability.md#architecture-review-and-change-discipline) found no cycles or unreachable modules. The new [release scenarios](../requirements/DD-081-release.md) showed that the previous check missed an edited server entry and a replaced browser module. Both now reject the changed candidate.

## Save and rollback evidence

The [three upgrade drills](../../tests/recovery-drill.test.js) started from real earlier code, disposable accounts, an open listing and an invitation world. After terminating the candidate before admission, the old host reopened its own verified snapshot. On a separate copy the new program processed deletion, recovery, a sale and direct trade before an abrupt stop. A stale restore was rejected. The latest copy preserved both balances, item counts and the invitation. Old credentials, a consumed recovery code and stale tickets failed. Each row below is one local run in milliseconds. Post-crash columns measure elapsed time from interruption.

| Previous game | Pre-admission rollback | Backup | Staged | Listening | First sign-in | Reconciled |
|---|---:|---:|---:|---:|---:|---:|
| 0.35.0 | 608 | 192 | 388 | 699 | 1,416 | 1,606 |
| 0.36.0 | 629 | 200 | 406 | 618 | 1,322 | 1,502 |
| 0.37.1 | 618 | 196 | 433 | 642 | 1,371 | 1,551 |

Both browser engines ran the [staged switch](../../tests/release-browser.mjs). An old service worker and the same profile survived the route change, rollback before play and forward switch. The level-20 mage retained appearance, weapon 7, armor 6 and talents 8/5/6. Cached entries stayed within the assets path. Health, availability, 200 seats and two fresh private dashboard samples were checked. One Chromium run logged a transient clock warning during startup and recovery before the final clean sample. Neither host had public players. Review the clock under sustained load before promotion.

The [account exercise](../../tests/commons.test.js) restored a private backup, processed moderation, changed credentials, reopened twice, retained privacy settings and allowed deletion during suspension. The related report disappeared while the other account remained usable. [Expired decisions](../requirements/DD-066-offline-recovery.md) now lose authority at 30 days even between cleanup passes. The source archive still verified. These tests assume surviving storage. An independent protected copy, host replacement and reconciliation after site loss remain unverified.

## Platform decisions

| Path | Observed locally | Remaining evidence |
|---|---|---|
| Desktop web | 20 selected Chromium suites and nine WebKit suites passed. Both covered update, focus, diagnostics, viewport, controls, languages, tablet menus, mobile startup and caching. | Longer interactive MacBook sessions, Safari with VoiceOver and a hardware controller. |
| Android | Pixel 5 browser profile shared play with WebKit. The Android launch probe handled delayed loading and retry. The installed JDK and Xamarin tools lacked Android 36 platform stubs, so the APK build stopped before compilation. | Build with a verified API 36 SDK, install through the existing channel, verify launcher and game versions, check saves, permissions, TalkBack and real devices. |
| iOS and iPadOS | Xcode 26.1 compiled arm64 simulator and unsigned device targets. The temporary simulator archive passed ad-hoc signature and [archive checks](../../mobile/checks/archives.py). iPhone 13 browser profile joined the shared game. | No simulator runtime was installed. Native launch, device signing, installation, VoiceOver and testing on iPhone and iPad remain open. |
| Local multiplayer | Browser profiles exchanged chat, rotated and took an elder quest. The WebKit player signed back in on Chromium at the waterfall. Connection interruption tests covered public and private return. | No encrypted public path measurement, live upgrade, hosted restore or endurance claim. |

The browser profiles used the real launcher identifiers from Java and Swift after the [cross-platform test](../../mobile/checks/cross-platform.mjs) previously passed the game version as a client version. Both now report game 0.37.2 and client 0.32.0 separately. Tests use synthetic inputs and profiles. They do not execute the mobile web views.

## Player feedback and controls

* **Tablet performance** remains open. The [Redmi Pad SE feedback](../../mobile/play/closed-test-feedback.md) includes freezes, difficulty reaching spells, and earlier 15 fps gameplay. The tester later reported better menus and remaining character and motion issues. Repeat the [tablet minute](../guide/frame-time.md#measure-one-minute-on-a-tablet) followed by a 20-minute city, dungeon and combat route on the tablet. Record frame tails, blur, dots, thumb reach and clarity at Low and the preferred setting.
* **Graphics** passed the [paired budget check](../../tests/asset-budget-browser.mjs) against 0.36.0. Sampled texture, geometry and encoded art bytes matched on Low at 822 × 494 and Ultra at 2880 × 1800. Draw calls in the street and sanctuary matched at 409/284 and 673/530 respectively. This measures resource use on the Mac. It cannot predict tablet frame rates.
* **Camera and movement** need another physical check of solid trees, rocks and buildings. The [contact suite](../../tests/contact-browser.mjs) passed on Chromium. The earlier iPad zoom recovery was confirmed by the player. Both engines passed the simulated zoom, rotation and return checks on this candidate. Both covered four desktop and 20 mobile layouts.
* **Keyboard, touch and language** checks reproduced lost Settings focus and a missing sound state. The [fix](../design/menu-focus.md) keeps navigation in the dialog and expands core touch close buttons to 44 CSS pixels. English and Czech navigation passed. The two corrected map and victory strings still need in-context inspection. The gamepad replay now samples neutral after synthetic page hiding, which disarms the pad. Real assistive technology coverage remains open.
* **Combat response** used ten local taps per added round trip of 0, 80 and 150 ms. In [Chromium](../../tests/responsiveness-browser.mjs) all 30 entered the preparing state before confirmation. Median local times were 17.5, 16.4 and 16.5 ms. Median confirmations were 53.0, 133.2 and 195.1 ms. These timings describe a DOM cue and server acknowledgement. They exclude hardware display latency.

## Distribution and privacy

* The [notice check](../../THIRD_PARTY_NOTICES.md) verified seven shipped packages, 43 tool packages, 23 texture maps and 186 asset digests. The [rights inventory](../../tools/asset-rights.json) still marks 163 entries for review for both commercial use and redistribution. These comprise 125 previews, 18 illustrations, ten crests, six portraits, three captures and one model. Review the selected files against provenance and permissions before distributing. A digest alone establishes no rights.
* The [package guard](../../tools/package.mjs) correctly rejected local 0.31.0 APK and simulator archives against 0.32.0 sources. A temporary web-only package passed ZIP integrity, license and exclusion checks. All 100 built web files matched byte for byte. The archive contained no mobile packages, private test tree, world saves or files matching the checked key extensions. Older optional client archives remain unusable for this candidate.
* Both engines exercised diagnostic preview, consent, sending to a disposable server, failure handling and deletion. Reconcile deployed practices and provider retention with [the data worksheet](../../mobile/play/data-safety.md) and [policy](../../public/privacy.html) before release. Verify the in-app and [web deletion path](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) against the intended deployment.
* **Google Play production promotion remains on hold.** Refresh the listing images, check the actual track and obtain current tester evidence. The [personal account testing requirement](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) involves at least 12 testers continuously opted in for 14 days before applying for production access. Browser simulations supply no enrollment evidence.
* **Apple distribution remains on hold.** Review account controls against [Apple's deletion guidance](https://developer.apple.com/support/offering-account-deletion-in-your-app/) and assess player content moderation and native functionality against [App Review sections 1.2 and 4.2](https://developer.apple.com/app-store/review/guidelines/). No store account, review or approval was checked.

## Initial endurance assessment

The [old two-hour pass and interrupted day](stability-0370.md#two-hour-result-and-interrupted-day) belong to 0.37.0. The candidate check rejected that incomplete sequence. The Mac was on battery during the short tests. A cancellation while waiting for power created no workload or passing report. A full, uninterrupted [observation](../design/day-observation.md) for this candidate is outstanding. Audit the three original journals with the frozen source, account restores and timings. Keep raw reports private.

Before reconsidering a rollout, record the missing device results and sustained observation, resolve distribution checks for the chosen channel, review remaining warnings and confirm the authorized deployment and cost scope. Rehearse the [operator procedure](../design/release-checks.md#decide-and-operate) before opening admission.

## Hosted update for closed testers

On 27 December 2026 at 13:52 UTC the [tested source](https://github.com/mirdadusi/velthrain/commit/e51c361227c164b1a25e3e325b62332983b64db0) replaced 0.36.0 at [Velthrain](https://relax.inspaired.tech/velthrain/). The Android launcher uses the same URL as browser and iOS clients. The change reached that shared origin. Play Console showed an active closed track in two countries, with Android 0.32.0 (build 3200) as the latest release. No Android upload, production promotion, tester list edit or GitHub release occurred. See the [English and Czech test instructions](../../mobile/play/closed-test-feedback.md#27-december-2026--hosted-game-0372).

* The hosting source and complete web build matched the frozen digests above. All 1,337 game tests and 31 hosting checks passed. The existing proxy configuration, service unit and Relax menu matched the live versions. Both connection checks passed before stopping the old host.
* The previous program captured the stopped world in a private backup. The new loader verified it before the switch. An independent comparison on the host matched the roster, market, progress ID and reports. The first local health request reached the service while it was starting. The automatic retry succeeded. The service recorded zero automatic restarts.
* The [health endpoint](https://relax.inspaired.tech/velthrain/health) returned 0.37.2. The [realm](https://relax.inspaired.tech/velthrain/realm-status) was available with 200 seats and optional diagnostics enabled. All 100 public files matched the frozen build by SHA-256. Three consecutive private samples were ready, with no critical alerts, warnings, skipped deliveries or failed saves. These samples covered an idle host.
* Before the switch a disposable Czech touch profile with the 0.32.0 launcher identifier cached the old entry and installed the worker. After closing and reopening it online, Settings showed **Hra 0.37.2 · Klient Android 0.32.0 · mKc4t13t**. The browser retained its storage marker. A fresh English profile using 0.31.0 also loaded the new revision. Both reloaded with the worker controlling the page and the new entry cached. Neither generated an account nor used a real tester login. Test on hardware before closing the Redmi issue.

### Local observation after the switch

The previous power wait ended across a Mac restart before recording any stages. The fresh sequence used the same frozen source on AC power. The 120-second rehearsal admitted 200 synthetic mages, refused client 201 and restored all 200 after one siege. Clock speed was 100%. The worst client p95 was 106.6 ms, p99 was 115.2 ms and the longest gap was 218.7 ms. All 24 samples passed without warnings.

The two-hour stage started at 13:55 UTC and stopped at 15:27 UTC on 27 December. The 24-hour stage never began. No load was sent to the public host.

## Alderwick departure

The [observer](../design/day-observation.md#thresholds-and-failure-behavior) rejected the ten-second window ending at **5,470 seconds**. All 200 moved and cast. At the position sample five seconds into that window, 189 had arrived and 11 were still in combat at Alderwick on day eight. All 183 travellers requested travel during the full window. The previous window recorded 183 disengagements and 161 jump requests. The 1,093 complete heartbeats showed 200 online, three clock warnings and zero disconnects, skipped deliveries or failed saves. There is no final restore result for the stopped stage.

The journal contains aggregate counts. It cannot identify which attacks hit those eleven mages. Two issues were reproducible in the simulated players. They discarded warnings outside the initial proximity check, then walked into the strike. They could also stop dodging when combat cleared while waiting for their next departure slot. The [updated controller](../design/realm-endurance.md#dodging-during-a-departure) checks each new position through the estimated impact and stays alert while waiting. The game, combat lock, travel cadence, 5 m radius, observation time and 190-player minimum are unchanged.

### Reproduction and limits

The [controlled departure](../../tests/realm-siege.test.js) starts two seconds before the split, with one active Moonbound Knight, 200 mages taking normal inputs and Frost Nova on cooldown. The simulation chooses the target, winds up before departure and strikes afterwards. At an offset of seven input frames the original controller reproduced 189 arrivals. The [executable example](../requirements/DD-080-observation.md) and the cleared-lock test also failed before the change.

| Local simulation | Original | Corrected |
|---|---|---|
| 60 consecutive starting frame offsets from 0 to 59 in the controlled departure | 7 failed, 188–193 arrivals | 60 passed, 200 arrivals each |
| 100 day-eight rallies with six invaders, five starting levels and 20 starting phases | 100 passed, 199–200 arrivals | 100 passed, 199–200 arrivals |

These deterministic exercises cover movement, input filtering and damage without socket timing. The [observer regression](../../tests/realm-observation.test.js) accepts 190 and rejects 189 arrivals even after a victory. To rerun the focused checks use `node --test tests/realm-{endurance,observation,siege}.test.js` in Bash or Zsh. Use `npm run test:bdd` for the Vaultbench examples.

All 1,342 repository tests passed with zero skips, including 239 Vaultbench scenarios. The guide check covered 859 source map entries. Separate vault and language checks also passed. The revised source and checks digest is `32cc3326eaf6e80ab1069cfd24ee29f3c664f010a2827337a5df4f912ba14cc6`. The built web directory and entry match the original build above.

On 27 December 2026 the fresh [local sequence](../design/day-observation.md#run-locally) with the revised fingerprint passed rehearsal and the two-hour stage. The latter completed ten sieges and restored all 200 players. The admission limit stays at 200.

## Interrupted day on 28 December

The local Mac ran revision `ee2aeab` with 200 simulated players. The [supervisor](../../tests/observe-realm.mjs) received SIGTERM at 10:57:43 CET. The Mac booted at 10:57:58. The last heartbeat covered 13 h 40 min 53 s of the 24-hour stage. The last five seconds showed 44 scheduler steps and a clock warning. The process exited before writing the final measurement and restore rows. Preserve the partial journal and start a fresh sequence for qualification. The [closed-test follow-up](walking-and-loot.md) was on a separate revision.

Independent [report replay](../../tools/day-report.mjs) matched both completed stages and rejected the empty day measurement. The [heartbeat and delivery checks](../../tools/realm-observation.mjs) passed for 9,848 saved heartbeats and 82 of the planned 144 ten-minute intervals. All 16,400 completed receiver checks passed. There were 20,361 reported writes, zero failed saves, disconnections, skipped deliveries or critical alerts. The incomplete run provides no final account recovery result. The highest receiver p95 was 106 ms and p99 was 112.5 ms. Average world speed over complete intervals was 99.999%. The heartbeat samples included 22 clock, 8 event loop and 6 tick budget warnings. These counts can overlap.

| Worst update gap in interval | Evidence near the peak |
| --- | --- |
| 877.6 ms | A 765.7 ms save and 100 scheduler steps in the same five-second sample. World time advanced by 599.5 seconds in ten minutes. |
| 718.2 ms | Tick budget warning with a maximum save of 30.2 ms in that sample. |
| 534.2 ms | Clock and tick budget warnings. The scheduler ran 95 steps and then 106. A 304.5 ms save appeared in the following sample. |

Every receiver recorded a gap above 500 ms in each of these three intervals. The [generator](../../tests/realm-capacity.mjs) timestamps decoded messages in one process. It saves one peak timestamp per interval and combines the maxima of three save types. These data cannot prove that all receivers paused at the same instant or identify the cause of each pause.

In an isolated [progress fixture](../../tests/progress-isolation.test.js) a controlled 30.7 ms flush hold delivered the change after 37.4 ms. Two holds of approximately 766 ms delayed publication to 782–783 ms. The affected room delivered no intermediate state, a separate party received 15 updates in each long trial, and each potion use persisted and appeared exactly once. This reproduces a [room pause during a slow save](../design/progress-commit.md). It cannot establish the cause of the historical save delay. All 42 observation, health, progress isolation and crash checks passed.

The [save recovery candidate](save-recovery.md) separates gameplay, background and transaction save timings in the private journal. It records the time spent waiting to publish, server event loop delay and generator delay on the same timeline. Run the uninterrupted sequence on a quiet machine with external power.
