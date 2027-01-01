---
type: decision
project: '[[vault/projects/velthrain]]'
area: Combat
status: active
---

# Regional clearings

[DD-092](../requirements/DD-092-regional-hunts.md) addresses the [0.42 survey](../evidence/world-0420.md#coverage-by-area). All three scheduled opponents were near Sanctuary. Public arrivals could be 28 minutes apart. The new clock offers one regional window every four minutes in every mode. A given trail gets only one opportunity in 36 minutes. The original three bosses can coexist and keep their persistent slots, quest flags and Hunt scroll destinations. Reach the new sites on foot via normal gates or ferries. The map uses the same home as combat.

## Calendar

Day 1 starts at 06:45. Noon is 157.5 seconds into play. Each slot spans eight world hours (240 seconds), including the start and excluding the end, using the same rounding tolerance as the Vale. No backlog accrues while empty. Public recovery applies elapsed time. The solo clock pauses in menus. Rest can skip a window. Closing time wins over an incoming hit.

| Slot | First opening | Land | Nearest middle village | First level |
| ---: | --- | --- | --- | ---: |
| 0 | 1 · 12:00 | Eirn | Netters’ Rest | 17 |
| 1 | 1 · 20:00 | Lethra | Rimeglass | 67 |
| 2 | 2 · 04:00 | Orsava | Glassford | 27 |
| 3 | 2 · 12:00 | Avara | Windpost | 77 |
| 4 | 2 · 20:00 | Norrveil | Winterholt | 37 |
| 5 | 3 · 04:00 | Mireth | Yewford | 87 |
| 6 | 3 · 12:00 | Selka | Tern Mill | 47 |
| 7 | 3 · 20:00 | Othrys | Anchor Hill | 97 |
| 8 | 4 · 04:00 | Dhoram | Bellstone | 57 |

The first circuit uses the seventh level in each ten-level land. Advance by three positions modulo ten on every return to visit each level exactly once, including 17–19 and 62–100. The lands alternate between lower and upper bands to spread endgame starts across the circuit. Reuse the three named Vale opponents and their attack patterns. Give each the full Warden health budget, independent of cycle and nearby gear. A road boss and its two flanks own separate combat IDs from their Vale counterparts.

## Approaches

All nine previous western approaches took longer than a full window. Move the marker and spawn together. Use a clearing near the middle village with 18 m of clear attack lines, at least 85 m to trading roads, 90 m to patrol centres and 95 m to gates, villages, courts and camps. Keep both ordinary gate walks under 165 seconds to leave a party time to assemble and attack. Compare [routes, clearance and combat](../evidence/hunts-0440.md) separately. Follow the [local guide](regional-guide.md#planning-an-approach) from the map.

Accept an active 0.43 home only at the exact former coordinates for its current slot, alongside the normal level, identity, ownership and proximity checks. Derive a temporary calendar field `regionalFork` from that verified home on restore. Its land number selects the old marker and matching approach. Keep the same boss, wounds, guards, projectiles and claim ledger. A reset, victory or expiry removes the exception. Future attempts use the clearing. No ordinary save or frame needs this field. A public calendar never carries coordinates or combat identities. Roll back with a paired pre-upgrade snapshot and host after reconciling later progress.

## Recognising the boss

Reuse the named hunt’s existing helm, colour, silhouette and framing within 18 m. Choose the [shared costume](../../src/render/actors/expedition-cast.js) by combat pattern. Only a Vale spawn carries the hunt index for travel and vows. Tomb guardians keep the standard Warden silhouette. Preserve [mobile detail](rig-construction.md), existing mesh caching and fade distances.

## Lifetime and ownership

Check both the saved post and the position of each regional or tomb guard. Allow 40 m from its own post for the 22 m chase, movement and knockback. A misplaced guard cannot resume an attack in another land. Drop it and its shots without paying a kill or removing a valid sibling.

Check the single scheduled site against living visitors at quarter-second intervals. Keep the calendar independent of terrain construction. Do not generate any of the nine landscapes to discover an empty site. Spawn at 5 < nearest distance ≤ 32 m. At 48 m a visitor still holds a wounded boss. Beyond it retire the attempt with no reward. A full reset is available within the same unclaimed window. Empty server clock advancement keeps a saved encounter dormant until its deadline or the next occupied check. Victory records the absolute slot. A new journey cannot replay that award during the window.

[Public combat](raid-parties.md) requires three live, nearby attackers in twelve seconds. At 55% health summon two same-level guards once. Their owner is the individual boss ID. Retire only that owner's guards and hostile shots at victory, abandonment or expiry. Apply this to rear tombs too. Deny independent XP, loot, Spoil or quest progress on these guards so a reset cannot farm them. Pay normal [boss rolls](grouped-loot.md) once to eligible mages. Neither the regional visit nor the rear guardian clears the Spire, grants its guaranteed armour, consumes a Vale bounty or finishes an expedition.

The v2 checkpoint can omit the new state. Restore wounds, guards, hostile shots and damage claims while an encounter remains valid. Rebuild public ward participation by striking again. Reject duplicate or impossible live slots. Share the calendar and last victory globally, keep combat positions and effects local to the march cell. Invitation parties retain their full view. Roll back with the paired 0.42 host and pre-change snapshot before admission. Reconcile later writes first.
