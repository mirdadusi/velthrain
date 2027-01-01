---
type: note
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Lost waymarks and regional clearings · 0.44.0

The [WebKit follow-up](webkit-0440.md) records the current local bundle. The [host optimization](timing-0440.md) preceded it. The verification below records the original evaluation.

29 December 2026 · [Open 0.44.0 locally](http://127.0.0.1:4440/) · [Compare 0.43.0](http://127.0.0.1:4430/) · [Performance](performance-0440.md) · [Český postup](#český-postup)

This milestone started from the [optimized 0.43.0 preview](performance-0430.md), entry `DZ-Bi-T9`. Each listener has its own data and 200 seats. Changing ports also changes the browser origin. A fresh solo slot on another port is expected. Use disposable profiles in the version-switch drill. The hosted game, Alpha 4200, store feedback, existing accounts and the preview on port 4400 are outside this work.

## Tester route

1. **Find a hunt.** Press H or tap the clock. Expand **Nine lands · Times and trails**. Compare west and east for Eirn's first opening at noon. Start early if coming from an outer village. From either gate choose **Regional hunt** on the central road map. The guide stops 16 m from the clearing. Wait for the opening, stay more than 5 m from the marker and keep someone within 32 m to start. The last living visitor leaving 48 m abandons the attempt. The four-minute window closes during combat. Each site has one victory every 36 minutes. On the public realm arrange for three living mages to strike nearby within the last twelve seconds. Record time to meet and to defeat the boss separately. The [nine approaches](hunts-0440.md) include all levels and an older save.
2. **Follow a road.** In the Vale walk from Briarwatch towards Millcross. Compare the next turn and distance with the damaged cart, crossed blades and cairn. Follow a side trail once and stay in the middle of the trading road on a second pass. The patrol showing on the map may be waiting to return. Open PvP still applies. Try cancelling the walk, reversing direction and switching between portrait and landscape. Use the [fork route](forks-0440.md#tester-route) for a shorter check near Harrow Dell.
3. **Record a story.** Choose **Map → Province → Lost waymarks → Broken Watch**. Walk within 8 m of the star. Press J or tap **Quests**, expand **Lost waymarks** and open Vale. Read the story. Reload and change language. Check the same entry appears once. Each mainland province has four sites. Eirn and Othrys have none. The three honours recognise a first visit, visiting all eight mainland provinces and finding all 32 sites. [Journal details](discoveries-0440.md) are shared among heroes on this browser origin. They do not award items or XP. If storage is blocked, entries last until reload.
4. **Compare delivery.** Use two isolated public accounts, cross a room boundary and reconnect. Check the same actors, remaining time and spell controls. In Settings record game version, revision, quality and longest gap. Keep private diagnostics out of Git. Separate observations on hardware from desktop emulation.

## Český postup

1. **Lov.** Stiskni H nebo klepni na hodiny. Rozbal **Devět zemí · Časy a stezky**. Porovnej dobu chůze od obou bran. V Eirnu začíná první lov v poledne. Na mapě hlavní cesty zvol **Lov v regionech**. Průvodce tě zastaví 16 m od mýtiny. Při zahájení musí být alespoň jeden živý hráč do 32 m od značky a všichni dál než 5 m. Lov skončí po čtyřech minutách i uprostřed boje. Ve veřejném světě musí během posledních dvanácti sekund zasáhnout tři živí hráči poblíž bosse. Zapiš zvlášť čas na setkání a na boj. Ze vzdálené vesnice vyraz s předstihem.
2. **Odbočky.** Vydej se z Briarwatch do Millcross. Sleduj jméno odbočky, zbývající metry a stopy. Hledej rozbitý vůz, zkřížené čepele a mohylu. Jednou odboč, podruhé zůstaň uprostřed obchodní cesty. Hlídka na ni nedosáhne. Pravidla PvP platí dál. Zkus cestu přerušit, otočit se a změnit orientaci obrazovky. [Podrobný postup](forks-0440.md#český-postup)
3. **Ztracená znamení.** Zvol **Mapa → Celá oblast → Ztracená znamení → Zbořená hláska**. Přibliž se do 8 m od hvězdy. Stiskni J nebo otevři knihu úkolů. Ve **Ztracených znameních** rozbal Vale. Po obnovení stránky a změně jazyka zkontroluj, že je příběh v deníku právě jednou. Hrdinové ve stejném prohlížeči na stejné adrese zápisy sdílejí. Pokud je úložiště zablokované, zůstávají jen do obnovení stránky. [Další místa a vyznamenání](discoveries-0440.md#zkouška-v-češtině)
4. **Připojení.** Na zkušebním účtu změň místnost, znovu se připoj a porovnej soupeře, čas a dostupnost kouzel. V nastavení zkontroluj verzi, revizi a výkon. Uveď zařízení, orientaci displeje a případné prodlevy. Nezveřejňuj soukromé údaje ani hesla.

## Decisions and measured limits

- [DD-092](../requirements/DD-092-regional-hunts.md) and [DD-095](../requirements/DD-095-regional-guide.md) keep the same nine slots and campaign rules. Eighteen simulated gate walks took 138.5–163.4 seconds. At least 76.6 seconds remained if starting at opening. The 56 eligible outer villages still need 245.1–710.1 seconds to reach the guide stop. A reminder helps a traveller leave earlier. It cannot reserve the fight. The [staged combat and compatibility checks](hunts-0440.md#combat-and-clearance) do not predict how long it takes people to form a party.
- [DD-094](../requirements/DD-094-road-patrols.md) gives 192 outer and 40 central junctions a sign. Choices appear every 302–647 m on outer legs, while the actual patrol forks remain 1,426–2,242 m apart. At each of the 232 junctions both scripted choices worked and the 7 m trading strip remained clear. No extra patrols, camp members, collisions or loot. Human choice and comfort on long roads remain open.
- [DD-096](../requirements/DD-096-discoveries.md) adds four stories per mainland province. All 32 outward and 32 return guide walks worked. There are now 556 potential locations. On the same 118,560 mainland samples as [0.43](world-scale-0430.md), points farther than 500 m from the nearest location fell from 24,958 to 16,843 (21.05% → 14.21%). Those beyond 1 km fell from 1,804 to zero. The largest sampled distance fell from 1,381 to 852 m. Straight-line proximity does not guarantee a direct path or a living opponent. Island distances, all 238,476 tested terrain cells and all 772 prior gate routes match the reference.
- [DD-008](../requirements/DD-008-delivery.md) and [DD-006](../requirements/DD-006-capacity.md) cover battle delivery, scheduled work and receiver checks. See [measurements and limitations](performance-0440.md) for the controlled comparisons.

## Rehearsal and rollback

Use the paired 0.43 program and pre-admission world snapshot for rollback. Reconcile any subsequent accepted writes before switching hosts. Do not feed new active clearing encounters to an older loader. [The upgrade exercise](../../tests/regional-upgrade.mjs) uses the actual older writer. An active old hunt stays at its original fork until victory, abandonment or expiry. The next attempt uses the clearing. There is no second award on reconnect or restart. The browser-only journal does not migrate across ports or devices.

## Verification

- **Specification and code.** The Vaultbench examples and focused regressions initially exposed missing clearings and travel guidance, missing junction information, zero discovery routes, repeated battle fields and incomplete handling of partial clocks in the load driver. The passing suite includes [regional hunts](hunts-0440.md), [road signs](forks-0440.md), [waymarks](discoveries-0440.md) and [battle delivery](performance-0440.md#battle-traffic). The source map covers 974 entries. Guide, Vaultbench and English/Czech checks passed. All 1,791 automated tests passed with zero skipped, including 314 executable Gherkin examples.
- **Recovery.** Eleven separate failed-upgrade, rollback and crash drills passed, including the local 0.43 snapshot. That drill measured 676 ms to roll back before admission, 242 ms for backup, 471 ms to stage and 705 ms to restart. Another 27 active-encounter cases covered every combination of the nine sites and three modes. The [200-account run](performance-0440.md#local-realm) restored every hero and progress record.
- **Browser journeys.** Twenty-one passed on the final bundle. Chrome 159 and WebKit 2336 each ran the regional, discovery, fork, release switch, world atlas, continents, march, delayed delivery and diagnostics journeys. Chrome also tested automatic return after connection loss, roster and trade. Both engines used fresh English desktop and Czech touch profiles for the three new routes. Tests covered saved hunts, retiring the fork, a guided walk, arrival, reload, language switch and safe passage. The worker update preserved a level 20 solo hero through 0.43 → 0.44 → 0.43 → 0.44. The earlier art captures in the individual reports predate the final browser runs.
- **Build.** Node 26.15.1, game 0.44.0, entry `assets/index-MJXEQ_19.js`, source fingerprint `6fe08d4b2f9a1d9bbaa91d17cf9b1ff8b89b3202cb3ad250794e081837dac052`, bundle digest `9e9f5fc349219a68fadc2c25dad25136726a3ea33adfc15aa7a8b7bad58629be`. The served entry matched the frozen file. A late guidance correction cancelled an obsolete walk when an old fight ended and clarified the nearby hint. This entry supersedes the earlier candidate. Vite still warns about the 720.33 kB view chunk (296.03 kB gzip, previously 715.01 and 293.83 kB).
- **Channels.** Both local previews have 200 seats. Android source alignment is 0.44.0 (4400). No signed packages, native build, mobile distribution, CI, remote tests, deployment or additional cost. Existing Alpha 4200 and the iOS wrapper remain separate. Use the paired local snapshot for comparisons and keep 0.44.0 local for evaluation.

These results come from automated local accounts, simulations and desktop browsers. Physical phone and tablet checks remain open, particularly heat, small-screen readability and the short arrival notice that can overlap the ground star. Test party assembly, the feel of long journeys, colour recognition, recovery under real network conditions and sustained load before deciding on a release. Record invited players' observations separately.

### Repeat the recovery and browser checks

Use a trusted local 0.43.0 directory with its matching production bundle and dependencies as `OLD`. Run the following in the 0.44.0 tree after the [local build and checks](../workflow.md). For WebKit repeat the first nine journeys with `WEBKIT_BIN` set to the installed Playwright WebKit launcher. No external URL is needed.

```sh
npm run guide:check
npm run check:vault
npm run check:i18n
npm run test:bdd
npm test
VELTHRAIN_PREVIEW_BASELINE="$OLD" npm run test:upgrade
node tests/regional-upgrade.mjs "$OLD"
for journey in regional discovery forks world-atlas continents march delivery diagnostics
do
  CAPTURE=1 node "tests/$journey-browser.mjs"
done
CAPTURE=1 node tests/release-browser.mjs "$OLD"
for journey in reconnect roster trade
do
  CAPTURE=1 node "tests/$journey-browser.mjs"
done
npm run release:check
node mobile/android/version.mjs
```
