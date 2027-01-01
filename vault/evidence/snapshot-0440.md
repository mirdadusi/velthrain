---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# First arrival in the world · 0.44.0

31 December 2026 · [Local preview](http://127.0.0.1:4440/) · [DD-059](../requirements/DD-059-arrival.md) · [Design](../design/renderer-pacing.md#assembling-the-selected-spawn) · [Reproduction](../guide/frame-time.md#time-the-first-entry)

Across two comparisons on external power, **WebKit desktop's median longest assembly handler fell from 28 to 7 ms**. Its median longest zero-draw gap during assembly fell from 47 to 39 ms. Gaps above 50.5 ms in that window fell from four to one in twelve entries per build. End-to-end loading remained mixed. The median desktop WebKit entry took 18.5 ms longer. The tablet median was 39.5 ms shorter. Of the 33 slow intervals on revised WebKit desktop, 32 occurred before welcome. The next measurement should separate browser startup, graphics readiness and the first visible frame.

## Where WebKit paused

The [earlier 82 ms interval](graphics-entry-0440.md) ended after the first server reply with 61 program links and zero draws. One callback interval can span several JavaScript tasks, other browser work and time waiting for the CPU. Treating the whole interval as graphics time would miss the construction work.

Three separate WebKit desktop diagnostics reproduced zero-draw intervals of 85, 51 and 87 ms on AC power. Markers in the [view](../../src/render/view.js) and [task runner](../../src/render/slices.js) placed the cold skyline and wildlife in a single 28, 28 or 29 ms message handler. The mountains took 16–17 ms and wildlife 9–10 ms. Terrain and the first rift shared another 16–17 ms handler. The runner checks its 3 ms target between steps. A single step could previously build the entire ring. These measurements do not account for every millisecond in the interval.

With the change, the longest observed post-reply handlers before cover release in three equivalent diagnostics took 7, 7 and 6 ms. The corresponding early gaps were 61, 38 and 34 ms. WebKit can still run several short tasks before the next animation callback. These marker runs used a shorter blank-page reference. They are separate from the production comparison.

## What changed

- The [skyline](../../src/render/vista.js) skips hidden and cached ranges. The [outer ring](../../src/render/world/escarpment.js) yields every 32 columns and uses the existing [normal batches](../../src/render/vertex-normals.js). Both layouts retain their full grid.
- [Nearby deer](../../src/render/world/fauna.js) are selected with the same room and distance rules. Only a finished rig joins the scene. The ordinary update still controls its pose.
- The [rift](../../src/expeditions/rifts/rift-art.js) uses the same 44-unit boundary. The view can yield after updating terrain and between sections of masonry. The arch and floor enter together. Live warnings still follow realm time.

The first snapshot stays under the existing cover. A session change can abandon an incomplete builder. A later ordinary crossing can finish the same construction synchronously. No extra worker, network request, render loop, quality change or speculative build was added.

In a local Three comparison against the control, 135 geometry buffers across 35 geometries matched byte for byte (6,112,128 bytes). Both ring sizes, wildlife at two positions and all three gates were compared. Scene visibility and world transforms also matched in the sampled trees. These checks use stubbed image loading and do not compare final pixels.

## Paired entries on AC power

The control was the previous production bundle `1afa4564e77db7de03333f7e05e5a7a1ec242831a39e6a59a888496e69ea2ac3`. The comparison bundle was `5367a48cef95ee52220a3b9965bf711e93784d296d6616ba1b05c3f3be6a0155`. Only the five renderer files linked above changed. Both sides used the artwork from the previous comparison.

The [frame harness](../../tests/frame-profile.mjs) ran in a disposable copy. The Apple M2 Pro used Node 26.15.1, Chrome 159 and Playwright WebKit 27.2. Desktop was 1440 × 900 and touch tablet was 1194 × 834, both at scale two. Each fresh process used a new local account on an isolated loopback server. Control ran first in pairs one, three and five. The revised build ran first in the other pairs. The machine was shared. Server wait, browser scheduling and shader caches can vary between runs.

All 48 runs recorded external power at both ends, 13 unique full-size JPEG uploads before the final cover release, all 42 reflection draws (6 + 18 + 18), 82 desktop or 83 tablet program links and an advancing audio clock. None was discarded. Times below are milliseconds, control → revised.

### Assembly after the first server reply

For each entry take the longest message handler and longest zero-draw interval ending between welcome and the next program link. All sampled intervals ended with 61 links recorded. The interval can begin before welcome. The entire window also includes destination preparation. Use the full window to see whether more frequent yields also change the time to the next link.

| Layout | Median longest handler | Median largest gap | Worst gap | Gaps over 50.5 ms | Median time to next link |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebKit desktop | 28 → 7 | 48 → 40 | 55 → 54 | 2 → 1 | 128 → 133.5 |
| WebKit tablet | 18 → 8.5 | 39 → 35.5 | 95 → 57 | 2 → 1 | 115.5 → 123 |
| Chrome desktop | 21.2 → 5.8 | 25 → 16.7 | 33.4 → 16.7 | 0 → 0 | 77.5 → 70.5 |
| Chrome tablet | 14.15 → 6.05 | 16.7 → 16.7 | 16.8 → 16.8 | 0 → 0 | 67 → 65 |

The six revised WebKit desktop gaps were 36, 40, 38, 54, 40 and 47 ms. The 54 ms interval contained 14 observed handlers with a maximum of 7 ms. Median summed handler time fell from 106 to 103 ms while the median handler count rose from 22 to 32. The changed scheduling improves responsiveness but leaves less predictable time between tasks. The highest individual handler in any revised assembly window was 9 ms. The earlier 82 ms desktop pause did not recur in the paired controls either.

### Full loading time and other pauses

Use the page clock from form submission to the last cover release. It includes a local server round trip. The first hide before sign-in and the outer automation wait would give different results. Gap counts are totals across six entries. Excess is the median sum of time above 50 ms for gaps exceeding 50.5 ms.

| Layout | Median total | Median welcome to cover | Median largest gap | Worst gap | Gaps over 50.5 ms | Excess |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WebKit desktop | 1,437 → 1,459.5 | 226 → 231 | 59 → 61.5 | 63 → 77 | 19 → 17 | 21 → 17.5 |
| WebKit tablet | 1,403 → 1,387.5 | 228.5 → 214.5 | 65 → 60.5 | 441 → 65 | 26 → 16 | 34 → 20.5 |
| Chrome desktop | 1,109 → 1,106 | 189 → 182 | 50 → 50 | 50.1 → 50.1 | 0 → 0 | 0 → 0 |
| Chrome tablet | 1,094 → 1,103 | 175 → 172.5 | 50 → 49.95 | 50 → 50 | 0 → 0 | 0 → 0 |

All six WebKit desktop pairs took longer end to end. The median difference between the two groups was 22.5 ms (1.6%). The median from submit to socket creation rose by 12.5 ms and socket to welcome by 5 ms, both before the revised assembly starts. Median differences do not generally add. The 77 ms gap occurred before welcome, with zero draws and 43 links. Sixteen of the 17 revised desktop gaps above threshold came before welcome. The longest revised WebKit desktop entry took 1,603 ms.

One WebKit tablet control took 2,739 ms with a 441 ms pause at 60 links before welcome. Eleven of the 26 slow intervals in that group came from this one entry. Its early assembly gap was just 18 ms. This outlier cannot be credited to the change. The worst revised WebKit tablet entry took 1,486 ms. One 52 ms zero-draw interval occurred after all 83 links. The 420 ms tail after the automated hero check included gaps up to 69 ms on WebKit desktop (87 draws) and 56 ms on tablet. It is separate from the table.

The [earlier upload and reflection changes](graphics-entry-0440.md) stayed enabled on both sides. Chrome's five late JPEG transfers peaked at 10.9 → 10.5 ms across both layouts. The earlier common group still reached 24.1 ms. The median WebKit reflection interval changed from 50.5 to 49 ms desktop and stayed at 46 ms on tablet. One revised desktop reflection interval reached 69 ms. The clock measures the browser callback interval, with no extra graphics query or pixel read.

## Repeat with the current artwork tools

A second 48-entry comparison used the same six-pair procedure, starting each round with WebKit. Both sides included the current art tools and the same art inputs. The control rebuilt to the identical bundle hash. The revised build also shared one constant across the four uses of the 44-unit gate boundary. Its hash was `54baac9fbd0dd93591b893b589b32720ef284dc35d9d42e86437d8413a8666f2`. All 48 power, sound, upload, link and reflection checks passed again. The two comparisons are reported separately because the production revisions differ.

| Layout | Median longest handler | Median assembly gap | Worst assembly gap | Median welcome to cover | Median total | Full loading gaps over 50.5 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WebKit desktop | 27 → 7 | 47 → 38 | 54 → 45 | 215.5 → 218.5 | 1,367.5 → 1,406.5 | 16 → 16 |
| WebKit tablet | 17 → 7 | 46.5 → 49 | 50 → 52 | 197.5 → 196.5 | 1,334.5 → 1,325.5 | 13 → 12 |
| Chrome desktop | 20.7 → 5.3 | 33.3 → 16.75 | 33.3 → 16.8 | 199 → 178.5 | 1,122.5 → 1,101 | 0 → 0 |
| Chrome tablet | 13.8 → 7.2 | 16.7 → 16.7 | 16.8 → 16.8 | 177 → 164.5 | 1,082 → 1,084 | 0 → 0 |

All 16 slow intervals in the revised desktop WebKit runs preceded welcome. The median time to socket creation rose by 24.5 ms. On WebKit tablet, two early intervals exceeded the threshold versus zero in the controls. Both still ended at 61 links. The median WebKit reflection interval was unchanged at 59 ms on desktop and fell from 47.5 to 41.5 ms on tablet. Chrome's five late uploads peaked at 10.3 ms. One Chrome desktop entry took 2,195 ms. Its connection opened at 1,700 ms, well after the last pre-entry link at 568 ms, with no callback gap over 50.5 ms. The trace cannot identify what held up readiness.

### Both comparisons together

The following medians use all twelve fresh entries per side for each browser and layout (96 entries total). Each gap is the longest interval in its window per run. This summary describes observed variation across both revisions. It does not give a guaranteed bound on another device.

| Layout | Assembly handler | Assembly gap | Worst assembly gap | Assembly gaps over 50.5 ms | Welcome to cover | Total to cover |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WebKit desktop | 28 → 7 | 47 → 39 | 55 → 54 | 4 → 1 | 219.5 → 225 | 1,423 → 1,441.5 |
| WebKit tablet | 17 → 7 | 44.5 → 43 | 95 → 57 | 2 → 3 | 210.5 → 202 | 1,389 → 1,349.5 |
| Chrome desktop | 20.8 → 5.7 | 33.3 → 16.7 | 33.4 → 16.8 | 0 → 0 | 193 → 178.5 | 1,118.5 → 1,101 |
| Chrome tablet | 14 → 6.2 | 16.7 → 16.7 | 16.8 → 16.8 | 0 → 0 | 175 → 171 | 1,088 → 1,093 |

### Extra paint opportunity

A separate 12-entry WebKit trial paired the combined build with a disposable variant that requested an animation frame after positioning wildlife. It used the existing entry helper with a two-millisecond fallback and a four-millisecond outer deadline. The median desktop assembly gap changed from 41 to 32 ms, while tablet stayed at 33 ms. The worst tablet gap fell from 53 to 35 ms. The median wait to the next link rose from 126 to 129 ms on desktop and 112 to 116 ms on tablet. Median total entry increased by 18 and 17 ms respectively. With three pairs per layout and no consistent benefit across both layouts, the preview omits the extra wait.

## Runtime routes

The ordinary [frame profiles](../../tests/frame-profile.mjs) include six seconds after entry. The first comparison used the isolated revised bundle. A callback can be late even when a draw happens on every callback.

| Ordinary route | Worst loading interval incl. tail | Intervals above 50.5 ms | Arrival fps | Standing fps | Moving, turning and casting fps | Straight fps | Skipped active draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome desktop | 83.3 ms | 1 | 60 | 60 | 60 | 60 | 0 |
| Chrome tablet | 50 ms | 0 | 60 | 60 | 60 | 60 | 0 |
| WebKit desktop | 61 ms | 3 | 59.9 | 60 | 59.8 | 60 | 0 |
| WebKit tablet | 59 ms | 2 | 60.1 | 59 | 60 | 60 | 0 |

The isolated Chrome desktop 83.3 ms interval had zero draws and no timed graphics call. The ordinary trace does not locate it relative to welcome. The 85 ms WebKit tablet standing frame had a draw and no observed graphics call over 10 ms. The longest moving and casting frames took 16.8, 16.8, 49 and 25 ms respectively. None of these timings proves a single cause such as GPU work or CPU preemption.

Four separate [first-use routes](../../tests/first-use.js) found the coat, fade and debris programs linked once each with uniform discovery under the cover and subsequent use in play. The impact was a simulated event in the local receiver. Both Chrome routes had 66.7 ms worst loading intervals. WebKit reached 70 ms desktop and 59 ms tablet. All four measured 60 fps while standing, moving and casting with no skipped active draws.

The [Chrome Low touch profile](../../tests/render-profile.mjs) used a 1097 × 659 viewport, 822 × 494 drawing buffer and no MSAA. Its own submit-to-play measure was 1,482 ms fresh and 862 ms on reload. Stationary, exploration and combat phases reached 60 fps and the menu reached 59.48 fps. Eight casts produced three hits. No phase had a gap over 50 ms.

### Ordinary routes on the combined build

| Ordinary route | Worst loading interval incl. tail | Intervals above 50.5 ms | Arrival fps | Standing fps | Moving, turning and casting fps | Straight fps | Skipped active draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome desktop | 33.3 ms | 0 | 60 | 60 | 60 | 60 | 0 |
| Chrome tablet | 33.4 ms | 0 | 60 | 60 | 60 | 60 | 0 |
| WebKit desktop | 59 ms | 5 | 59.8 | 60 | 60 | 60 | 0 |
| WebKit tablet | 58 ms | 1 | 60.1 | 60 | 60 | 60 | 0 |

Neither the 83.3 ms Chrome loading interval nor the 85 ms WebKit standing pause repeated here. The longest WebKit tablet standing frame was 25 ms. Moving and casting peaked at 16.8, 16.8, 29 and 25 ms in table order. These individual repeats cannot exclude future intermittent stalls.

## Verification and limits

Three new [executable examples](../../tests/frame-steps.js) failed on the original renderer. The entire mountain ring ran without a yield, an interrupted stag was already attached and a gate could not be prepared independently. They passed after the change. Focused checks cover [ring normals](../../tests/escarpment.test.js), [indoor visibility](../../tests/weather-quality.test.js), [deer selection and poses](../../tests/fauna.test.js) and [boundary, cancellation and warning timing at each gate](../../tests/loading.test.js).

Both browsers passed the [launcher](../../tests/mobile-startup-browser.mjs), [quality transition](../../tests/quality-switch-browser.mjs) and [tablet menus](../../tests/tablet-menus-browser.mjs) checks. These covered delayed Czech, English, a failed download and zero new program compilations or links on the first adaptive frame. Chrome passed [compact map recovery](../../tests/ground-tiles-browser.mjs), [camera contacts](../../tests/contact-browser.mjs), [public and party reconnection](../../tests/reconnect-browser.mjs) and the [sky probe](../../tests/sky-light-browser.mjs) across 412 rays. The [first rift](../../tests/rifts-browser.mjs) completed all three waves and restored the mark after a reload. [Touch checks](../../tests/rifts-touch.mjs) covered the warning and two skills at both later gates. The captured Briar Maw entrance showed the complete arch and floor. The Crown of Winter capture showed the warning circles and dodge prompt.

The final local suite passed **1,860 tests** with zero skips, including the 351 Vaultbench scenarios. Separate checks passed all 21 DD-059 examples and 77 focused tests. Counts overlap. The reviewed [source map](../guide/source-map.md) covers 1,013 entries and 512 source files. The audit found no unreachable source files or import cycles. Guide, vault, localization, Android version (0.44.0, build 4400) and release checks passed. The preview served the exact index, entry, renderer and world worker from the second comparison and advertised 200 seats.

These counts apply to the measured preview with source fingerprint `854054d0530db06e61d9e1fb4fc3165d8f20b70afbf421d2b970aa1896d37158`. A later artwork test in the shared checkout imported an art compiler that was still missing at the next guide check. The guide, vault, behavior, language, Android and release checks were repeated in an isolated copy with the recorded source fingerprint and the same production bundle. The results above do not certify later changes to the checkout.

All timings and browser checks are automated local measurements. Physical iOS Safari, Android WebView, thermal behavior, actual screen presentation and human perception remain unverified. The host, network protocol, seat limit, save format and game simulation are unchanged by this work. The [earlier host, road and save results](entry-0440.md#host-roads-and-saves) remain historical. This graphics pass did not rerun hosted tests, host capacity, save migration or endurance drills. No live change, paid service, signing, upload or store action was involved.

## Device checks

**English.** Connect power. On a fresh local character, watch the loading indicator, look toward the mountains and turn immediately toward the first rift. Check the arch and floor appear together, the deer move normally and a wave warning stays visible until impact. Reload outdoors and indoors. Interrupt a login by reloading and try again. Repeat on Low and after returning from the background. Report pauses and missing or doubled objects with the device, browser, quality and location. Leave out account details.

**Česky.** Připojte napájení. S novou místní postavou sledujte ukazatel načítání, podívejte se k horám a hned se otočte k první trhlině. Ověřte, že se oblouk a podlaha objeví současně, jeleni se pohybují přirozeně a varování před útokem zůstane vidět až do zásahu. Obnovte stránku venku i uvnitř budovy. Během přihlašování stránku znovu načtěte a zkuste vstoupit znovu. Kontrolu zopakujte při nízké kvalitě i po návratu z pozadí. Při prodlevě nebo chybějícím či zdvojeném objektu uveďte zařízení, prohlížeč, kvalitu a místo. Údaje o účtu vynechte.
