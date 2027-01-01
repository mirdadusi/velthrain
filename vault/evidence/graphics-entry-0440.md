---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Texture uploads and reflection filtering · 0.44.0

30 December 2026 · [Local preview](http://127.0.0.1:4440/) · [Prior comparison](entry-0440.md) · [DD-059](../requirements/DD-059-arrival.md) · [Design](../design/renderer-pacing.md#preparing-the-first-scene) · [Reproduction](../guide/frame-time.md#time-the-first-entry)

## What changed for a player

**The loading indicator paused for less time. Total entry time stayed close to the control.** The final comparison includes six pairs per layout and engine, 48 automated local entries. The second three pairs reverse the order of the first three. All 48 traces recorded 13 distinct full-size ground JPEGs once each by cover release, the same 6 + 18 + 18 reflection draws, 82 desktop or 83 tablet program links and an advancing audio clock. No quality setting or resolution was reduced.

| Median per entry, ms | Time to final cover release | Largest callback gap | Excess above 50 ms | Total gaps above 50.5 ms across six entries |
| --- | ---: | ---: | ---: | ---: |
| Chrome desktop | 1,105 → 1,104.5 | 83.3 → 50 | 33.3 → 0 | 6 → 0 |
| Chrome tablet | 1,092.5 → 1,087.5 | 66.65 → 33.4 | 16.65 → 0 | 5 → 0 |
| WebKit desktop | 1,385 → 1,373.5 | 70.5 → 57.5 | 31 → 12 | 17 → 14 |
| WebKit tablet | 1,335.5 → 1,327 | 62 → 57 | 23 → 11.5 | 15 → 14 |

**Chrome.** The median slowest upload among five later JPEGs fell from 42.55 to 10 ms on desktop and 21.45 to 9.8 ms on tablet. The worst such call across the 12 revised Chrome entries took 10.7 ms, down from 54.1 ms. The eight earlier common maps still included a 22.8 ms transfer. Median summed submission time for all 13 JPEGs fell from 159.1 to 124 ms on desktop and 136.2 to 122.75 ms on tablet. These times measure time inside WebGL calls. Decode time and GPU completion require separate measurements. The desktop entry median moved less than a millisecond across six pairs. The small increase in the first three pairs did not persist.

**WebKit.** The median callback interval containing the reflection filter fell from 69.5 to 47.5 ms on desktop and 62 to 45 ms on tablet. The median span from first filter link to last filter draw changed from 31.5 to 32.5 ms and 29 to 28.5 ms respectively. The filter itself still costs about as much. The integration query peaked at 35 ms and the revised reflection intervals reached 58 ms desktop and 54 ms tablet. The benefit is less work sharing the same browser interval.

**Worst case.** The slowest revised WebKit desktop entry took 1,583 ms against 1,474 ms in the slowest control. Its longest interval, 82 ms, occurred after welcome with zero draws and 61 links recorded so far. The reflection interval in that entry was 47 ms. Two message handlers took 30 and 20 ms within the arrival work. No single graphics call accounts for the gap. A separate 87-draw callback reached 64 ms after cover release. The next profiling target is first-snapshot assembly and the first visible frame. Reducing the sky resolution would leave this evidence unexplained.

## Why the pauses occur

Chrome's long call moved from the plaster normal to the cloth normal after changing the order of the uploads. In one such trial the cloth upload took 42.3 ms. This is consistent with backpressure from earlier graphics commands. Timings at the JavaScript boundary cannot identify the driver's internal queue or separate GPU execution from CPU scheduling. In the initial three battery-powered desktop traces the fourth late transfer took 22.1, 23.2 and 48.4 ms. Those exploratory runs are excluded from the AC comparisons.

The [ceramic batches](../../src/render/world/breakable-art.js) now pass the existing queue to the ground texture loader. The first ready normal can upload immediately, with no additional request or permanent listener. [Texture jobs](../../src/render/loading.js) allow two more full landscape submissions during the initial world link and ready binding discovery. The next one waits on the existing preparation promise before yielding to the browser. The queue retains its usual order. A rejected link releases the queue and still fails preparation. There is no new graphics query, forced flush or game loop work.

WebKit's longest reflection call was usually an active-uniform lookup on the third filter program, after the first 24 cube draws. A query can include a wait for earlier work. Three r187 converts six cube faces, filters three sharp levels in 18 draws and integrates three rough levels in 18 draws. The minimum cube face is 256 even with the smaller touch sky. Its public equirectangular precompile cannot prepare both later programs. The [film](../../src/render/motion/film.js) now submits the existing hidden actor immediately after the initial resize and splits the CPU sky setup from the synchronous filter. The [view](../../src/render/view.js) reuses the sample in full preparation. Program readiness checks and film passes happen there, after the browser has had a chance to paint. Low and devices without float targets skip the extra pass. The original lighting, reflections, mip chain, shadows, actor materials and admission boundary remain intact.

## Controls

In a separate loopback WebGL2 readback on each browser, all 15 original JPEGs matched byte for byte between ordinary image uploads and flipped image and blob bitmaps at all 11 mip levels. Colour used sRGB and normals used linear RGBA. No pixels were read in the entry traces. Chrome spent 7.0–11.0 ms synchronously converting each already loaded image to a bitmap. This would move work outside the upload timer. Retaining full-size bitmaps for the 13 entry maps would represent 52 MiB of decoded RGBA sources, with device-dependent residency. The client keeps its existing landscape sources. These pixel checks compare source upload paths and cannot establish equality of whole rendered frames on other GPUs.

An intermediate run using the earlier character art separated the reflection work and limited uploads, without advancing the ceramic normal. Across six AC entries per engine, WebKit's median reflection callback interval went from 68 to 44.5 ms. Chrome's median largest interval fell from 66.65 to 50 ms, but the revised tablet's worst late transfers were 30.3, 33.5 and 9.7 ms. The final comparison uses identical updated character art on both sides.

## Comparison on external power

Two sets of three paired fresh entries per engine and layout on the same Apple M2 Pro. Node 26.15.1, Chrome 159.0.8154.113 and Playwright WebKit 27.2. The desktop viewport is 1440 × 900. The touch tablet viewport is 1194 × 834. Both have scale two. WebKit here is an automated browser on a Mac. Physical iOS Safari, Android WebView, surface temperature, actual presentation and human perception still require device testing.

Both production builds used the same updated character art. The four differing client files were [view](../../src/render/view.js), [film](../../src/render/motion/film.js), [loading](../../src/render/loading.js) and [breakable art](../../src/render/world/breakable-art.js). The control bundle hash was `b3d3f5dafa54fb9a9f3482638d46a708b095ff5ef68f77af2df05a330cc059b4`. The revised hash was `1afa4564e77db7de03333f7e05e5a7a1ec242831a39e6a59a888496e69ea2ac3`.

Each run used a fresh process, a disposable account on an isolated loopback server and AC power checks on both ends. Control first on pairs one, three and five. Revised first on pairs two, four and six. The [frame harness](../../tests/frame-profile.mjs) was instrumented in a disposable copy. The outer selector wait and the first hide before sign-in are excluded. Use submission to the final cover release on the page clock, retain a 420 ms tail and report that tail separately. Count intervals above 50.5 ms and sum their excess above 50 ms per run. A 50 ms callback gap still spans about three refresh periods on a 60 Hz display.

The Mac was shared with other work. Browser startup, driver caches and competing workloads can vary across pairs. These measurements describe the whole change. A shorter wait for the local server reply cannot be attributed to the renderer. The host, network protocol, seat limit, content, saves and runtime movement rules were unchanged. No hosting or store operations, paid capacity or external tests were used.

### Initial three pairs

The first comparison used the final candidate on the right. Values are medians in milliseconds. “Late upload” is the slowest of the five roof, plaster and fabric submissions per entry. The reflection interval is the callback interval containing the 42 draws.

| View | Entry | Largest gap | Excess over 50 | Late upload | Total time inside 13 JPEG submissions | Reflection interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome desktop | 1,109 → 1,125 | 83.3 → 50 | 33.3 → 0 | 48 → 10 | 166.2 → 122.1 | 16.7 → 16.7 |
| Chrome tablet | 1,087 → 1,091 | 66.6 → 33.4 | 16.6 → 0 | 20.5 → 9.8 | 135.2 → 123.9 | 16.7 → 16.6 |
| WebKit desktop | 1,387 → 1,382 | 69 → 56 | 25 → 12 | 10 → 9 | 114 → 111 | 64 → 48 |
| WebKit tablet | 1,349 → 1,320 | 67 → 57 | 25 → 18 | 9 → 9 | 111 → 111 | 67 → 46 |

Chrome desktop reached the socket 15 ms earlier, but the median time from the first reply to cover release grew from 169 to 193 ms. Chrome desktop and tablet entry grew by 16 and 4 ms respectively. In WebKit tablet the median count of gaps above 50.5 ms rose from two to three despite their shorter duration. The WebKit desktop median span from first filter link to last filter draw rose from 29 to 33 ms. The longest revised integration query still took 35 ms. The main improvement came from separating that group of calls from other work.

### Other trials

With the ceramic callback but ending the transfer limit as soon as the world linked, the three Chrome desktop late peaks were 23.5 / 24.3 / 29.4 ms. Tablet recorded 10.2 / 19.9 / 36.5 ms. An experiment included nearby room previews in the wait. That risks making an optional job mandatory. Keeping the two-transfer limit until the existing binding pass ends also covers the period when these links can overlap. It introduces no dependency on room preview completion.

## Runtime checks

Four [first-use routes](../../tests/first-use.js) covered both layouts in Chrome and WebKit. All three observed programs (coat, fade and fragments) linked once each, discovered uniforms under the cover and appeared in play. An isolated local receiver simulated the crate impact. The instrumented WebKit desktop arrival had one 51 ms frame. The first-use Chrome desktop loading trace also contained a 66.7 ms interval. These are separate runs with additional instrumentation.

The ordinary [frame profiles](../../tests/frame-profile.mjs) include the six-second arrival tail. The worst interval here can include a different frame from the submit-to-cover comparison. In particular the 87-draw WebKit desktop interval follows the reflection work. The outer automation wait for the hero includes selector polling and must not be compared to page-clock entry.

| Ordinary route | Worst loading interval incl. tail | Intervals above 50.5 ms | Arrival fps | Standing fps | Moving, turning and casting fps | Straight fps | Skipped active draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome desktop | 49.9 ms | 0 | 60 | 60 | 60 | 60 | 0 |
| Chrome tablet | 49.9 ms | 0 | 60 | 60 | 60 | 60 | 0 |
| WebKit desktop | 64 ms | 3 | 60 | 60 | 60 | 60 | 0 |
| WebKit tablet | 59 ms | 4 | 59.3 | 60 | 60 | 60 | 0 |

One WebKit tablet arrival frame took 59 ms and the longest interval included 85 draws. Neither this observation nor an isolated 64 ms interval proves that one graphics call took the whole interval. The longest moving, turning and casting frames were 16.8, 16.8, 28 and 20 ms in table order.

The [Low profile](../../tests/render-profile.mjs) used Chrome's 1097 × 659 touch emulation with an 822 × 494 buffer and no MSAA. Its own submit-to-play clock recorded 1,420 ms fresh and 861 ms on a cached reload. The stationary, exploration, combat and menu phases each measured 60 fps. Eight casts produced three hits. This is a separate harness and preset.

The [quality change](../../tests/quality-switch-browser.mjs), [tablet menus](../../tests/tablet-menus-browser.mjs) and [launcher](../../tests/mobile-startup-browser.mjs) passed on both engines, including delayed Czech, English and failed download recovery. The adaptive transition compiled and linked zero programs on the first new frame. Chrome also passed [contact checks](../../tests/contact-browser.mjs) and [compact terrain recovery](../../tests/ground-tiles-browser.mjs), including the missing decoder path.

## Verification and limits

The [executable examples](../../tests/words-steps.js) first failed on an unpaced third transfer, two asynchronous compilation calls, and no early ceramic submission. The final binding check also failed with an upload before discovery. [Loading regressions](../../tests/loading.test.js) check the same HDR target, its restoration on failure, the Low and missing-float paths, duplicates, compact maps, rejection, retry and subsequent work. The focused run passed 26 tests across loading and market life. The [requirement](../requirements/DD-059-arrival.md) passed 18 scenarios, the whole vault passed 346 scenarios and the full local suite passed 1,847 tests with no skips. Counts overlap.

The reviewed [source inventory](../guide/source-map.md) covers 1,007 entries and 510 source files. The audit found no unreachable source files or cycles. Guide, vault, language, Android version (0.44.0, build 4400) and local release checks passed. The preview returned the matching index, entry and renderer files and advertised 200 seats. These are isolated graphics checks. The [earlier host and road measurements](entry-0440.md#host-roads-and-saves) remain historical. This investigation did not repeat the host load, save migration or endurance drills. None of these automated runs is a report from a human tester.

## Device checks

**English.** Connect power, create a local test character and watch the loading indicator. On the first turn inspect the pots, plaster, roof tiles, cloth and light on armour. Move and cast right away. Repeat after reloading and at Low. Try a return from the background and report any pause, blank tile, reversed relief or missing reflection with the device, browser and quality setting. Leave account details out.

**Česky.** Připojte napájení, vytvořte místní zkušební postavu a sledujte ukazatel načítání. Při prvním otočení zkontrolujte nádoby, omítku, střešní tašky, látku a odlesky na zbroji. Hned se rozběhněte a sešlete kouzlo. Zopakujte kontrolu po obnovení stránky i při nízké kvalitě. Vyzkoušejte návrat z pozadí. Při prodlevě, chybějící textuře, obráceném reliéfu nebo chybějícím odlesku uveďte zařízení, prohlížeč a kvalitu. Údaje o účtu vynechte.
