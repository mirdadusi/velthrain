---
type: note
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Velthrain 0.38.0 · Hunting and loot validation

## Boundaries

Keep the [0.37.5 render checkpoint](rendering-0375.md) separate. The larger terrain and additional fighters change the workload. [DD-082](../requirements/DD-082-hunting.md) covers the world and [DD-083](../requirements/DD-083-grouped-loot.md) covers rewards. The [player route](../../mobile/play/closed-test-feedback.md) starts at Sanctuary. A fresh hero can reach every stone, including destinations far above their level.

## Checks to reproduce

- Run [the field suite](../../tests/hunting.test.js) for terrain seams, blockers, shared packs, proximity, deadlines and reloads. [The level audit](monster-coverage.md) checks damage against every slot. The 200-mage scenario checks counting and visibility in the simulation. It does not measure live network capacity.
- Use [the loot suite](../../tests/grouped-loot.test.js) for integer cutoffs, fractional throws, all level pairs, damage accumulated before a disconnect and owner-only extraction. [The WebSocket cases](../../tests/commons.test.js) set the host rate to 2.5 and retry with a forged client value. [Party messages](../../tests/party-stream.test.js) exclude the seed and damage ledger.
- Run [the UI examples](../../tests/hunting-ui.test.js) and [the production browser tour](../../tests/hunting-browser.mjs). Both a keyboard at 1440 × 900 in English and a Czech touch viewport at 1097 × 659 open the journal, inspect the five waystones and travel to Cindermead. The test walks north using W and checks that five distinct levels appear. A separate seeded Dwarf fight tests a successful mark, an ordinary potion and a gold extraction. The touch profile taps the journal, map, Spoil, mirror, Arc Bolt and Sweep. It holds the on-screen stick with Chrome touch input and a WebKit pointer. The mirror warns about losing the mark and preserves it when keeping the same lineage.

## Problems the examples caught

An idle or defeated observer at a stone could receive XP and gold from a much higher pack. Public pack payouts now check living participation. At the two dungeon lords the exit could hide all four metres of the Sweep area. Collectible items now take priority, with the exit returning even when the remaining stack is full. Both cases have regression coverage.

Keep an independent follow-up for tablet frame times, long-term gold accumulation, repeated farming with a real party and a full endurance run. Never infer player capacity from a population limit or from a short route.

## Rendering the populated grounds

The [travel probe](../../tests/travel-profile.mjs) can prepare four synthetic visitors on every ground, activate all 100 fixed enemies and put a single observer at each stone followed by Sanctuary. The host publishes the real view for each destination over loopback. The observer sees one local area at a time. This measures a cold arrival and subsequent frames on one renderer. The actors are snapshots and the timing excludes sustained AI, live combat traffic and disk writes.

```sh
HUNTING=1 ROUNDS=2 node tests/travel-profile.mjs mac
HUNTING=1 ROUNDS=2 FIXED_QUALITY=1.25 node tests/travel-profile.mjs tablet
HUNTING=1 ROUNDS=2 node tests/travel-profile.mjs redmi
```

On an Apple M2 Pro the first local 0.38.0 bundle (`Cysp2RKz`) completed two circuits on each preset. The longest interval was 16.8 ms on Ultra at 2880 × 1800 and High at 1492 × 1042. The Low profile at 822 × 494 had one 99.9 ms interval at Cindermead on the first circuit. Two fresh browser launches each peaked at 16.8 ms. No circuit crossed 250 ms. These layouts exercise the Mac GPU, including the Low profile. The Redmi Pad SE and iPad Pro need separate physical runs.

A five-circuit Ultra follow-up ended each circuit with 641, 653, 653, 653 and 659 live WebGL buffers. The high-water mark was 668. The third and fourth circuits each allocated and deleted 285 buffers. The last circuit retained six additional buffers, so these checks cannot certify a plateau over a day. The earlier [render comparison](rendering-0375.md) documents how to separate retained resources from a frame stall.

