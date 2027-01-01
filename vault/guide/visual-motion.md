---
type: note
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Characters, motion, effects and light

[Adjust recovery, body motion and speech in Blender](blender-sync.md#rehearse-a-change). The [catalogue](visual-catalogue.md) identifies the editable parts of these generators. Use the event paths below for timing and final playback.

[Editing matrix](visual-editing.md) · [Locations](visual-worlds.md) · [Source index](visual-index.md) · [Verification](../design/visual-authoring.md)

## A spell you can tune now

1. On a disposable solo character open **Spellbook (K)** and select an available spell. Record its selected colour, animation and rune. Try Fireball with **Jade** and **Spiral**. The panel draws a CSS sigil with twelve traces. Close it and cast in a clear area to check the actual trail and impact.
2. Compare **Original**, **Jade**, **Amber**, **Violet**, **Crimson**, **Frost** and **Classic**, **Spiral**, **Shatter**. These are real per-spell character choices, 18 colour/style combinations for each of five spells. Keep the rune fixed. Runes affect combat. [Panel](../../src/client/expansion.js) `spellDetail` sends `hue:i:n` and `style:i:n` through [simulation](../../src/core/sim.js). Reopen to check confirmation. Select the old values to undo.
3. For body movement, open **Combat Codex → Your mage → Fireball**. Drag to turn, replay at half speed and normal speed. Enemy entries have attack studies. This [portrait preview](../../src/client/codex/field-codex.js) cannot change joint keys, retime a hit or guarantee full world effects. Close to leave the study.
4. To request less wrist roll, mark the tip at 175 and 300 ms. The [worked example](handcraft.md#4-settle-the-wrist-after-fireball) changes the fourth Fireball recovery value only. Check both elbow and tip against the unchanged early pose. Keep the cooldown and release position fixed.

The [local browser replay](../../tests/hunts-browser.mjs) used Jade, Spiral and the Potency rune, saved, reloaded and cast Fireball. Its 1.92 s cooldown reflects Potency. For a colour-only experiment leave the old rune selected. The [Codex check](../../tests/codex-browser.mjs) covers five standard studies. [DD-020](../requirements/DD-020-combat-detail.md) covers the extra personal study.

## Which part owns the look?

All builder names below link through the [render index](visual-index.md#rendering). [Blender studies](blender-sync.md) sample generated poses. [Direct editing](direct-art.md) supports vertex corrections, three-influence weights, wrist recovery curves and selected material inputs. Full replacement rigs, clips and arbitrary shaders require developer work.

| Family | What a player can inspect | Source controls and exceptions |
| --- | --- | --- |
| Six mage appearances | **C → Appearance**, three lineages × two bodies | [Profile](../../src/core/mage-profile.js) 19 skull rows, [features](../../src/render/actors/features.js) `profile`, `cheeks`, `softTissue`, `stageSculpt`. [Mage head](../../src/render/actors/mage-court.js) hair locks, plait, beard and adornment. `dark-elf` ears, hair and jewellery, `dwarven-groom` head and beard. [Three paintable atlases](visual-editing.md#image-matrix) affect pigment |
| Eyes, skin and speech | Blink, gaze, portrait and conversation | [eyes](../../src/render/actors/eyes.js) `mageEye`, `townEye`, lids, pupil and brow. `dermis`, `visages`, `surface-detail` supply lighting and pigment. [expression](../../src/render/motion/expression.js) `articulation`, `syllables`, `glance`. Creature faces also use `portrait` skull, specter and helm detail |
| Bones and body | Same pose at close and distant detail | [actors](../../src/render/actors/actors.js) `rigNames`, `skeleton`, `Suit.grid` and `stageOutfit`. 30 base slots, 37 mage slots including five [casting fingers](../../src/render/actors/casting-hand.js), 32 with pendants on Abyss 0/3. Keep joint order, bind pose and normalized weights. `fin±1` can carry braid or bow. The mage tip under `hand1` is (0, 1.095, 0.022) m. Other rigs have different offsets |
| Eight armor and eight staff entries | **I** to equip owned gear, mirror for views, **Y** for schools | `ARMORS`, `WEAPONS` own identity and bonuses. `fabrics`, `jewels`, `staff`, `oathStaff`, `relic`, `cloak`, `limbs`, `vestments`, `regalia` own shape and trim. `cuirass`, `plating`, `armorer`, `field-harness`, `heraldry`, `shipwreck-gear` add details. Keep tier indices, garment index boundary, school dye and mantle flags. Inspect the weapon in Full figure |
| Residents, traders and walkers | Streets, shop, conversation, quest and travel markers | 36 [people](../../src/render/actors/people.js) records plus six explicit `residents` entries in actors. Tune cloth, lining, skin, hair, iris, stone, height, width, jaw, brow, nose, cut, hat, dress and tool where defined. [Streets](../../src/world/streets.js) 21 walks, [market life](../../src/world/market-life.js) 14 workers, [regional rosters](visual-worlds.md#the-nine-expeditions) reuse rigs. A stop index can override placement. `elder-preview` prepares elders |
| Four base enemy kinds | Codex, then compare actual wind-up | `BESTIARY` wraith, knight, archer, warden. [actors](../../src/render/actors/actors.js) `buildActor`, `warGear`, `helmet`, `huntRegalia`, `regent`, `dungeonColor`. `warbands`, `guard`, `hunter` and `field-harness` vary equipment. Basic field ranks clamp to 0–2 on eligible rigs. Two cave courts, three rift mantles, six under-court records and three hunt palettes share parts |
| Regional bosses and guards | Compare entrance, warning, attack and recovery | [expeditionCast](../../src/render/actors/expedition-cast.js) chooses variant, accent, ward or Abyss ID. Eirn Vessa, Orsava kiln/Azra, Norrveil cantor/Hadrun, Selka Vessa/Hadrun, Dhoram cantor/4, Lethra kiln/Azra, Avara 3/0, Mireth 1/2, Othrys 4/5. Also sailor, frost guard and mirror hound. Check `bride`, solar/northern/foundry/avara/mireth/othrys regalia and river finish. Editing a shared boss affects multiple places. Verify both original and reuse |
| Quadrupeds, wildlife and wagon | Watch planted feet, turn and pause | [quadruped](../../src/render/actors/quadruped.js) `trot`, scale, legs, [paw stance](../../src/render/motion/paw-stance.js), `beast-anatomy`, `mirror-hound` and `hadrun` with echoes. Separate [fauna](../../src/render/world/fauna.js) builds harts and ravens, 25 deer runs and generated rook flights. [Wagon](../../src/render/world/wagon.js) wheel, tent, driver and horse follow caravan distance |
| Ground loot, vessels and debris | Inspect intact, hit, reward, removal and return | [breakables](../../src/core/breakables.js) 22 crates, 23 casks, 50 mana and 126 urns. Position, kind, scale and persistent slot. [Art](../../src/render/world/breakable-art.js) oak palette, clay, vessel, capacity 192 and 3.8 s fragment lifetime. Repair 120 s. [View](../../src/render/view.js) `dropMesh`, flask, cork, wrapping and seal. [Drop lifetime](../../src/core/ground-loot.js) 120 s is independent of particles |

### Motion and material controls

* **Walking, turning and contact.** [motion](../../src/render/motion/motion.js) `cadence`, `strideClock`, `locomotion`, `footfall`, `footPlant`, `weightShift`, `shoulderGirdle`, `drapery`, `pinions`, `followThrough`, `attackTrack`, `reaction` and `combatFootwork`. `pose-transition` blends and turns, `joint-rotation` applies relative rotation. [Leap](../../src/core/leap.js) peak 1.48 m, jump delay 1.65 s and 0.72 m airborne threshold also affect sweep contact. Keep [ground sampling](../../src/render/ground-sampling.js) and network [presentation](../../src/render/presentation.js) separate from the simulated position.
* **Special actions.** `choreography` controls hand targets and bow brace, `casting-hand` controls finger hinges, `schoolPose` changes posture. Inspect `duel-motion`, `abyss-motion`, `river-motion` (boots and immersion), `foundry-motion`, `lunar-motion`, `avara-motion` (pendants), `mireth-motion` and `othrys-motion` for phase-specific overrides. Bride, solar, northern and Hadrun motion also lives beside those models. `motion/film.js` is a screen pass.
* **Surface.** [MeshBuffer](../../src/render/actors/mesh-buffer.js) stores attributes. [Contact shadow](../../src/render/actors/contact-shadow.js) bakes shelter. `actors.weave` generates 256² detail from seed 84651. [finishShader](../../src/render/actors/surface-detail.js) combines finish codes, relief, highlights and bounce in bind space. Standard GLB materials do not supply these attributes. [Pattern cache](../../src/render/actors/pattern-cache.js) has a 16 MiB idle limit. Preserve cache inputs and shared ownership. [Inspection](../../src/render/inspection.js) shares buffers and clips the draw range. Check compact indices, cold [arrival figures](../../src/render/actors/arrival-figure.js), staged replacement, costume eviction and the second wearer.
* **Scenery.** [Masonry](../../src/render/world/masonry.js) batches `box` and `drum` by 11 material keys. The six [map pairs](visual-editing.md#surface-recipes) use UV scale and roughness. Cloth/banner add a normal, metal uses roughness 0.38 and metalness 0.52, dark and glow are separate. Check `patina`, `granite`, `contactFooting`, plot fade, lamp cover, [visibility](../../src/render/world/visibility.js) instance ranges and shadow silhouettes. A glowing surface and a point light have separate costs.

## Combat clocks and event matrix

The five [gesture times](../../src/core/spell-duration.js) are visual. The base cooldown is from [SPELLS](../../src/core/sim.js), before modifiers. [Casting motion](../../src/render/motion/choreography.js) reads elapsed fraction `1 − cast`. Its recovery envelope begins at 49%, peaks at 67.5% and ends at 96%. [Cast light](../../src/render/palette.js) peaks at remaining fraction 0.54, or 0.61 for Tempest.

| Index and spell | Gesture in ms | Base cooldown in s | Default colour |
| --- | ---: | ---: | --- |
| 0 Arc Bolt | 328 | 0.34 | #78bcff |
| 1 Fireball | 451 | 1.6 | #ff6b25 |
| 2 Frost Nova | 611 | 6 | #94e9ff |
| 3 Blink | 299 | 3 | #cd8dff |
| 4 Tempest | 741 | 9 | #b3bdff |

[Main](../../src/main.js) queues feedback and passes events to [view](../../src/render/view.js). In `assemble`, the duel peer or a distance under 31 m qualifies for `respond`. The table groups **31 event names** explicitly handled there. Eligibility, state, quality and missing actors can suppress individual effects. Network anticipation can start a gesture. Effects and projectiles wait for confirmation. Persistent warnings also use replicated state when an event was missed.

| Events | Where to tune the picture | Gameplay boundary |
| --- | --- | --- |
| cast, attack | `respond`, [spell effects](../../src/render/spells/spell-effects.js) cast, sweep and `styleMissile`, [weapon trail](../../src/render/spells/weapon-trail.js). Charged seal 0.48 s, paired streaks 0.29 s, halo 0.34 s. Sweep needs quality ≥1 and excludes Blink for mages | `tickEnemy` sets target, radius and wind-up. Base delays in seconds are wraith 0.4, knight 0.8, archer 0.58, warden 1.15. Fan 0.65 and knight sweep 1.1 are exceptions. Check cancellation, freeze, hit and miss |
| ward, parry, riposte | [Duel effects](../../src/render/spells/duel-effects.js) pose and yaw, [duel motion](../../src/render/motion/duel-motion.js) | [Arena](../../src/core/arena.js) decides frost ward, parry and counter. Offer 30 s, countdown 3 s, fight 90 s |
| rift, weave | [Rift effects](../../src/expeditions/rifts/rift-art.js) stage, gate, tether and eruption | [Rifts](../../src/expeditions/rifts/rifts.js) opening 2 s, warning duration 1.95/1.8/1.6 by site, pulse interval 2.4 or 1.6 on wave three. [Three weaves](../../src/core/attunement.js) have a 5 s window |
| signature, chain, meteor | [Ritual FX](../../src/render/spells/ritual-fx.js) clock hands, ice opacity and shards. [Crystal](../../src/render/spells/crystal.js) geometry. Meteor Choir, Winter Crown, Pale Host, Forked Heaven, Crimson Pact and Borrowed Hour | [Disciplines](../../src/core/disciplines.js) and [rites](../../src/core/rites.js) own cost, 22 s base timer, targets and repeated damage |
| fire, storm, nova, level, slam, revive, seal, summon | `pulse` halo/ring/glyph 0.39/0.56/0.72 s, impact style, six rising lines for level and seal. [Sorcery](../../src/render/spells/sorcery.js) lightning, ribbon, streams, shockwave. [Spray](../../src/render/spells/spray.js) count, radius and lifetime | Keep blast centre and event radius. Default display radius 2.3. Changing spray reach cannot expand a hit |
| hit, potion, death, blink | `hitAngle`, numbers, reaction, shake, death spray (64 particles, 0.89 s), origin and destination pulses | [Sim](../../src/core/sim.js) owns health and relocation. Recheck old and new position after reconnect |
| travel, claim, dungeon, wing, hunt, hunted | Travel or claim pulses 2.4, hunt pulse 3.8, portal and scroll or hunt tint | The travel action, encounter result and clock establish the destination or reward |
| shatter, xp, gold | `rubble.hit`, mana label, local XP/gold aggregation within 0.29 s | Verify inventory and drops separately. A merged number can cover several awards |

**Other feedback.** Trace `notice`, `purchase`, `upgrade`, `loot`, `quest`, `riftReward`, `war`, `vigil`, `spire`, `reborn`, `restart`, `continue` and `win` through the simulation, [feedback and panel refresh](../../src/main.js). Some are state transitions without bespoke 3D art. `organ` and `toll` have [sound handlers](../../src/audio/sound.js). Check the corresponding visible instrument and text muted. Network, menu and browser events are outside the 31-name count.

## World time

| Schedule | What to keep synchronized |
| --- | --- |
| [Almanac](../../src/core/almanac.js) starts at 06:45, 30 s per hour, 720 s per day | Ashwing 08:00, Mire Queen 16:00, Nightglass midnight. Compare H, map and spawn. [Vigil](../../src/world/vigil.js) cart visible 06–19, outbound from 11:30, road trouble 12–15, moon from 21, alternating threatened town. [Siege](../../src/core/siege.js) invitation 60, preparation 4, defense 120, grace 25 seconds |
| [Climate](../../src/world/climate.js) front hours 0/3/6/9/12/15/21, six sky labels, 20 s fade | Fog, snow, clear, rain, storm and blood. Check even-day substitutions, snow line, dry Orsava, river and bridge rules, indoor override and 80 m province edges. Use `weatherAmount` for mixtures. See [regional clocks](visual-worlds.md#the-nine-expeditions) for exceptions |
| **Local 0.43** [regional hunts](../../src/core/regional-hunts.js) | First slot 157.5 s, then every 240 s in index order 1,6,2,7,3,8,4,9,5. Nine sites reuse three hunt looks. Spawn check at quarter-second crossings, nearest living mage >5 and ≤32 m, release beyond 48 m. Check [guide](../../src/client/regional-guide.js), map, accent and framing |
| **Local 0.43** [tombs](../../src/core/tombs.js) and [patrols](../../src/world/road-patrols.js) | 20 rear formations of five, Warden at room centre X and Z −104. Recovery 180 s via [bossReturn](../../src/core/raid-party.js), ×4 in public rooms. 104 patrol routes, 12 per mainland and four per island. [Hordes](../../src/core/hordes.js) adds two scouts per route. Moving a fork changes homes, encounters, streaming and saved positions |

## Sky, camera and frame cost

| Family | Code controls | How to compare |
| --- | --- | --- |
| Sun, moon, clouds, fog, precipitation and lightning | [Sky cycle](../../src/render/sky-cycle.js), [cloud sampling](../../src/render/sky-clouds.js), [fragment colour](../../src/render/sky-shader.js), [atmosphere](../../src/render/weather.js) `orientKey`, near/far and flash. [Squall](../../src/render/world/squall.js) 5,200 seeded drops. Full/light/minimal densities 1/0.15/0, wisps 15/5/0, motes 480/144/0. Automatic also uses 0.71 and 0.39 | Compare dawn, storm, cloud occlusion, eclipse and an indoor cut at a fixed quality. Keep hazard marks legible at minimal |
| Local lights and surfaces | [View](../../src/render/view.js) directional key, hemisphere, staff and pooled lights. [Daylight](../../src/render/daylight.js) windows and dome, [fire](../../src/render/world/fire.js) turbulence and `fireTime`, [probe](../../src/render/probe.js) reflections, [light shafts](../../src/render/lightshafts.js). [Portrait](../../src/render/conversation.js) lights have independent `key`, `at`, `sky`, `rim`, `power`, `fire` | [Light budget](../../src/render/frame-budget.js) mobile below 1 gives two fires and one missile, otherwise four and three. Check shadows and unlit glow separately |
| Camera and targeting | [Camera rig](../../src/render/camera.js) yaw, pitch, overhead blend and retreat, [lens clearance](../../src/render/lens-clearance.js), `terrainAim`. Near 0.25, field 39°–55°, zoom 0.52–1.24, initial 0.73 mobile below 1 or 0.96 otherwise. Hunt framing within 18 m, separate Abyss direction | Turn behind tree and wall, switch P, aim at ground, resize, then teleport. Check labels, fade and shot again. [Controls](../../src/client/controls.js) share yaw with movement |
| Film, shadows and streaming | ACES exposure 1.13. [Film](../../src/render/motion/film.js) HDR needs float support, non-mobile fine input, high quality and both pixel checks ≤3.4 million. [Shadow targets](../../src/render/shadow-target.js), [programs](../../src/render/shadow-programs.js), [adaptive recovery](../design/adaptive-recovery.md). [Vale tiles](../../src/render/terrain-cache.js) 24 m, 43² samples, 42-tile limit | Compare same path, first visit, return, turn and crowd. Check [frame time](frame-time.md), p99, worst frame, draws, triangles, textures and geometries including shadow and film passes. Count portrait separately. Record real hardware and desktop emulation separately |

[Back to editing choices](visual-editing.md) · [Missing editor capabilities](../design/visual-authoring.md#proposed-tools-in-order)
