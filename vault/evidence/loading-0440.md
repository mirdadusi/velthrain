---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# First entry in Chrome and WebKit · 0.44.0

29 December 2026 · [Play locally](http://127.0.0.1:4440/) · [Earlier CPU and standing checks](scheduling-0440.md) · [Earlier WebKit run](webkit-0440.md)

[DD-059](../requirements/DD-059-arrival.md) follows the first valid gesture through the [first visible scene](../design/renderer-pacing.md#preparing-the-first-scene). The local tests below use AC power on the same Apple M2 Pro, Node 26.15.1, Chrome 159.0.8154.113 and Playwright WebKit 27.2. Browser layouts are emulated. All accounts and worlds in these measurements were disposable. The machine was available to other applications.

[Combined build and cached sign-in](#combined-workspace-check) · [Player checks in English](#player-check-in-english) · [Český postup](#kontrola-v-češtině) · [Capacity](#two-local-200-seat-exercises) · [Remaining checks](#remaining-checks)

## Repeated entry on the page clock

**Chrome reached the world 151–186 ms sooner. WebKit had shorter pauses with little change to total time.** Comparing the median largest interval across fresh entries, Chrome improved 45–58% and WebKit improved 38–41%. The small WebKit desktop increase in time to play is inside the observed range of variation.

| Three fresh pairs each | Submit to final cover release ms | Median largest gap ms | Median gaps over 50.5 ms | Median excess over 50 ms summed across gaps |
| --- | ---: | ---: | ---: | ---: |
| Chrome tablet | 1,367 → 1,181 | 183.3 → 99.9 | 2 → 1 | 166.6 → 49.9 ms |
| Chrome desktop | 1,334 → 1,183 | 200 → 83.4 | 2 → 1 | 183.3 → 33.4 ms |
| WebKit tablet | 1,374 → 1,358 | 133 → 78 | 4 → 3 | 136 → 48 ms |
| WebKit desktop | 1,364 → 1,376 | 128 → 80 | 5 → 4 | 111 → 67 ms |

A separate local copy of the frame harness alternated the preceding and timed builds, reversing order on pair two. For each of 24 new browser processes it timed form submission, loading attribute changes, WebSocket creation and first reply on the page clock. It observed audio and graphics calls, used an animation-frame wait for the hero name and retained 420 ms after entry. The final cover change after the welcome message is a page signal. Physical screen presentation may come later. No CPU sampler ran in these pairs. The six full routes below use the original longer windows.

The largest gaps per entry, in order, were 200 / 183.3 / 183.3 → 99.9 / 99.9 / 83.4 ms in Chrome tablet and 200 / 183.3 / 200 → 83.3 / 116.7 / 83.4 on desktop. WebKit tablet recorded 141 / 133 / 114 → 76 / 79 / 78 and desktop 128 / 113 / 135 → 83 / 80 / 77. For each entry, sum only the portion of each interval above 50 ms for gaps over 50.5 ms, then take the median. This is a measure of delayed callbacks, distinct from CPU time.

Median submit to socket creation fell from 839 to 704 ms in Chrome tablet and from 860 to 687 on desktop. WebKit went from 841 to 820 ms and 826 to 846 ms. Median socket to first message was 305–328 ms across the eight groups. Login, ownership and the first authoritative snapshot remain on the critical path. The probe saw 83 links in tablet and 82 in desktop at the first world draw on both builds. Every entry ended with a running audio context, an advancing clock and the default output where the engine reports it.

## Player check in English

1. On the [local preview](http://127.0.0.1:4440/) use a fresh local profile, a test name and a disposable password. Keep the system volume at a comfortable level. With sound enabled in game, enter once and watch the loading indicator. Check for the first music, an uninterrupted transition to the correct character and a complete face, clothing and floor.
2. Open the portrait immediately and tap a menu twice. Listen for a missing click or doubled music. Hide and restore the page. Check for sound while hidden and whether the same music resumes. Mute in game, reload, enter again, then unmute. Report silence after unmuting, unexpected sound or a frozen control.
3. On touch and desktop, turn both ways past the deer, move, cast and open the map. Rejoin the same character. Repeat at Low and with reflections enabled. Record browser, device, power, preset and whether a delay was before the indicator, while loading or during play. Leave credentials out of the report.

## Kontrola v češtině

1. V [místním náhledu](http://127.0.0.1:4440/) použijte čistý profil, zkušební jméno a jednorázové heslo. Nechte hlasitost na příjemné úrovni. Se zapnutým zvukem vstupte do hry a sledujte ukazatel načítání. Zkontrolujte začátek hudby, správnou postavu, obličej, oděv a povrch cesty.
2. Hned otevřete portrét a dvakrát klepněte na nabídku. Všímejte si chybějícího zvuku nebo zdvojené hudby. Skryjte stránku a vraťte se. Ověřte, že hudba při skrytí utichne a po návratu pokračuje. Vypněte zvuk ve hře, obnovte stránku, znovu vstupte a zapněte zvuk. Nahlaste nečekaný zvuk, ticho nebo zaseknuté ovládání.
3. Na dotykovém zařízení i na počítači se otočte na obě strany kolem jelenů, popojděte, sešlete kouzlo a otevřete mapu. Vraťte se ke stejné postavě. Opakujte při nízké kvalitě i se zapnutými odrazy. Uveďte zařízení, prohlížeč, napájení, kvalitu a okamžik prodlevy. Přihlašovací údaje neuvádějte.

## Where the delay occurred

The ordinary [frame profile](../../tests/frame-profile.mjs) records the longest animation callback interval from the entry click through six seconds after arrival. A gap can contain several tasks. It is not a measure of continuous JavaScript execution. The blank page reported about 60 Hz. The tablet used 1194 × 834 CSS pixels, desktop 1440 × 900, both at scale two. Use the [repeat procedure](../guide/frame-time.md#time-the-first-entry) with a fresh browser for each row.

| Fresh startup only | Peak gap ms, previous → current | Gaps over 50.5 ms | Outer entry wait ms |
| --- | ---: | ---: | ---: |
| Chrome tablet | 233.3 → 100.1 | 2 → 1 | 1,682 → 1,391 |
| Chrome desktop | 200 → 66.6 | 2 → 1 | 1,624 → 1,390 |
| WebKit tablet | 145 → 80 | 4 → 7 | 1,963 → 1,921 |
| WebKit desktop | 120 → 82 | 5 → 4 | 1,436 → 1,434 |

WebKit tablet had **more short gaps** in this pass. Its seven intervals were 80, 77, 66, 62, 62, 59 and 57 ms. The outer wait includes Playwright selector polling and GPU information collection. Small changes there are inconclusive. The separate observations below measure the page itself.

### Sound

A temporary local probe timed the actual constructor in the submit handler. On Chrome it took 189.9 and 179.3 ms in the two layouts before the change, with no world draws. The loading indicator changed at 222 and 205 ms. Both constructors took 0.4 ms after the change and both indicator updates came at 1 ms. The two measured Chrome tasks of 244 and 216 ms were absent from the new instrumented traces. Opening a WebKit audio context took only 1–3 ms.

An isolated button on an intercepted loopback page removed the renderer, assets and network from the experiment. Ordinary Chrome output took 187.9 ms to construct and a 5 ms timer saw a 194.1 ms gap. Selecting the default output asynchronously while the context ran consumed about 0.16 s of its audio clock before playback. That could lose the start of the first cue. With the clock held, opening still took 185.6 ms and resume completed at 207.4 ms, but the longest timer gap was 14.1 ms and the clock had advanced only 10.7 ms at routing. The graph starts after that point. The fast path uses no custom rate, device enumeration, microphone, volume change or output chooser. Actual speaker output still needs listening checks.

[Sound startup](../../src/audio/sound.js) creates one context in the gesture. Implementations without switching use the regular synchronous path. A pending switch coalesces repeated menu taps, rechecks volume and page visibility and falls back once on a rejected or stalled switch. The two-second deadline bounds waiting for the optional switch. Opening the ordinary device can still block. Mute at entry skips creation. A refused ordinary device does not retry on every tap. Caching the audio context rate also removes 259,201 repeated property reads when synthesizing the same two 48 kHz channels. The [44.1 kHz comparison](../../tests/audio-start.test.js) checked every sample against the previous formula.

Nine isolated browser checks exercised the actual sound module in fresh processes. Chrome and WebKit opened a running context, coalesced rapid taps to a single triangle onset, handled mute and resumed after simulated page hiding. Chrome also recovered from an injected routing rejection by closing the silent device and opening one ordinary context. The harness observed oscillator scheduling and device state only. It never selected a named device.

### Graphics

The first WebKit reflection batch previously shared one callback interval with the bulk of program setup. In the separate traces the 42 draws coincided with 43 cumulative links and 131 / 129 ms intervals. Now the same draws run against a single existing skinned material. The tablet probe saw four cumulative links in that interval. Both full startup profiles still executed all 42 draws. Each material uses the existing lighting and target. Low quality and devices without floating point rendering bypass that preparation.

The [view](../../src/render/view.js) starts the three face sheets and eight common tile requests earlier within confirmed entry. The existing queue still checks decode, deduplicates and retries. The cloth and skin maps are custom uniforms outside the usual material scan. Both now enter that queue directly. The shared [skin builder](../../src/render/actors/dermis.js) yields between groups of stains and supports a portrait finishing the same work. All 1,048,576 bytes matched the earlier field. The first draw still waits for the real spawn, latest image batch, shader setup and upload checks. Individual large texture submissions, WebGL context setup and driver queries remain synchronous. No asset, pixel, shader effect or gameplay update was dropped to improve a timing.

## Host, roads and saves

Loading changes are confined to the client. The host measurements below use the original 0.44 search as the left column and the existing optimized 0.44 search as the right, following the [earlier host procedure](scheduling-0440.md). Those costs were rechecked on power before client edits. They measure retained host gains. The socket tests below drive the normal host with simulated clients. No listener on a preview port was used for load.

| Moving road cycles | Identical bytes/s | Median thread CPU ms | Projection ms | Elapsed p95 / p99 ms, original | Elapsed p95 / p99 ms, current |
| --- | ---: | ---: | ---: | ---: | ---: |
| 600 | 369,699 | 3.268 → 2.506 | 2.193 → 1.449 | 3.877 / 4.199 | 3.087 / 3.470 |
| 1,200 | 369,814 | 3.304 → 2.496 | 2.237 → 1.443 | 4.191 / 6.257 | 3.300 / 5.220 |

Medians of three paired [road trials](../../tests/patrol-profile.mjs) per duration showed 23.3% and 24.5% less thread CPU. No measured paired cycle exceeded 50 ms. The two additional single-host runs peaked at 5.314 and 7.356 ms. The separate 600 and 1,200 cycle audits included 200 warm-up cycles each and 200 receivers, with 440,000 decoded views compared. Both hosts had 208 scouts and 355 enemies.

### Combat traffic

Three process pairs per [workload](../../tests/network-profile.mjs), reversed on trial two, used 200 mages with 20 warm-up and 60 measured broadcasts. Three additional pairs alternated the encoders inside one process. The CPU columns measure the calling thread. Traffic is the same on the two 0.44 builds and on the earlier 0.44 search.

| Workload | Process mean ms | Process p95 ms | Paired CPU mean ms | Paired CPU p95 ms | 0.43 → 0.44 Mbit/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| City | 2.348 → 2.258 | 3.143 → 2.718 | 2.405 → 2.398 | 3.237 → 3.164 | 29.451 → 27.794 |
| Distributed | 4.675 → 4.497 | 5.489 → 5.493 | 4.733 → 4.402 | 5.817 → 5.545 | 12.771 → 11.963 |
| Drowned Mill | 2.314 → 2.310 | 3.172 → 3.190 | 2.385 → 2.425 | 3.142 → 3.277 | 38.840 → 34.371 |
| Siege | 2.664 → 2.633 | 3.548 → 3.425 | 2.757 → 2.773 | 3.564 → 3.677 | 43.901 → 28.249 |
| Slow reader | 4.522 → 4.489 | 5.453 → 5.290 | 4.790 → 4.343 | 5.853 → 5.541 | 12.823 → 12.010 |

The mill and siege paired CPU means rose 0.040 and 0.016 ms against the original search. Distributed and slow-reader means fell 0.331 and 0.447 ms. Separate audits against the earlier search, the preceding client candidate and the saved 0.43 runtime matched visibility, packets, skips, resets and outcomes. Every 0.44 audit had zero byte delta. The slow-reader workload sent 11,988 packets and each other workload sent 12,000.

The three 1,000-mage [projection pairs](../../tests/replica-profile.mjs) measured 21.65 → 22.02 ms mean and 25.86 → 26.26 ms p95, around 165.27 Mbit/s. These are calculations without sockets. The admission limit stays at 200.

### Geography and progress

Three [simulation pairs](../../tests/simulation-profile.mjs) matched events, worlds and snapshots. Mean step times in ms for the five fixtures went from 0.175 / 0.727 / 1.890 / 3.172 / 2.614 to 0.173 / 0.708 / 1.873 / 3.090 / 2.537. Five fresh process pairs measured ten-sheet atlas creation at 13.65 → 14.02 ms with 2.77 MiB of heap growth. Obstacle registration took 13.41 → 12.96 ms. Atlas through Mireth took 20.70 → 20.01 ms with 6.63 MiB. The [world comparison](../../tests/world-scale-profile.mjs) matched 238,476 cell lists and heights plus 772 gate routes against 0.43. It still found 64 guided legs, 56 outpost approaches and 20 rear crypt routes.

All 11 isolated failed-upgrade, rollback and restart drills passed, including the saved 0.43.0 baseline. Nine regional homes passed in each of solo, invitation and public play with reloaded attempts, expiries and paired claim checks. The host and persistence code are unchanged.

## Full browser routes

Each ordinary [route](../../tests/frame-profile.mjs) starts with blank-page calibration, a new account and arrival. Follow with standing, a turn in each direction while moving and casting, then straight movement. Values below keep the first WebKit passes and their repeats. Load peak includes the first transition to play. The elapsed entry column is the outer wait.

| Layout | Entry ms | Load peak ms | Arrival fps | Standing fps / max ms | Moving and casting fps | Movement p95 / max ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WebKit tablet | 1,467 | 80 | 59.9 | 60 / 20 | 60 | 18 / 22 |
| WebKit desktop | 1,929 | 82 | 59.7 | 60 / 26 | 60 | 19 / 25 |
| WebKit tablet repeat | 1,946 | 98 | 59.8 | 60.1 / 18 | 60.1 | 18 / 22 |
| WebKit desktop repeat | 1,936 | 83 | 60 | 60 / 18 | 60 | 18 / 28 |
| Chrome tablet | 1,497 | 66.7 | 60 | 60 / 16.8 | 60 | 16.8 / 16.8 |
| Chrome desktop | 1,377 | 83.3 | 60 | 60 / 16.8 | 60 | 16.7 / 16.8 |

Across the active phases there were 7,873 callbacks with draws and zero skipped callbacks. WebKit's first callback intervals at arrival still reached 53–68 ms. Its longest interval between recorded arrival draws was 40 ms. The two measurements have different starting points. Both WebKit [first-use probes](../../tests/first-use.js) found the coat, fading figure and debris programs linked and their uniforms discovered under the loading cover. All three were used during play.

### Standing controls

Using the [previous Low setup](scheduling-0440.md#separate-callback-time-from-time-between-callbacks), each row contains 627 intervals per build from three independent 3.5-second windows within one browser process. The previous build already includes the camera and control changes.

| Chrome mode | Maximum interval ms | Max callback work ms | Max between callbacks ms | Median callback p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Profiler with GPU | 16.8 → 16.8 | 3.1 → 3.1 | 20.2 → 17.5 | 2.2 → 2.5 |
| Profiler without GPU | 16.8 → 16.8 | 3.5 → 3.3 | 16.5 → 16.5 | 2.5 → 2.6 |
| Profiler off | 16.8 → 16.8 | 3.2 → 3.8 | 18.0 → 17.7 | 2.5 → 2.6 |

All 3,762 intervals were below 50 ms. The interval column uses browser frame timestamps. The work and between-callback columns use actual callback entry and exit. Neither build linked another program or recorded a long task or hidden callback. GPU-enabled groups each read 54 query parameters. No redundant data-do writes returned. Minor differences in callback cost remained.

### Visibility and travel

The [22-second Harrow Dell route](../../tests/patrol-frames.mjs) showed both scouts on both builds with 120 HP at the same position. Both delivered 60 fps, 16.8 ms maximum intervals, 32 mean draws and 110,968 median triangles at 822 × 494. The separate Chrome tablet first-use test also passed for all three materials.

On the [Low touch map route](../../tests/travel-profile.mjs), click to final cover release went from 1,001 to 824 ms. Both entries linked 79 programs and held 373 live buffers. Visiting Veilfall, Sanctuary, Wyrmwater and returning with a 350 ms map hold took the count to 475 live buffers and added ten links on either build. The longest active gap went from 23.2 to 23.7 ms and the slowest first draw after receipt from 20.6 to 22.1 ms. Both had 16 longer draw gaps behind the map or crossing cover.

A separate three-lap repeat entered in 840 ms. Its longest active gaps were 22.8 / 19.3 / 19.2 ms and receipt to first draw peaked at 21.3 / 17.4 / 17.8 ms. Laps two and three each created and deleted 250 buffers, added no program links and ended with 475 live buffers. Peak live buffers stayed at 525.

### Low touch and combat

Four [Chrome Low runs](../../tests/render-profile.mjs) per build yielded median submit-to-play waits of **1,616 → 1,417.5 ms** on fresh entry and **1,416 → 989 ms** on cached entry. Ranges were 1,583–1,634 → 1,366–1,465 ms fresh and 1,404–1,923 → 979–1,015 ms cached. Treat these as outer waits, including automation. The map comparison above measures the page directly.

| Low phase | Intervals before / after | Minimum fps | Maximum interval ms | Median script ms over phase |
| --- | ---: | ---: | ---: | ---: |
| Standing | 836 / 836 | 60 → 60 | 16.8 → 16.8 | 377.89 → 312.89 |
| Exploration | 632 / 632 | 60 → 60 | 16.8 → 16.8 | 338.82 → 308.28 |
| Combat | 1,015 / 1,032 | 59.77 → 60 | 33.3 → 16.8 | 477.98 → 460.16 |
| Menu | 446 / 450 | 60 → 60 | 16.8 → 16.8 | 83.75 → 81.93 |

Every run cast eight spells and confirmed three hits. No phase had a 50 ms hitch. Both builds drew a median 86 calls and 248,611 triangles standing. The direct pair walked 14.21 m each and saw 84 → 88 combat updates with 33,773 → 35,219 bytes. Wall-clock runs vary with event timing and updates. Compare the deterministic traffic audits above for equivalent messages.

## Two local 200-seat exercises

The [capacity harness](../../tests/realm-capacity.mjs) used direct local WebSockets, 200 disposable accounts, mixed activity and 60 measured seconds after setup. Run the ordinary test before adding simulation tracing. The machine was on AC power. Other local work, including a source inventory during the second run, could affect elapsed results.

| Metric | Ordinary | Traced |
| --- | ---: | ---: |
| Receiver p95 / p99 / maximum gap ms | 104.7 / 109.2 / 126.7 | 104.5 / 111.5 / 118.6 |
| Crowd maximum gap ms | 117.5 | 118.1 |
| Worst tick p95 ms | 14.2 | 15.0 |
| Event-loop peak ms | 38.1 | 37.0 |
| Peak host MiB | 247 | 245 |
| Observed sampling Hz | 29.6 | 29.6 |
| Payload Mbit/s | 23.4 | 23.4 |
| Counted updates per player | 600 | 599–600 |
| Steps / host sends | 1,201 / 120,200 | 1,200 / 120,000 |
| Successful saves | 36 | 35 |
| Matching restored progress records | 200 | 200 |
| Median machine CPU, 91 samples including setup | 39% | 36% |

Both passed all six activity windows with all 200 players moving and casting. Each rejected client 201 and sustained 100% world speed. There were no skipped host sends, missed windows, unexpected disconnects or failed saves. Client and host reporting boundaries differ by up to one broadcast here. Both restored all 200 heroes and progress records. The slowest traced step took 9.3 ms including 6.6 ms on inputs. These short runs do not establish endurance.

## Competing work

Use the [same test competition](scheduling-0440.md#competing-work). Alongside a full suite, run the four Chrome journeys for regions, discovery, forks and delivery consecutively. At offsets of 5, 20, 35 and 50 seconds run 1,200 cycles on the specified host. These simulations do not include browser loading on the measured host thread. Both hosts still sent 369,814 bytes/s. The four traces in each row group share the same background suite, with different work in progress at each offset.

| Runner | Host | Second | Elapsed p95 / p99 ms | Maximum ms | Over 50 / 100 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Ordinary | Current | 5 | 25.877 / 64.763 | 203.201 | 15 / 4 |
| Ordinary | Original | 20 | 26.214 / 51.392 | 122.328 | 13 / 1 |
| Ordinary | Original | 35 | 13.194 / 33.774 | 85.992 | 5 / 0 |
| Ordinary | Current | 50 | 6.706 / 12.300 | 39.681 | 0 / 0 |
| Two files | Current | 5 | 4.237 / 6.277 | 18.094 | 0 / 0 |
| Two files | Original | 20 | 6.148 / 8.364 | 40.296 | 0 / 0 |
| Two files | Original | 35 | 5.724 / 17.289 | 66.686 | 5 / 0 |
| Two files | Current | 50 | 3.361 / 4.378 | 7.210 | 0 / 0 |

Machine utilization during seconds 15–54 was 96.5% median with ordinary scheduling and 53% with two files. The 203.2 ms cycle used 7.3 ms of thread CPU. For work alongside local play, keep using `npm run test:preview`. Contention still depends on the rest of the machine. Browser initialization changes do not prevent scheduling delays.

An earlier ordinary workload ran while the shared checkout was changing. Two new DD-097 authoring examples lacked step definitions at the time, giving 1,813 passes and two failures. The four Chrome journeys passed. CPU utilization over the same seconds was 100% median. The current host recorded 58 delays over 50 ms in 2,400 cycles, peaking at 299.0 ms with 3.4 ms of thread CPU. This run is reported separately from the fixed-source comparisons.

Both runners passed all 1,812 tests on the timed source without skips. The ordinary run took 81.6 seconds and the two-file run took 233.0 seconds. Both completed the four Chrome journeys. Additional browser checks overlapped the latter after the timed traces. The earlier failed run and the passing runs have different test counts because of parallel work in the checkout. The fixed comparison used the 0.44 build receipt from the original profile, identical source and bundle fingerprints, and the same 329 named Vaultbench scenarios verified against the first passing log.

### Camera

The [6,000-frame replay](scheduling-0440.md#work-removed) alternated the direct height function and the existing per-view sampler. Stationary median CPU in microseconds per frame was 3.023 → 0.266 in Sanctuary, 3.209 → 0.343 on the ridge, 1.411 → 0.600 at the stairs and 1.131 → 0.257 at Harrow Dell. These cases required ten terrain evaluations instead of 60,000, or twelve instead of 72,000 on the stairs. The moving control still evaluated all 60,000 samples and measured 3.466 → 3.898 µs/frame. The camera implementation did not change in this pass.

### Standing under competing work

Four runs started the first 22 sorted test files just before the two 3.5-second standing windows in Chrome Low. The order was ordinary, two files, two files, ordinary. All four jobs passed. Ordinary scheduling covered 837 intervals and two files covered 836. Each peaked at 16.8 ms. The longest callback took 4.3 ms and 2.6 ms respectively. There were no long tasks or hidden callbacks. Observed graphics calls peaked around 0.1 ms. The 1,673 competing intervals, 3,762 quiet controls and 1,672 standing intervals in the full Low routes total 7,107 across builds and conditions, with none reaching 50 ms.

## Build and verification

The [earlier local build](scheduling-0440.md#build-verification-and-limits) was verified before changes. The five new [DD-059 scenarios](../requirements/DD-059-arrival.md) failed on repeated rate reads, a non-yielding skin field, combined compilation, direct blocking output and failure to abandon a stuck clock. The device rejection test also failed before the fallback. The green checks include target restoration on compile failure, bypass on Low, byte-identical skin and sample-identical hall synthesis. No new dependencies were installed.

The repeated comparison used local 0.44.0 entry `assets/index-D0gJRMC-.js`, source `0f38368bfac5caa352a9f72562a4e16993260912f4709eefe212091f4bfbe877`, bundle `9d5d601d3daaa53665c349eb71d7f809f5b772d910f2e55e68908aadbb855e10`. It included the concurrent Meridian inlay setting at its existing value. After further edits landed in the shared checkout, a temporary copy verified both fingerprints and reproduced the original list of 329 scenarios. Later comparisons used that copy for browser play, competition and device checks. Temporary worlds and the copied runtimes are disposable. Local diagnostic logs use the ignored `test-results/arrival044-` prefix.

Chrome passed regional, discovery, forks and delivery journeys under each test runner. Chrome also passed release from the local 0.43 snapshot, reconnect, roster, trade, rifts with keyboard and touch, gamepad and controls. WebKit passed the release, regional, discovery, forks and delivery journeys. The loading checks cover fresh accounts and re-entry. No human sessions are counted.

### Combined workspace check

Separate local changes to the sign-in form and shared visual settings arrived during the comparison. The first combined run found missing visual-authoring steps. Once the definitions were available, refreshing the guide and rerunning the combined checks included all three additional scenarios. The local host and simulation remained identical. The integrated browser entry is `assets/index-nkrz2HPp.js` and the renderer is `assets/view-oCqigxAm.js`, bundle `381e34e43abb7c05e3e9b419c93aa00bc8349f6ac19e5110f5e3f06fafd005a9`. Chrome passed the combined mobile startup, tablet menus, roster and English and Czech local diagnostics. The [first entry](#repeated-entry-on-the-page-clock) comparison separates the loading change from the later integration check.

| Combined startup only | Peak gap ms | Gaps over 50.5 ms | Outer entry wait ms | Arrival fps |
| --- | ---: | ---: | ---: | ---: |
| Chrome tablet | 66.7 | 1 | 1,437 | 60 |
| Chrome desktop | 66.7 | 1 | 1,419 | 60 |
| WebKit tablet | 79 | 4 | 1,920 | 60.2 |
| WebKit desktop | 82 | 4 | 1,901 | 59.9 |

The integrated Low route entered in 849 ms by the map clock, with the same 79 initial links and 373 live buffers. Its four stops peaked at 21 ms for the first draw after receipt, ending on 475 buffers. A separate Low sign-in route reported 1,497 ms fresh and 1,527 ms cached by the outer wait. Standing, exploration, combat and menus all ran at 60 fps with 16.8 ms maxima.

The previous, timed and integrated builds each contained 17 JavaScript assets in the assets directory. Summing individual gzip level six sizes gave 1,043,778 / 1,044,158 / 1,044,367 bytes. The loading changes added about 380 compressed bytes to the first comparison. These are build sizes, distinct from actual downloaded bytes and ongoing world traffic. The existing Vite chunk-size warning remains.

A separate three-pair Low sign-in check recorded the last loading-cover transition on the page clock as well as the original test wait. Each pair used a new browser and a second page with its HTTP cache retained, reversing order on pair two. The 1,527 ms cached outer wait did not recur. Selector polling inflated the apparent cached improvement.

| Chrome Low, median of three | Previous page clock | Combined page clock | Previous outer wait | Combined outer wait |
| --- | ---: | ---: | ---: | ---: |
| Fresh sign-in | 1,176 ms | 965 ms | 1,601 ms | 1,398 ms |
| Cached re-entry | 948 ms | 913 ms | 1,432 ms | 996 ms |

All six pairs of sign-ins used an 822 × 494 drawing buffer. The reported resource transfer totals were 12,549,309 → 12,551,024 bytes fresh and 3,645 → 3,945 bytes cached. This includes the concurrent form changes. The additional page-side registration checks on the combined build recorded 1,212 / 1,239 ms on Chrome tablet / desktop and 1,418 / 1,374 ms on WebKit. All four ended with normal audio state and the same link counts. The desktop WebKit outer wait of 1,901 ms above came from a separate run. It is not a reliable estimate of a player's delay.

The first integrated suite reached the new visual catalogue link while its target was still being written. After the guide appeared, all **1,818 tests passed** in 74.2 seconds with zero skips, including **332 executable scenarios**. The combined source fingerprint is `1854d7f1b09fbffebecf642d3d2c4d192326df75099b61afc2de5c06caa92f10`. The updated test source did not change the measured production bundle. The [source map](../guide/source-map.md), import audit, Vaultbench, localization, package notices and Android version checks passed. The audit reached 472 browser and 141 host source entries with 110 shared and 105 in the simulation. No unresolved entries or import cycles were reported. Android remains 0.44.0, build 4400.

### Remaining checks

Confirm the first audible note, playback after backgrounding, mute during entry, speaker and headset routing, first draw, portrait and first turn on physical iOS Safari and Android WebView. A browser can choose a different context sample rate from the hardware. A cold browser profile can reuse a warm graphics driver. Native device initialization, texture transfer and driver calls can still pause a frame. The controlled work here does not establish smoothness on a thermally limited handset, over a WAN or during an endurance run.

Only existing equipment and local tools were used. No new dependencies, paid services, remote tests, CI runs, pushes, hosting changes, store submissions or signed builds. The local preview remains at 200 seats.
