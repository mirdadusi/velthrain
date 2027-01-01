---
type: note
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Lost waymarks · 0.44.0

[DD-096](../requirements/DD-096-discoveries.md) · [Design and local storage](../design/discoveries.md) · [Site catalogue](../../src/world/discoveries.js)

## Try it in English

1. In the Vale enter The Wold of Lanterns through a ward gate. Open **Map → Province → Lost waymarks** and choose **Broken Watch** in the northwest, near Foxden. Use the radar on touch or M on desktop. The list shows straight-line distances. The walking guide follows accessible ground.
2. Look for the broken watchtower, its bell and the pale star on the ground. Walk within 8 m of the star. The guide stops within 5 m. Check the arrival notice, then open the book or press J and choose **Village Oaths → Lost waymarks → Vale**. Read the story and check the Pathfinder honour.
3. Return, reload and change language. Check the same entry appears once and the other three stories remain hidden. Try a site in each mainland province for Wayfarer and all 32 for Cartographer. The islands have no waymarks. Check tower visibility from another angle and tell us if a turn, marker or story is hard to read.

## Zkouška v češtině

1. V zemi Vale projdi branou čtvrti do oblasti The Wold of Lanterns. Klepni na radar nebo stiskni M. Vyber **Mapa → Celá oblast → Ztracená znamení → Zbořená hláska**. Najdeš ji na severozápadě poblíž Foxdenu. Vzdálenost je vzdušnou čarou.
2. U hlásky se zvonem hledej na zemi světlou hvězdu. Přibliž se na 8 m. Průvodce se zastaví do 5 m. Po oznámení otevři knihu nebo stiskni J. V nabídce **Vesnické přísahy → Ztracená znamení → Vale** si přečti příběh a ověř vyznamenání Průzkumník.
3. Vrať se, obnov stránku a změň jazyk. Příběh má být v deníku jednou, ostatní tři zůstanou skryté. Za objev v každé pevninské zemi získáš vyznamenání Poutník, za všech 32 míst Kartograf. Na ostrovech znamení nejsou. Napiš nám, pokud je hvězda, cesta nebo text špatně vidět.

All heroes in one browser profile on the same origin share these cosmetic entries. They never enter a save or a realm account. If storage is blocked, they last until reload. Clearing site data removes them.

Zápisy sdílejí všichni hrdinové ve stejném profilu prohlížeče na stejné adrese hry. Nejsou součástí uložené hry ani účtu. Při zablokovaném úložišti zůstanou jen do obnovení stránky. Vymazáním dat webu o ně přijdeš.

## Local checks

The [first route example](../../tests/discovery-steps.js) found zero of four Vale routes. The [runtime regression](../../tests/discoveries.test.js) also failed on the missing guide and missing scenery. After implementation all three DD-096 examples and 19 focused checks passed. The journal filters malformed IDs, merges earlier visits, ignores dead heroes and keeps a blocked store usable in memory. Visits changed no saved world data.

| Automated check | Result |
| --- | --- |
| Nearest outer village to each pin and back | 32 of 32 outward and 32 of 32 return walks without guide retry. Outward travel took 134.7–402.4 s at 100 ms simulation steps with collision and no combat |
| Story, achievement and language data | 32 unique names and 32 distinct stories per language. Three honours at the first site, eighth distinct province and final site |
| Four scenery groups per mainland, none per island | At most one nearby group visible, five meshes and 440 triangles. All private geometries released with the province |
| Geometry storage across four sites | Up to 94,392 bytes of vertex attributes and indices per province. Excludes shared assets, scene objects, driver copies and GPU memory |

The [geography survey](../../tests/world-scale-profile.mjs) counted 556 potential locations with the new hunt positions and discoveries. Of 118,560 mainland cell centres, 16,843 (14.21%) were farther than 500 m from a destination, down from [24,958](world-scale-0430.md#where-the-gaps-are). None were beyond 1 km. The largest sampled distance was 852 m in Dhoram. The island maximum remained 382 m. These are straight-line samples of geographic coverage, with dormant locations included.

The initial Chrome capture showed the upper watchtower cut off on a southern approach. A placement regression now keeps it beside the chart pin. On the local candidate with entry chunk `index-CWfSMah8.js`, [two disposable browser profiles](../../tests/discovery-browser.mjs) passed. Both started 20 m south of Broken Watch with empty records, selected the guide, received the HUD notice, read one story, checked unchanged gold, XP and kills, switched languages and resumed without a second notice. English used desktop controls at 1340 × 820. Czech used emulated touch at 844 × 390 plus a 390 × 844 journal check. The brief touch notice can overlap part of the ground star. The tower stays visible beside it.

These are local simulations and a staged Chrome walk. Physical phones, prolonged heat, human navigation and visual review of all 32 approaches remain open.

```sh
node --test --test-name-pattern=DD-096 tests/behaviour.test.js
node --test --test-concurrency=1 tests/discoveries.test.js tests/march-art.test.js tests/languages.test.js tests/journey-locale.test.js tests/regional-guide.test.js
node tests/world-scale-profile.mjs
CAPTURE=1 node tests/discovery-browser.mjs
```

The browser check uses an existing local build and a temporary loopback port. Captures stay in `test-results/`.
