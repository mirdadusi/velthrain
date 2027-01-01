---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# Reading the regional hunt calendar

[DD-095](../requirements/DD-095-regional-guide.md) extends the [world atlas](world-atlas.md). A traveller can use the clock to plan ahead, the atlas to compare roads and ferries, and the local map to walk. The journal and charts consume simulation data. They never reserve a fight or issue a travel action when opened. Existing travel, practice and quest keys stay intact.

## Clock and combat

Keep all three Vale portraits and their scrolls. Scope the return and rest instructions to the Vale. Follow with the regional hunt window and a folded timetable covering all other lands. Show the land, road name, opponent, level and opening day and hour. Distinguish time until opening from time until expiry. Mark a cleared window even if the body and its guards have left the local view. The window ends in combat too. The next entry must be visible while the current one is open. Keep the public ward reminder. The badge on the clock continues to count living Vale scroll destinations.

Times are simulation seconds. Solo menus pause the clock and online menus update with the host. A reload reconstructs the display from the current save or projection. Keep translations and the open state of disclosures on the client. A remote plan needs only the march names and the shared calendar. Do not fetch a distant entity or prepare terrain to list a time.

## Planning an approach

In the journal compare both gate estimates with the active countdown. Use measured ordinary walks from each gate to avoid pathfinding on distant terrain. Show the local land's own countdown in the journal and map, even while a different land is open. Estimate the local walk over the actual guide path to the 16 m stop using 5.8 m/s with a small allowance for turns. Report an unavailable route explicitly. Keep this information advisory. Walking can be interrupted, a rival party may claim the boss first and a remote estimate excludes the trip to the gate.

If fewer than 60 seconds remain for the encounter after walking, or the slot is claimed, show the next opening in the same land. The existing journal also shows the next land in the rotation. On the local road give one reminder per upcoming slot when it is time to walk plus a minute to assemble. Skip combat and menus. Check only the current march, throttle route checks and keep the reminder in local memory. No simulation event, game save or recurring network update is needed. See [measurements and limitations](../evidence/hunts-0440.md).

If a restored fork retires while its route is pending or underway, discard only that guide. Prompt the traveller to reopen the map and choose the clearing. A player already within the 16 m stop receives the local timing and spacing rule. No interaction key activates the boss.

## On the ground

- Follow the [marked clearing](regional-hunts.md#approaches) near the middle village. The central map shows a boss marker and a separate walking guide. Stop 16 m short, within the 32 m approach and clear of the 5 m spawn exclusion. The boss marker follows the live opponent. An active 0.43 save keeps the old fork and its approach until the attempt ends. The combat objective shows the countdown. Stepping beyond 48 m with the last living visitor resets an unfinished fight.
- A folded section of the road map lists [patrol trails](road-patrols.md), their level pairs and distances. Pink rings mark the four central forks on each road chart and the eight outer forks on each mainland province chart. Walk to within 12 m of the patrol home or stay on the trading route. Walking can end on combat as before. No guide promises safe passage into a fight.
- In the [inner tomb](necropolis.md#guardian-of-the-rear-tomb), follow the existing rear pack guide. Display the five seals, guardian level, arrival rule and cooldown on the local chart. The progress belongs to that room. Once awake, the guardian replaces the rear pack symbol. Leave the ward, crypt, road and province route numbers unchanged.

The [client](../../src/client/regional-guide.js) resolves the current and local appointments directly. Replace the timetable only at a change of slot or retirement of a saved fork. Keep the details element mounted, including focus and expansion state. The local level can change at rollover. Neither the calendar nor a marker grants participation. The journal explains that summoned guards in both new fights pay no separate reward.

Check all ten road maps and twenty crypt maps in [the examples](../../tests/regional-guide-steps.js). [Calendar and chart tests](../../tests/regional-guide.test.js) compare every opening over ten circuits, simulate a victory and a rollover with the panel open and check all 113 new destinations from both gates. Check the fresh journal, staged arrival, walking, reload and narrow layout with [the browser journey](../../tests/regional-browser.mjs). A simulated touch viewport does not measure phone controls or real device cost. See [0.43 results](../evidence/world-0430.md).
