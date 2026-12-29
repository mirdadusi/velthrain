---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# World testing strategy

Use the standalone **Velthrain** project. Each of its three dedicated QA sessions owns one investigation. Treat observations from a test program, a simulated player, an invited tester and a hosted service as separate evidence. Only reports from people who actually tested the game belong in the closed-test feedback summary.

## Process for each session

1. Record the game version, commit, test environment, journey, party size and starting checkpoint. Specify a player-visible outcome and an exception in the owning requirement. Define what counts before measuring it.
2. Run an example against the affected build. Save the failing assertion or observed baseline and the smallest reproduction. Write a deterministic regression before changing a rule.
3. Exercise the real world update. Fixtures can position a mage or advance a clock to shorten setup. Disclose such shortcuts. Include the frame before, at and after each boundary. Encode, reload and repeat with two visitors.
4. After the fix, run the focused set below and then the integration checks. Record any remaining content gap separately from incorrect behavior. Recheck affected tablet and desktop flows manually. Use only local hardware and disposable saves. Do not send simulated traffic or reports to production.

## Monster spawning

[DD-082](../requirements/DD-082-hunting.md) · [Distribution and evidence](../evidence/monster-coverage.md)

Run `node --test tests/monster-coverage.test.js tests/hunting-pursuit.test.js tests/march-play.test.js`. Cover the ten lands, original campaign, expedition rooms, Vale lanes, towns, tombs, main roads and outer circuits. Count distinct homes and first-journey events separately from concurrent living enemies. Compare level, type, aggression, collision and visibility. Two visitors must share one group. Test 18 m activation, 48 m pursuit, 9 m refill protection and the 35-second death deadline across a save. On a device, approach on foot, leave one enemy wounded, back away and return. Record the exact fork and which direction you approached from.

## Boss distribution

[DD-085](../requirements/DD-085-raid-parties.md) · [Location and calendar](../evidence/boss-coverage.md)

Run `node --test tests/boss-coverage.test.js tests/hunt-guards.test.js tests/raid-party.test.js`. Count encounters separately from character names. Include solo and public play, clock windows, quest actions, repeats, reload, late joins and two simultaneous hunts. Verify one boss per eligible slot and no orphan guards or shots. Record the remaining wait after reload. For a live group, try two attackers at the last ward, bring a third within range and compare rewards. Record who was alive and when each hit landed. Do not promise that any player can finish an encounter based on a staged low-health test.

## PvP arenas

[DD-091](../requirements/DD-091-practice.md) · [Site table](../design/practice-arenas.md) · [Original problems](../evidence/arena-coverage.md)

Run `node --test tests/arena*.test.js tests/practice*.test.js tests/open-combat*.test.js`. Walk to every ring. Verify the 17 m boundary, a targeted shot crossing the line, stale offers, distinct starting positions, independent duels, bystanders, saved resources, victory, timeout, yield and disconnect. Open the Cinder map before, during and after a challenge. Also build once and run `node tests/ring-browser.mjs`, `node tests/practice-map-browser.mjs` and `node tests/march-browser.mjs`. For WebKit repeat the last two with WEBKIT_BIN set to an installed Playwright WebKit executable.

The [four-client exercise](../../tests/practice-network.test.js) stages registered accounts at the western gates in the Vale and Othrys. Sign them in sequentially to respect the realm admission limit. Each walks the full approach by sending movement. Pair them locally, yield in Lantern Court, score a hit in Chalk Court and shut down the disposable realm during the second duel. Reopen it and verify all identities, meeting positions, health and marks. Do not edit an active world or real accounts.

## Integration and human retest

Run `npm run guide:check`, `npm run check:vault`, `npm run test:bdd`, `npm test`, `npm run test:upgrade` and [release checks](../design/release-checks.md). Do not publish a candidate based only on the count of passing tests. A wrong save, duplicated reward, cross-match hit, unhandled map error or new stall that prevents play requires investigation. Overlapping test selections must not be added together.

On a Redmi Pad SE, iPad and desktop repeat the same route at normal settings. Record frame timing, control reachability and the time until a spawn is visible at the same marker. Repeat after returning through a gate, changing orientation and resuming a session. Include a second and third player for the scheduled hunt and two pairs for duels. Ask for the game revision, device, graphics mode, place and approximate time. Keep diagnoses private. Log verified outcomes and unresolved questions in the [feedback record](../../mobile/play/closed-test-feedback.md).