## Candidate verification

Local build `DW-VaXGF` adds a warning before a lineage change and skips floating text for zero gold. The English keyboard and Czech touch tours passed in Chrome and WebKit. Each completed an approach, successfully marked an enemy, visited the mirror, retained the mark as a Dwarf, cast a spell and collected both kinds of reward. The scheduled boss and merchant tour, spare stack expiry and atlas checks passed. Chrome upgraded a saved 0.37.5 mage and WebKit upgraded a saved 0.37.4 mage. Both preserved the level, appearance, armor, weapon and talents through the rollback rehearsal. Seven separate server recovery drills passed, including 0.37.4 and 0.37.5.

The local suite ran 1,451 tests, including 261 executable scenarios. The source inventory covers 474 runtime modules with no import cycles or unreachable modules. The checks use installed tools and disposable loopback worlds. They do not publish the build, raise the live player limit or create paid infrastructure.

## Integrated local build

The primary checkout built `CA4Tk_9R` from `8633041` on 28 December 2026. The earlier checkout produced different chunk names. The full suite passed again with 1,451 tests, including 261 BDD scenarios. Both Chrome and WebKit repeated the player tour and the update and rollback test starting directly from the hosted 0.37.4 bundle. An additional fresh solo journey in the running local preview reached Cindermead from the clock and found exactly levels 1 through 5 on the north trail.

One further six-stop circuit on each of the three fixed profiles produced 420 frame intervals per profile with a p95 and maximum of 16.8 ms in each. The highest first-draw times were 27.2 ms on Ultra, 31.1 ms on High and 29.1 ms on Low. These short reruns leave the earlier 99.9 ms outlier and physical device follow-up open.

## Journal correction

A visual check found that the character selector’s 36 px round portrait rules also matched the three boss cards. Their times overlapped the names. The [updated journal](../../src/client/chronicle.js) and [styles](../../src/client/chronicle.css) use a dedicated portrait class. Build `CmOpTZa0` includes the correction. Its new overlap assertion failed on the previous build and passed in Chrome and WebKit at desktop, phone and tablet sizes. Both browsers completed the hunt and extraction again. The local 77-case regression set and all 261 BDD scenarios passed. The earlier frame measurements apply to the build before this journal-only correction.

## Hosted update

On 28 December 2026 the authorized rollout took [Velthrain](https://relax.inspaired.tech/velthrain/) from 0.37.4 directly to [0.38.0 at 8d64c1e](https://github.com/mirdadusi/velthrain/commit/8d64c1e08829925d24769896cc414c0888d97881). The realm was idle. The previous loader backed up one world after shutdown and the incoming loader verified it before the switch. The service was active at 19:27:51 UTC. The previous program and private backup remain available for [recovery](../design/release-checks.md#decide-and-operate).

The deployment reran all 1,451 game tests, 21 Relax tests and 10 integration and retention checks. All passed. All 100 web assets and 484 source and server files matched the local build by SHA-256. The public index and entry script also matched over HTTPS. The web revision is `CmOpTZa0` and the bundle digest is `28d8a12ad8551036b2025d4ad1bb312662df92286bd390e21508cfac38b08a28`.

- A Czech Chrome profile with the 0.37.4 service worker reopened on 0.38.0 and retained its local storage marker. A fresh English WebKit profile reported the same revision. Both simulated the 0.32.0 mobile clients on a Mac. No store binary changed.
- A separate solo run on the public URL followed the journal to Cindermead. The north trail had levels 1–5 and a level 1 Dwarf saw a 70% Spoil chance. The run opened no multiplayer connection and sent no reports.
- Three consecutive five-second dashboard samples showed no alerts or failures and 99–101% simulation speed with zero players. The 200-player ceiling stays in place. The existing hosting allowance covered the update. A party run, [tablet checks](../../mobile/play/closed-test-feedback.md#28-december-2026--hunting-grounds-in-0380) and endurance testing remain open.
