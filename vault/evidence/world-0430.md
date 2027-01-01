---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Regional hunts, guardians and road patrols · 0.43.0

29 December 2026 · **Local evaluation only** · [Open the preview on this Mac](http://127.0.0.1:4430/) · [English route](#tester-route) · [Český postup](#český-postup)

Started with the [deployed 0.42.0 game](world-0420.md#hosted-update) at `dbd4e6d`, its notes at `eba2117` and Android alignment at `7e270e2`. The independent Alpha 4200 status update at `b884343` stands. The [world test strategy](../guide/world-testing.md#regional-encounters) separates these programmatic checks from human feedback. No changes to the hosted game, the previous preview on 4400, store builds, accounts or the 200-seat limit.

The [performance follow-up](performance-0430.md) supersedes the initial build and traffic figures for the current preview. The initial evaluation below remains the comparison point. See [travel times from both gates](world-scale-0430.md#can-a-traveller-reach-the-hunt) for the nine scheduled hunts.

## What changed

The [ordinary survey](monster-coverage.md) counted fixed homes and staged events. The [boss inventory](boss-coverage.md) found 41 encounters, including three scheduled Vale hunts. The [0.42 breakdown](world-0420.md#coverage-by-area) had no timed hunt on the other nine lands and no boss in the twenty rear chambers. Keep those historic counts intact. The following table counts **places** added to that inventory. A repeated time or level adds no new place.

| Land | First regional opening and level | Rear guardian levels | Patrol pairs on central road + circuit |
| --- | --- | --- | --- |
| Vale | Original three hunts unchanged | 5, 10 | 4 + 8 |
| Eirn | Day 1, 12:00 · 17 | 15, 20 | 4 + 0 |
| Lethra | Day 1, 20:00 · 67 | 65, 70 | 4 + 8 |
| Orsava | Day 2, 04:00 · 27 | 25, 30 | 4 + 8 |
| Avara | Day 2, 12:00 · 77 | 75, 80 | 4 + 8 |
| Norrveil | Day 2, 20:00 · 37 | 35, 40 | 4 + 8 |
| Mireth | Day 3, 04:00 · 87 | 85, 90 | 4 + 8 |
| Selka | Day 3, 12:00 · 47 | 45, 50 | 4 + 8 |
| Othrys | Day 3, 20:00 · 97 | 95, 100 | 4 + 0 |
| Dhoram | Day 4, 04:00 · 57 | 55, 60 | 4 + 8 |

- **Nine timed sites.** [DD-092](../requirements/DD-092-regional-hunts.md) and [the calendar](../design/regional-hunts.md#calendar) interleave low and high bands. One four-minute window at a time, one opportunity per land in 36 minutes. Advance three places in the local ten-level band on each return. All 90 levels from 11 to 100 appear once in six simulated hours. The three persistent Vale hunts, their scrolls, campaign bosses and story triggers keep their own rules. World time can skip opportunities. A win stays claimed through a reload or a new journey.
- **Twenty optional guardians.** [DD-093](../requirements/DD-093-tombs.md) and [the rear chamber](../design/necropolis.md#guardian-of-the-rear-tomb) put an encounter every five levels. Five distinct defeats hold the pack down while a living visitor stays. The first three camps are unchanged. Victory gives 35 seconds to leave. New seals count after 180 seconds in solo or invitation play, 720 seconds in public. Both new boss types use full base Warden health. Their two flanks arrive at 55% health and give no separate XP, quest progress, loot or Spoil.
- **104 moving pairs.** [DD-094](../requirements/DD-094-road-patrols.md) and [the trail plan](../design/road-patrols.md) add 208 possible melee opponents alongside the original 412 five-member packs. Each pair walks a 14 m leg and back over 20 seconds. They wake at 36 m, remain through 48 m and can return after 35 seconds with the post clear by more than 9 m. Existing Vale posts keep their midnight rule. Path selection leaves the trading centreline clear.
- **English and Czech guidance.** [DD-095](../requirements/DD-095-regional-guide.md) and [the journal design](../design/regional-guide.md) link the calendar, atlas and local walk. A remote plan needs no terrain or live enemy. A countdown uses host time online and pauses with the solo menu.

## From failing examples to verification

| First failing observation | Correction and repeatable check |
| --- | --- |
| No Eirn boss at the noon boundary. Three initial examples stopped before expiry or payout. | [Advance the simulation](../../tests/regional-hunts.test.js) through 90 consecutive windows in **each** of solo and public play, including the last instant before a switch. Check exact wake, block and retention radii, offline skips, death and expiry. |
| A new owner could share a Vale combat ID, a regional suit was missing and a damaged checkpoint let an Eirn archer resume in the Vale. | [Six DD-092 scenarios](../../tests/regional-steps.js) cover the appointment, expiry, victory, identity collision, shared costume and misplaced archer. Reject ambiguous identities. Remove a misplaced flank with its arrow and keep the valid sibling. |
| No Warden after the fifth seal. The Wax Sepulchre refilled five defenders during a slow attempt. Public state could include another crypt. | [Tomb scenarios](../../tests/tomb-steps.js) and [20-room sweep](../../tests/tombs.test.js) cover blocking, partial saves, delayed kills, defeat, cooldown, abandonment, projectiles, malformed records and two public formats. Legacy pack timers earn no seals. |
| Harrow Dell produced zero of two scouts and no contact on the trail. | [Patrol examples](../../tests/road-patrol-steps.js) and [all 104 approaches](../../tests/road-patrols.test.js) check both endpoints, walking, pulling, trading, public credit and recovery. |
| The journal had no regional countdown, crypt status or patrol guide. A new disclosure also made the old browser selector ambiguous. | [Map checks](../../tests/regional-guide.test.js) follow all 113 new routes from both gates, verify 20 progress displays and advance an open online panel. The [older hunt journey](../../tests/hunting-browser.mjs) now selects the odds table explicitly. |

The nearest regional home was **156.5 m** from a trade segment. Every patrol home was **30.000–32.155 m** away. Minimum patrol clearances were 152.06 m to a gate, 155.55 m to a court rim and 157.88 m to a camp. A 22 m chase and 3.2 m sweep still leave the middle 7 m of the road clear. In the [opening-spell audit](../../tests/monster-coverage.test.js), 3 of 208 patrol members were vulnerable to one basic opener and 5 to a geared opener, all at levels 1–2. The two samples overlap.

## Combat and recovery

| Scripted encounter | Solo | Three public mages |
| --- | --- | --- |
| First circuit, all nine full-health regional bosses | 9.75–13.50 s | 6.95–9.10 s |
| Twenty full rear packs and their guardians, starting 18 m from the formation | 15.00–19.30 s | 10.95–13.65 s |

All **58** runs finished. The scripts staged positions, clock, matching level, equipment and five potions. Regional fighters used weapon 7 and armour 6. Tomb fighters used tiers 2, 3 or 5 with offensive runes and mastery choices. They selected spells, jumps, movement and healing every 50 ms. These are combat times for those builds. They exclude finding a party, travelling and learning. The 90-window sweep checks eligibility and level, with full fights only on the first circuit. High equipment and automatic dodging can make these times optimistic.

[Four registered loopback accounts](../../tests/regional-network.test.js) used plain and packed public streams. Stage level 67, Lethra and the clock on a stopped disposable host. Three real socket clients dealt damage. A fourth stayed 300 m away. Stage the boss at one HP to isolate the final ward, then restart. Two fresh hits could not finish. The third did. Earlier damage credit survived. The witness saw the calendar close without a local boss or reward. Restart again and compare identity, XP, gold, kills and scrolls. No duplicate payment. Public ward touches expire after 12 seconds and must be renewed after reconnect. The [ward](../design/raid-parties.md#strike-order) and the [payout ledger](../design/grouped-loot.md) have different lifetimes.

The [upgrade drill](../../tests/recovery-drill.test.js) passed **10/10** isolated baselines from 0.35.0 through 0.42.0. For the direct 0.42.0 drill, rollback before admission took 731 ms, backup 273 ms, staging 535 ms and restart 820 ms. Times vary with local load. [Switching the browser](../../tests/release-browser.mjs) on one loopback origin in Chrome and WebKit preserved the equipped level 20 solo mage through 0.42 → 0.43 → 0.42 → 0.43, including the worker cache and dashboard. Roll back with the paired 0.42 program and pre-admission snapshot. Reconcile later accepted writes first. Loading 0.43 combat records into a 0.42 host is unsupported.

## Local cost and limits

Two separate in-memory exercises placed 200 visitors beside all 104 patrols, then 200 visitors across 20 active chambers. Each saw the local pair or the local guardian. When the visitors left, the encounters retired. These exercises bypassed sockets, rendering and admission.

A separate one-off Node 26.15.1 comparison used the 0.42 and 0.43 simulations, [road projections](../../tests/road-patrols.test.js) and [realm encoder](../../src/server/realm-stream.js). Place one idle visitor at the closest trade-road point for each patrol and repeat the first 96, alternating packed and plain clients. Warm up 20 simulated seconds. Alternate version order, perform two 50 ms steps and encode all 200 views per sample. All 208 scouts appeared in 0.43. No road visitor took damage or attracted a target.

| Quieter repeat, 600 samples per build | 0.42.0 | 0.43.0 |
| --- | ---: | ---: |
| Median elapsed per update | 2.69 ms | 4.13 ms |
| 95th percentile | 4.49 ms | 5.95 ms |
| 99th percentile | 5.92 ms | 8.66 ms |
| Updates over 50 ms | 0 | 0 |
| Encoded JSON bytes per simulated second | 639,487 | 836,135 |

All patrols active increased encoded traffic **30.8%**. Under concurrent test load, a longer 1,200-sample pass saw 9 versus 31 updates above 50 ms and p99 of 34.19 versus 133.44 ms. The quieter repeat cannot rule out stalls. Neither series measures hosted bandwidth, phone heat or available service allowance. Keep the 200-seat limit. Check real frame pacing and service headroom before any release decision.

The standard `npm run profile:realm` exercised **1,000 synthetic mages** in memory. Two simulation steps and projection to all recipients averaged 20.40 ms with p95 27.22 ms. This separate benchmark uses its own travel pattern. It opens no sockets and changes no admission limit.

### Local rendering

Chrome 159.0.8154.113 with ANGLE Metal on an Apple M2 Pro loaded the same 0.42 solo save at (74509, −108) beside Harrow Dell in each production bundle. The one-off comparison used the [frame profiler's WebGL counters](../../tests/frame-profile.mjs), a 1097 × 659 touch viewport, fixed quality 0.75, an 822 × 494 drawing buffer and a six-second warmup. Over the next 22 seconds the earlier build had zero scouts and the candidate had two. The stationary mage retained 120 HP. Both ran at 60 fps with no interval over 50 ms. Mean calls per frame rose from 28 to 31 and mean triangles from 81,148 to 104,543. This measures one full patrol cycle from the road.

The initial `npm run profile:frames -- tablet` and `-- mac` runs spanned a large discontinuity in the machine clock. They included active intervals as long as 500 ms and 316.7 ms respectively. Repeated sequentially in 26 and 25 wall seconds, both reported 60 fps and p95 ≤ 16.8 ms during arrival, standing, turning and casting, and straight movement. Loading still had gaps up to 249.9 ms and 200.1 ms. These are desktop viewport tests on one machine. Real tablet heat, memory pressure, touch responsiveness and sustained performance remain open.

## Build and verification

- The initial frozen production game used Node 26.15.1 and entry `assets/index-BCf-tLg6.js`. [The release check](../design/release-checks.md) covers source fingerprint `1e3583f011662b58f6083a192526c223d625a78ff9f52d4268d89cdd2c12f9cc` and bundle `1e5819cfc8cc629b5697a00db6a173f1cd924f88f092e637f22acb42a0d90b37`. The last browser assertion change prompted another freeze. The bundle digest was identical. Vite still warns about the 715.01 kB view chunk, 293.83 kB gzip.
- Reviewed the [source map](../guide/source-map.md) after `npm run guide:write`. The guide check covered 951 entries. Vault and translation checks passed. All **294** BDD examples passed, including 13 new scenarios for DD-092 through DD-095. The full `npm test` run passed **1,744** tests with zero skipped. It includes the examples. Count upgrade and browser runs separately.
- **26 focused browser runs.** Chrome and the cached Playwright WebKit 2336 each passed regional, release switch, hunting, districts, march, practice map, accessibility, diagnostics and languages. Chrome also passed world atlas, continents, mobile startup, hunts, quests, ring, open combat and monster rendering. This selection runs the individual journeys against loopback hosts. Some older journeys use a development server. The [language check](../../tests/languages-browser.mjs) initially expected an older Cinder Ring heading. Verified the Czech text in the 0.42 source, corrected the exact assertion and checked the new regional heading in both engines.
- [Regional browser checks](../../tests/regional-browser.mjs) used fresh English desktop (1340 × 820) and Czech touch profiles (844 × 390, plus 390 × 844 for the journal). They opened all nine times, visited the Eirn atlas and reloaded. Staged saves then exercised the last walk from 36 m, the same boss ID after reload, Harrow Dell, and a real Nova against a weakened fifth defender in Catacombs of the Axis. The level 100 guardian appeared. Full-health combat is measured separately above.
- Android source alignment passed at **0.43.0 (4300)** after `node mobile/android/version.mjs --write`. The optional mobile archive check failed because the local debug APK and iOS simulator ZIP both contain 0.31.0 (3100), versus Android source 4300 and iOS source 3200. The web-only check selected zero archives. No native build, signed package, upload, hosted test, remote CI or endurance run. Existing mobile files in the build directory were left intact.

## Tester route

The [preview](http://127.0.0.1:4430/) runs only on the development Mac. Check **Game 0.43.0** and revision **DZ-Bi-T9** in Settings. Use a fresh browser profile or a disposable local account. This origin has its own solo storage. Keep your usual save, browser data and Alpha installation intact. A tablet opening its own loopback address cannot reach this Mac.

1. **Plan from Sanctuary.** Start solo. Press **H** or tap the clock. Scroll below the three Vale hunts to **Regional hunt → Nine lands · Times and trails**. Look for Eirn, Mire Queen, level 17 at noon on day one. Open the world atlas, find Eirn and return. Reload. Check the same mage, gear and scroll count. The solo clock pauses in menus. Rest can skip a window.
2. **Walk past a patrol.** Press **M** or tap the minimap. Choose **Lantern Ward** and follow the guide to Rookhaven. Use **T** or tap **Enter** at the sign. North of Mara take the arch to **The Wold of Lanterns**. Stay in the middle of the trading road at the first pink turn. Watch the pair approach and turn back. Now choose **Road patrols → Harrow Dell** on the map. The guide takes you into danger. Leave the fork, return to the road and check that pursuit stops. Also try Lantern Court 60 m south of the west gate.
3. **Wake a level 5 guardian.** Return to Lantern Ward. From Mara walk north, pass the arch by 22 m and enter **The Wax Sepulchre**. Follow **Inner tomb** on the map. Check **Seals broken** after each of five kills, including the two peaceful fighters. Reload halfway. Stay within 18 m of the marker and more than 5 m from the guardian's post just south of the sarcophagus. Compare leaving the area with finishing the fight. When the last living visitor leaves the 48 m radius the seals reset. After a victory check the return timer.
4. **Try the timed fight with a suitably equipped mage.** Use the clock to pick a future slot before travelling. From the Wold choose **Passes and ferries → Eirn · Lantern Sound**. Confirm boarding at the pier. On Saltwind Strand use **Regional hunt** for the last southern fork toward Old Pearl Road. All nine walks from the western gate take longer than one window. Start early or use the eastern ward gate, about 64–109 seconds from the guide stop before combat. The guide stops about 16 m short. Check the closing countdown, reload a wounded fight and let a window expire. On a later win, look for one payment and no surviving guards or arrows.
5. **Compare public play.** Use three independent test accounts on the same local realm. Two living attackers should stop at the last 40%. Bring the third within 25 m. All three must keep hitting within each 12-second window. Have one reconnect and strike again. Record who dealt damage, survived, received credit and could see the fight. In solo and invitation play the three-attacker minimum does not apply.

For a later physical retest, use an authorized 0.43 build on a Redmi Pad SE, iPad and desktop at normal settings. Compare the same approach in both orientations, including the walk back, app resume and the [one-minute frame test](../guide/frame-time.md#measure-one-minute-on-a-tablet). Record build, device, place, mode, level, party size, wait, difficulty, any late appearances and the slowest frames. Keep identifying details, passwords, keys and diagnostic files private.

## Český postup

[Místní náhled](http://127.0.0.1:4430/) funguje jen na vývojovém Macu. V nastavení ověř verzi hry **0.43.0** a revizi **DZ-Bi-T9**. Použij nový profil prohlížeče nebo dočasný místní účet. Běžnou uloženou hru ani data aplikace nemaž. Náhled má vlastní úložiště. Na tabletu tato adresa odkazuje na samotný tablet.

1. **Plán lovu.** V Sanctuary začni sólo. Stiskni **H** nebo klepni na hodiny. Pod třemi lovy ve Vale rozbal **Lov v regionech → Devět zemí · Časy a stezky**. První den v poledne se v Eirnu objeví Mire Queen na 17. úrovni. Otevři **Atlas světa**, vyber Eirn a vrať se. Po načtení zkontroluj postavu, výbavu a počet svitků. V nabídce se čas při sólové hře zastaví. Odpočinkem lze lov přeskočit.
2. **Hlídka u cesty.** Stiskni **M** nebo klepni na minimapu. Vyber **Lantern Ward** a dojdi do Rookhavenu. U ukazatele stiskni **T** nebo klepni na vstup. Severně od Mary projdi obloukem do **The Wold of Lanterns**. U první růžové odbočky zůstaň uprostřed obchodní cesty. Sleduj, jak se přízrak a rytíř otočí. Potom na mapě vyber **Hlídky u cest → Harrow Dell**. Na stezce počítej s útokem. Vrať se na silnici a ověř, že tě přestanou pronásledovat. Vyzkoušej také Lantern Court 60 m jižně od západní brány.
3. **Strážce na 5. úrovni.** V Lantern Ward jdi od Mary na sever ještě 22 m za oblouk a vstup do **The Wax Sepulchre**. Na mapě vyber **Vnitřní hrobka**. U pěti nepřátel včetně dvou mírumilovných sleduj údaj **Prolomené pečeti**. V půlce hru znovu načti. Stůj do 18 m od značky a dál než 5 m od místa strážce jižně od sarkofágu. Když v okruhu 48 m nezůstane nikdo naživu, pečeti se obnoví. Po vítězství zkontroluj odpočet.
4. **Lov na čas.** S vybavenou postavou si před cestou vyber budoucí termín. V The Wold of Lanterns zvol **Průsmyky a přívozy → Eirn · Lantern Sound**. U mola potvrď plavbu. V Saltwind Strand vyber na mapě **Lov v regionech**. Poslední jižní odbočka vede k Old Pearl Road. Od západní brány trvá cesta ve všech devíti zemích déle než čtyřminutový lov. Vyraz s předstihem nebo začni u východní brány. Odtud trvá cesta bez boje přibližně 64 až 109 sekund. Průvodce se zastaví asi 16 m před cílem. Zkontroluj odpočet, načti rozehraný boj a nech čas vypršet. Po dalším vítězství ověř, že odměnu dostaneš jen jednou a nezůstanou tu posily ani šípy.
5. **Veřejný svět.** Na stejném místním serveru vyzkoušej tři samostatné účty. Dva útočníci se zastaví na 40 % života bosse. Všichni tři musí být naživu, do 25 m od něj a každý musí zasáhnout během posledních 12 sekund. Po opětovném připojení je nutný nový zásah. V sólové hře a ve skupině na pozvánku tato podmínka neplatí.

Při pozdějším testu na Redmi Pad SE, iPadu a počítači ověř stejnou trasu s běžným nastavením. Na tabletu otoč obrazovku a vrať se do hry po uspání. Poznamenej si verzi, zařízení, místo, úroveň, režim, počet hráčů, dobu čekání, obtížnost a případné zadrhávání. Hesla, klíče a soukromé diagnostické soubory si nech u sebe.
