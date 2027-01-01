---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Phase 12 · Returning to a character

[DD-067](../requirements/DD-067-return-loading.md) · [Mobile exit](../requirements/DD-054-streaming.md) · [Display timing](../requirements/DD-050-displays.md) · [Cache design](../design/terrain-streaming.md#returning-to-a-character) · [Player and test walkthrough](../guide/safe-return.md#repeat-a-mobile-return) · [Phase 11](session-pressure.md)

31 December 2026. Local 0.44.0 development work on 2f04859 including the uncommitted Phase 11 changes. Used the project's Vaultbench Markdown and checks because extension operations were unavailable. Both isolated snapshots used the same installed tools, M2 Pro, Chrome 159.0.8154.113 and WebKit 27.2. No installed client, account, deployment or hosted service changed.

## What cost time on return?

Phase 11 released unused mobile suits at the title screen. In four new WebKit processes, returning to the Crypt from the Cathedral took 57, 59, 59 and 54 ms. A temporary stage timer in a separate copy attributed 40 ms to assembling the visible scene on one WebKit return. The released elf body and face occupied 2,658,333 and 898,072 bytes in the pattern budget. The interrupted Cathedral entry took 137–193 ms in the four controls. Total readiness and the longest gap are distinct. Its longest callback gap was 34 ms.

The new [executable example](../requirements/DD-067-return-loading.md) held the CPU geometry alive across disposal. It initially failed because the second actor received a freshly built face array. The revised builders can use a surviving pattern while making a new rig. A missing pattern follows the existing staged build. Both paths dispose unused GPU geometry at exit. Only eight weak lookup slots are available. No character data is persisted.

## Memory and fallback checks

Run `node --expose-gc --test tests/actor-pressure.test.js` locally. In addition to eight ordinary cases, the [optional collection test](../../tests/actor-pressure.test.js) repeatedly built a reduced, compact dark elf with forged armor. After three independent exits and explicit collection on subsequent turns, the three meshes, skeleton and both sampled position arrays were unreachable through the test's weak references on every pass. In a separate local check, a shared plane, compact view and position array were collected and a cache lookup missed. With weak references disabled the title trim also left no recoverable entry.

These are CPU lifetime checks. Browser collection timing remains unspecified. The [browser test](../../tests/return-browser.mjs) records pairs of geometry IDs, checks the one drawn character and its forge detail and counts explicit buffer deletions. The trace observes the existing [upload fences](../../src/render/loading.js). No force-collection call or timing hook ships with the game. Production JavaScript totaled 2,956,213 bytes before and 2,956,472 after, a 259-byte increase before compression. Both local builds kept the existing large-chunk warning.

## Eight returns per configuration

On each engine use one new page per build and detail setting, with one renderer across the 18 arrivals in that page. Start in the Vale, enter the Crypt, then alternate interrupted Cathedral arrivals and warm Crypt entries eight times. The desktop control is separate. Use the same [return test](../../tests/return-browser.mjs) in both snapshots. The order was prior then current for full characters, reversed for light characters, followed by a separate trace with full detail. This is the Low renderer setting in desktop browsers with a 960 × 600 drawing buffer. The timed interval begins after cleanup. The browser test uses local source modules, while continuous travel uses the production bundle.

| Engine and character detail | Prior warm Crypt median, ms | Current median, ms | Current range, ms | Prior → current Cathedral median, ms |
| --- | ---: | ---: | ---: | ---: |
| WebKit full | 43.5 | 22.5 | 17–24 | 46.5 → 24.5 |
| WebKit light | 44.5 | 19 | 17–23 | 49.5 → 18.5 |
| Chrome full | 42 | 23 | 17–24 | 47 → 23.5 |
| Chrome light | 41 | 22.5 | 17–24 | 44 → 23 |

All 144 untraced mobile arrivals drew a single matching character without a WebGL error. The four updated runs reused both mesh IDs on all 32 warm Crypt visits. Of 28 repeat Cathedral visits, two Chrome light visits missed, took 40 ms each and drew the correct dwarf. The prior runs had zero matches on repeat visits. The additional title trim still issued 24 buffer deletions after the Vale and 16 on each subsequent exit. Repeating it immediately deleted nothing. Desktop issued no additional deletes.

The two separate 18-arrival traces observed 17 buffer submissions per warm Crypt entry on both engines. Reusing the CPU data still requires uploads. The interrupted Cathedral arrival had a maximum callback gap of 19 ms or less in the updated mobile runs. The [earlier 210 ms WebKit gap](session-pressure.md#the-price-of-returning-to-the-title-screen) remains unexplained.

**Cold entries still vary.** The first Chrome light Cathedral entry took 661 ms in the updated run, compared with 100 ms in the prior one. It spanned 40 callback intervals with a maximum of 19 ms. The desktop control also recorded a first Vale entry of 1,391 ms and first Crypt entry of 759 ms, with maximum intervals of 24 and 26 ms. The desktop path does not use mobile recovery. Neither case establishes a cause. Keep readiness time separate from freezes and repeat cold tests before adjusting upload or shadow synchronization.

Five follow-up Chrome light traces with one pair per fresh process alternated current, prior, current, prior, current. First Cathedral readiness measured 98, 103, 100, 106 and 100 ms. The longest interval was 20 ms. All five issued 83 buffer submissions. The first fence took 5 ms including polling and the second took 9–15 ms. The 661 ms delay did not recur under instrumentation and its cause remains open.

## Five minutes with automatic quality

Run `SOAK_SECONDS=300 npm run profile:travel -- adaptive` on a local production build. Chrome completed ten circuits with six companions, 40 stops, 3,007 state packets, 697.6 m of movement and 120 casts. The drawing buffer was 822 × 494 at all 40 readouts. This run used the Phase 11 timing observer before the additional socket measurements. No title exit occurs on this route. Use it to inspect sustained behavior separately from the return optimization.

| Interval in ms | p95 | p99 | Maximum | Count ≥250 ms |
| --- | ---: | ---: | ---: | ---: |
| Animation callback entry | 17.5 | 18.0 | 209.3 | 0 |
| First draw submission | 18.2 | 19.3 | 210.3 | 0 |
| Spell press to outgoing command | 29.4 | 32.8 | 33.3 | 0 |

All four first visits had a gap over 100 ms. At Rookhaven 0.7 ms followed submission in the first callback, 207.6 ms elapsed between callbacks and 2 ms preceded the next submission. There was no reported overlapping long task, link or buffer creation or deletion in that interval. Sanctuary reached 207.4 ms with 205.4 ms between callbacks. Veilfall recorded ten links during a 155.7 ms interval. The Crypt peaked at 101.7 ms. The longest draw interval in the remaining nine circuits was 30.2 ms. These observations cannot isolate driver, browser or operating system scheduling. The Mac also ran normal background applications and a few short local checks during the later circuits.

Used JavaScript heap began at 49.7 MiB, peaked at 63.6 MiB and ended at 53.0 MiB. Live buffers peaked at 767. Sanctuary ended at 727 from visit three, Rookhaven and the Crypt at 732 from visit four. Veilfall alternated between 759 and 751 from visit three. Each destination ended three buffers and one vertex array above visit two. The other six tracked handle types ended level with visit two. This does not measure total RAM or rule out slow leaks.

## Did world updates arrive in the gap?

The new [socket observer](../design/sustained-play.md#messages-between-draws) listens on the existing local connection. In a separate 60-second Chrome run with automatic quality, six of eight peak draw intervals included a message. The longest draw interval was 48.9 ms. It included 13.3 ms between callbacks and 35.3 ms of work before drawing Veilfall. No interval reached 250 ms.

In a 30-second WebKit run, three of four peak draw intervals included messages. At Veilfall the callback interval was **236 ms** from 16 to 252 ms after the first incoming state. The first draw arrived at 61 ms. The next draw followed 193 ms later. The previous callback ended 1 ms after drawing and the next callback entered 2 ms before its draw. During the intervening 190 ms both message callbacks clustered near the end, 179 and 180 ms after the previous callback returned. The longest measured server step with packing was 4.9 ms. At Rookhaven the only message in a 121 ms wait arrived after 118 ms.

This localizes two delays to the initial arrival period. Ten programs linked during the Veilfall stop, none between the two draws. WebKit supplied no long-task timeline. Message delivery and browser scheduling can both delay a listener. The observations cannot assign responsibility to the GPU or to JavaScript. For another cold replay, inspect the first two draws and late socket delivery together before changing quality or moving more work onto the first frame.

**Artificial check, excluded from game results.** A temporary Chrome harness withheld animation callbacks for 315 ms while leaving socket delivery running. The probe counted the resulting 337.1 ms draw gap and four messages in its 326.7 ms wait. The first event arrived 11.4 ms into that wait and the last arrived 14.9 ms before its end. This verifies that the probe can distinguish activity throughout a gap from events delivered together at the end. No delay injection is in the game or repository test harness.

## Limits

These are synthetic local slots and loopback journeys. The Mac had no available Android or iOS device. The native settings sheet, sustained phone heat, memory warnings, battery drain, interruptions and actual display latency still require the [device procedure](../guide/frame-time.md#extend-the-test-to-twenty-minutes). Do not use these results to raise mobile quality or remove loading safeguards. A safe rollback disables remembering entries on title trim. Keep disposal and ordinary eviction intact.

## Local verification

The updated source map was reviewed and the guide check covered 1,023 entries. Four vault checks and 358 executable scenarios passed. The isolated full Node suite passed 1,889 tests with no failures or skips, including those checks and scenarios. The nine-case explicit collection run was separate. A production bundle search found none of the new return-test flags, socket timing fields or explicit collection calls.
