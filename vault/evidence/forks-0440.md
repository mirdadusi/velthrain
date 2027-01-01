---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Trail signs · local visual checks

[DD-094](../requirements/DD-094-road-patrols.md) · [Design](../design/road-patrols.md) · [Editing controls](../guide/visual-worlds.md#local-044-additions)

The [road fork tests](../../tests/road-forks.test.js) passed. Their survey covers **232 marked junctions**. The walker continued along the trade route at all 232 and could turn at all 232. The guide counted down in both directions. Combat, cancellation, replanning and leaving the province retired old guidance.

The [art builder](../../src/render/world/fork-art.js) reused three sign meshes on a mainland and one on an island. The geometry test checked finite positions, at most 400 triangles per sign, pennant width, visibility, orientation at the first bend, road clearance and disposal. This budget is per template. It does not imply 232 simultaneous draws.

For a visual review, follow the road toward Rowan End. Compare the warning near Harrow Dell with a cart and a cairn on the outer loop. Approach head on as well as across the road. Look for the split pennant when the pointer turns edge-on and compare the direction with the [route hint](../../src/client/fork-guide.js). The tests do not establish colour recognition, readability at mobile scale or player reaction time.

29 December 2026 · [Visual audit](../design/visual-authoring.md#what-was-checked) of a local 0.44.0 working copy based on `b884343`. Run `node --test tests/road-forks.test.js` to repeat these checks. This record covers the isolated Node run only.

## Choices on the trading roads · 0.44.0

[DD-094](../requirements/DD-094-road-patrols.md) · [Reading a turn](../design/road-patrols.md#reading-the-next-turn) · [Earlier travel survey](world-scale-0430.md)

The eight mainland circuits still have 64 village legs. Each now has three visible turnoffs. In clockwise order a broken cart marks the first hunting trail, crossed blades the patrol trail and a cairn the last hunting trail. Boot prints and an arrow lead off the road. Look for an amber diamond on a hunting trail and two pale slashes on rose cloth at a patrol. All ten central roads also mark their four patrol branches.

| What the traveller passes | Count | Road distance between stops |
| --- | ---: | ---: |
| Village or marked turn on a mainland circuit | 256 intervals | 302–647 m |
| Consecutive patrol turns on those circuits | 64 intervals | 1,426–2,242 m |

Only 13 of the 256 intervals exceed 600 m. At 5.8 m/s the range corresponds to about 52–112 seconds between choices at steady speed. The distances between patrols remain unchanged. The signs add no actors, collision objects, loot, protocol fields or saved progress. The 104 pairs keep the existing [wake, pursuit and return rules](../design/road-patrols.md#population-and-recovery). Saved 0.43 regional fights can finish on the former southern branches without encountering a new patrol.

## What ran locally

The two new [executable examples](../../tests/fork-steps.js) initially produced empty walking cues and no warning meshes. A separate check caught a timber reaching into the trading strip at Oakrest Thornwood. Placing the post on the wider verge corrected this. A front pennant makes an edge-on pointer visible from the road. Flat boot prints reduced the cart model from 490 to 362 triangles including the pennant.

With Node 26.15.1 the following commands passed all four DD-094 scenarios and 20 focused tests.

```sh
node --test --test-name-pattern=DD-094 tests/behaviour.test.js
node --test tests/road-forks.test.js tests/road-patrols.test.js tests/march-art.test.js tests/languages.test.js tests/march-walk.test.js
```

- The [route checks](../../tests/road-forks.test.js) examined all 232 junctions in both directions. Each countdown uses remaining path length. At Briarwatch the first trail is 498 m along the road. The subsequent two turns are 628 m and 585 m apart. Changing destination, cancelling, combat, death and leaving the land cleared the stale cue.
- **Scripted choices.** At each junction a fresh solo mage followed the village or gate guide for two seconds. Another chose the indicated camp or patrol from the same point. All 232 through journeys and all 232 detours advanced 11.6 m in the intended direction using twenty 100 ms inputs. The traders retained full health and stayed out of combat. The test selects each action once. It measures the first steps and gives no estimate of human interest or complete journey times.
- The [scene check](../../src/render/world/fork-art.js) measured one visible warning mesh at most. Each uses a single existing material with no shadow casting. Geometry buffers for the cart, patrol and cairn respectively held 362, 194 and 215 triangles and 23,832, 12,744 and 16,560 bytes. A mainland landscape holds one of each, an island only the patrol. This excludes scene objects, drivers and other terrain. All warning meshes hid beyond 64 m and all geometries disposed with the landscape. Raised vertices stayed clear of the middle 7 m of the trade road. This measures geometry, not frame rate or battery life.
- `CAPTURE=1 node tests/forks-browser.mjs` passed two [Chrome journeys](../../tests/forks-browser.mjs) on local bundle `index-CWfSMah8.js`. An English 1340 × 820 desktop profile and a Czech 844 × 390 touch profile used isolated solo saves staged 21 m before Briarwatch Barrows and Harrow Dell. The guide advanced to the next turn or cleared the last one, kept the village destination and stopped on request. The Harrow Dell snapshot held two scouts and a mage with 120 HP. At 390 × 844 the Czech line wrapped inside the stop control. Reviewed the local screenshots of the amber pennant, portrait countdown and rose patrol sign. These were browser simulations on a Mac.

## Tester route

1. In The Wold of Lanterns use **Map → Province → Briarwatch**. From the village choose **Millcross**. Stay on the trading road or stop at a trail that interests you. The guide counts metres to the next turn. With the area title visible, it shows the local trail name within 12 m. A patrol sign can remain while defeated scouts recover.
2. Record how many turns you passed and how many you voluntarily took before looking for a specific marker. Count a detour after walking 10 m up a branch. Keep a request to test a particular turn separate from voluntary choices. Repeat in reverse and try the central road towards Rowan End.
3. Check stopping and resuming on desktop and a physical phone or tablet in both orientations. Record the device, language, route, direction and whether the warning was readable before reaching it. Human choices, physical controls and sustained heat remain unmeasured. Keep the existing patrol count pending those observations.

## Český postup

1. V krajině The Wold of Lanterns vyber na mapě provincie **Briarwatch**. Z vesnice se vydej do **Millcross**. Drž se obchodní cesty nebo zastav tam, kde tě zaujme odbočka. Pod tlačítkem pro zastavení se ukazuje vzdálenost k další odbočce. Jantarový kosočtverec označuje stezku k lovišti. Dvě světlé čárky na růžovém praporci označují hlídku. Značka zůstane i po porážce hlídky.
2. Zapiš si, kolik odboček jsi minul a u kolika ses sám rozhodl odbočit alespoň 10 m po stezce. Povinné zkoušky počítej zvlášť. Zkus také cestu zpět a hlavní silnici k Rowan End.
3. Ověř zastavení a pokračování na počítači i na telefonu nebo tabletu v obou polohách. Uveď zařízení, jazyk, směr cesty a jestli byla značka včas čitelná.
