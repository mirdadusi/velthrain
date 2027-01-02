---
type: project
status: active
categories: [Realm, Combat, Art, World, Engineering]
tags: [velthrain, sdd, bdd, tdd]
---

# Velthrain

**[Alpha feedback patch 0.45.2](../evidence/rollout-0452.md)** · [Release checks](../requirements/DD-081-release.md) · [Android test route](../../mobile/play/closed-test-feedback.md)

**[Phase 19 · Tablet frame time and image quality](../evidence/phase-19.md)** · [0.45.2](../evidence/rollout-0452.md) includes [resolution recovery](../design/adaptive-recovery.md), [lighting and visibility](../design/renderer-pacing.md#tablet-frame-budget), the [mage silhouette](../evidence/phase-19.md#white-outline-on-the-local-mage) and the [device check](../guide/frame-time.md#measure-one-minute-on-a-tablet).

**[Phase 18 · Steering during a delayed update](../evidence/phase-18.md)** · Included in [0.45.2](../evidence/rollout-0452.md) covering [rapid turns](../design/walk-continuity.md#rapid-steering) and [stick release](../design/delivery-timing.md#isolating-a-pause).

**[Alpha feedback patch 0.45.1](../evidence/rollout-0451.md)** · [Release checks](../requirements/DD-081-release.md) · [Android feedback route](../../mobile/play/closed-test-feedback.md)

**[Phase 17 · Choosing a mage and walking through delays](../evidence/phase-17.md)** covers [separate journeys](../requirements/DD-056-characters.md), [cloak motion](../requirements/DD-049-motion.md), [movement](../requirements/DD-070-responsiveness.md) and [transport checks](../design/delivery-timing.md#isolating-a-pause).

**[Phase 16 · Delayed updates and movement recovery](../evidence/phase-16.md)** covers [delivery timing](../requirements/DD-008-delivery.md), [walking](../requirements/DD-070-responsiveness.md) and [browser event age](../guide/diagnostic-reports.md#browser-event-age).

**[Phase 15 · Crowds and the Crypt](../evidence/phase-15.md)** compares callback delays, [mobile visibility](../requirements/DD-050-displays.md) and [cold masonry](../requirements/DD-060-crossings.md) with Phase 14. See the [touch check](../guide/frame-time.md#repeat-the-opening-on-a-touch-layout).

**[Phase 14 · Cold entry and WebKit](../evidence/phase-14.md)** compares the development branch with the [hosted game](../evidence/rollout-0450.md). Follow [ground ownership](../requirements/DD-054-streaming.md), [startup](../requirements/DD-059-arrival.md) and [cave geometry](../requirements/DD-060-crossings.md).

**[Previous release 0.45.0](../evidence/rollout-0450.md)** · Web revision `tVsQAa3L` and [closed Alpha 4500](../evidence/rollout-0450.md#android) are the upgrade baseline.

**[0.45.0 local web candidate · Phase 13](../evidence/candidate-0450.md)** brings together [regional play](../evidence/world-0440.md), [visual authoring](../requirements/DD-097-visual-sync.md), [first entry](../requirements/DD-059-arrival.md) and [upgrade checks](../design/release-checks.md#local-045-rehearsal). Start with the [rapid entry comparison](../evidence/candidate-0450.md#earlier-cave-preparation), [offline Blender checks](../evidence/candidate-0450.md#workshop-readiness), the [device route](../evidence/candidate-0450.md#device-route) and the remaining release gates.

**[First arrival in the world · 0.44.0](../evidence/snapshot-0440.md)** traces a WebKit pause from the [first snapshot](../requirements/DD-059-arrival.md) through [scene assembly](../design/renderer-pacing.md#assembling-the-selected-spawn). Includes the controlled comparison and [physical device checks](../evidence/snapshot-0440.md#device-checks).

**[Texture uploads and reflection filtering · 0.44.0](../evidence/graphics-entry-0440.md)** links the [entry requirement](../requirements/DD-059-arrival.md) to [first scene preparation](../design/renderer-pacing.md#preparing-the-first-scene), paired graphics traces and [physical device checks](../evidence/graphics-entry-0440.md#device-checks).

**[Loading pauses and time to play · 0.44.0](../evidence/entry-0440.md)** covers the [first scene](../design/renderer-pacing.md#preparing-the-first-scene), paired WebKit and Chrome timings and [physical device checks](../evidence/entry-0440.md#device-checks).

**[First entry · 0.44.0](../evidence/loading-0440.md)** links [DD-059](../requirements/DD-059-arrival.md) to [sound activation and initial reflections](../design/renderer-pacing.md#preparing-the-first-scene), paired browser measurements and physical device checks.

**[CPU scheduling and standing frames · 0.44.0](../evidence/scheduling-0440.md)** connects [DD-027](../requirements/DD-027-repository.md) to the [preview test command](../design/architecture.md#testing-beside-the-preview) and [DD-050](../requirements/DD-050-displays.md) to [exact camera probes](../design/ground-sampling.md#standing-still) and [standing controls](../design/renderer-pacing.md#standing-controls). See [device checks](../evidence/scheduling-0440.md#device-checks).

**[First turns and impacts in WebKit · 0.44.0](../evidence/webkit-0440.md)** covers [DD-059](../requirements/DD-059-arrival.md) and [DD-074](../requirements/DD-074-tree-sightlines.md). See the [loading decision](../design/renderer-pacing.md#first-use-on-a-turn), [test procedure](../guide/frame-time.md#first-turn-and-impact) and [device checks](../evidence/webkit-0440.md#device-checks).

**[CPU pauses and browser timing · 0.44.0](../evidence/timing-0440.md)** covers [DD-006](../requirements/DD-006-capacity.md), [DD-050](../requirements/DD-050-displays.md) and [DD-077](../requirements/DD-077-zones.md). Compare the [host search](../design/world-zones.md#isolated-travellers) and [browser measurements](../guide/frame-time.md#reproduce-the-problem).

**[Lost waymarks · 0.44.0 local evaluation](../evidence/world-0440.md)** links the [two gate approaches](../evidence/hunts-0440.md), [trail signs](../evidence/forks-0440.md), [DD-096](../requirements/DD-096-discoveries.md) and the [32 discoveries](../evidence/discoveries-0440.md), [battle messages](../design/ADR-003-delivery.md#changing-battle-records) and [measured costs](../evidence/performance-0440.md). [English route](../evidence/world-0440.md#tester-route) · [Český postup](../evidence/world-0440.md#český-postup)

**[Returning to a character · Phase 12](../evidence/character-return.md)** · [DD-067](../requirements/DD-067-return-loading.md) · [Mobile reuse](../design/terrain-streaming.md#returning-to-a-character) · [Walkthrough](../guide/safe-return.md#repeat-a-mobile-return)

**[Repeated travel and mobile memory · Phase 11](../evidence/session-pressure.md)** · [DD-050](../requirements/DD-050-displays.md) · [DD-054](../requirements/DD-054-streaming.md) · [Phone walkthrough](../guide/frame-time.md#extend-the-test-to-twenty-minutes)

**[Browser timing and sustained mobile play · Phase 10](../evidence/callback-pacing.md)** · [DD-050](../requirements/DD-050-displays.md) · [Device walkthrough](../guide/frame-time.md#read-the-longest-interval) · [Clock and GPU ownership](../design/renderer-pacing.md#timing-the-longest-interval)

**[Crowded play and frame spikes · Phase 9](../evidence/crowd-pacing.md)** · [DD-050](../requirements/DD-050-displays.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Reproduce the crowd](../guide/frame-time.md#crowd-and-outfit-changes) · [Read a Blender comparison](../guide/art-compiler.md#reading-the-timings)

**[Production art · Phase 8](../guide/art-compiler.md)** · [DD-097](../requirements/DD-097-visual-sync.md) · [Compiler and budgets](../design/art-compiler.md) · [Browser comparisons](../evidence/art-compiler.md). Check a draft at Low and Ultra before acceptance.

**[World workshop · Phase 7](../guide/world-workshop.md)** · [DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/world-workshop.md) · [Evidence](../evidence/world-workshop.md). Paint tiles and local terrain, stage modules and lights, and key daylight or the Abyss entrance.

**[Character workshop · Phase 6](../guide/character-workshop.md)** · [DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/character-workshop.md) · [Measured costs](../evidence/character-workshop.md). Key skeletal actions, sculpt expressions and author replacement staves and chest badges.

**[Blender Workshop · Phase 5](../guide/blender-workshop.md)** · [DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/blender-workshop.md) · [Local checks](../evidence/blender-workshop.md). Save a draft, compare and play it locally, then accept or undo a reviewed batch.

**[Direct editing in Blender](../guide/direct-art.md)** · [Sliders and colours](../guide/blender-sync.md) · [Control catalogue](../guide/visual-catalogue.md) · [DD-097](../requirements/DD-097-visual-sync.md) · [Design](../design/direct-art.md) · [Local results](../evidence/direct-art.md). Edit bind geometry, paint skin weights, shape wrist recovery and adjust supported material nodes.

**[Visual editing matrix](../guide/visual-editing.md)** · Find [a location or encounter](../guide/visual-worlds.md), [a character, spell or camera](../guide/visual-motion.md), [a source file or asset](../guide/visual-index.md) or [the verification record and proposed tools](../design/visual-authoring.md). Start with [DD-068](../requirements/DD-068-prism.md) before bringing a model into the workshop.

**[World performance · 0.43.0 local](../evidence/performance-0430.md)** covers [DD-008 and the wire format](../design/ADR-003-delivery.md#position-updates-on-the-marches), [DD-077 and public visibility](../design/world-zones.md#looking-up-a-busy-march), [movement and saves](../evidence/simulation-0430.md), [terrain, route times and empty space](../evidence/world-scale-0430.md) and [the verification route](../guide/world-testing.md#measure-an-expanded-world).

**[Regional encounters · 0.43.0 local evaluation](../evidence/world-0430.md)** connects [DD-092 and the rotating schedule](../requirements/DD-092-regional-hunts.md), [DD-093 and the twenty tombs](../requirements/DD-093-tombs.md), [DD-094 and the trading routes](../requirements/DD-094-road-patrols.md) and [DD-095 and the bilingual guide](../requirements/DD-095-regional-guide.md). Follow [one fight](../guide/stability.md#trace-a-regional-fight), [repeat the tests](../guide/world-testing.md#regional-encounters) or [walk the route](../evidence/world-0430.md#tester-route).

**[World encounters and practice · 0.42.0](../evidence/world-0420.md#hosted-update)** links the [test strategy](../guide/world-testing.md), [monster survey](../evidence/monster-coverage.md), [boss calendar](../evidence/boss-coverage.md), [DD-091](../requirements/DD-091-practice.md), [arena catalogue](../design/practice-arenas.md) and [closed-test record](../../mobile/play/closed-test-feedback.md).

**[Mainland scale · 0.41.0](../requirements/DD-090-scale.md)** connects [the area calculation, village circuits and save migration](../design/mainland-scale.md), [regional measurements](../design/marches.md#regional-survey) and [local verification and hosted update](../evidence/mainland-0410.md#hosted-update).

**[The Living Continents · 0.40.0](../requirements/DD-089-continents.md)** links the [route table and authority rules](../design/living-continents.md), [atlas](../design/world-atlas.md), [multiplayer guide](../guide/network.md#cross-a-mainland-border), [save migration](../../tests/march-migration.test.js) and [local verification](../evidence/living-0400.md).

**[Overland travel · 0.39.0](../requirements/DD-088-marches.md)** connects [the regional survey](../design/marches.md#regional-survey), [DD-007](../requirements/DD-007-atlas.md) and [the world atlas](../design/world-atlas.md) to the [developer walkthrough](../guide/stability.md#trace-a-long-road), [walking test](../../tests/march-walk.test.js) and [local verification](../evidence/districts-0390.md).

**[Towns, tombs and open combat · 0.39.0](../evidence/districts-0390.md)** links [DD-084](../requirements/DD-084-open-combat.md) and [player targeting](../design/open-combat.md), [DD-085](../requirements/DD-085-raid-parties.md) and the [raid calendar](../design/raid-parties.md), [DD-086](../requirements/DD-086-districts.md) and the [settlement catalogue](../design/districts.md), [DD-087](../requirements/DD-087-disposition.md) and [peaceful creatures](../design/districts.md#disposition). Start with [a town gate](../guide/stability.md#trace-a-town-gate) and follow [the route underground](../design/necropolis.md).

**[Hunting grounds · 0.38.0](../evidence/hunting-0380.md)** links [DD-082](../requirements/DD-082-hunting.md), [shared packs and terrain](../design/hunting-grounds.md), [DD-083](../requirements/DD-083-grouped-loot.md), [drop tables and Dwarf salvage](../design/grouped-loot.md) and the [architecture walkthrough](../guide/stability.md#trace-a-training-fight).

**[Rendering · 0.37.5](../evidence/rendering-0375.md)** connects [visible arrivals](../requirements/DD-050-displays.md), [frame timing](../requirements/DD-070-responsiveness.md), [renderer scheduling](../design/renderer-pacing.md) and [the diagnostic guide](../guide/diagnostic-reports.md#reading-a-freeze).

**[Online walking · 0.37.4](../evidence/delivery-0374.md)** connects [DD-008](../requirements/DD-008-delivery.md), [DD-070](../requirements/DD-070-responsiveness.md), [movement prediction](../design/walk-continuity.md), [host measurements](../design/delivery-timing.md) and [the paired diagnostic](../guide/diagnostic-reports.md#paired-delivery-intervals). Use [the closed-test route](../../mobile/play/closed-test-feedback.md#28-december-2026--online-walking-in-0374) on the same connection and graphics settings.

**[Adaptive graphics · 0.37.3](../evidence/graphics-0373.md)** covers the [tablet timing decision](../design/adaptive-recovery.md#keeping-detail-during-a-short-interruption), [lighting and shadow stability](../design/travel-preparation.md#automatic-changes-during-play), [consent and event timing](../guide/diagnostic-reports.md#reading-a-freeze) and [browser test](../../tests/quality-switch-browser.mjs).

**[Save recovery and scheduling · 0.37.3](../evidence/save-recovery.md)** links the [interrupted Mac run](../evidence/qualification-0372.md#interrupted-day-on-28-december) to the [server and client walkthrough](../guide/stability.md#follow-a-delayed-save), [controlled pause tests](../../tests/progress-isolation.test.js) and [private stall measurements](../design/day-observation.md#diagnosing-stalls).

**[Closed-test follow-up · 0.37.3](../evidence/walking-and-loot.md)** connects [walking and camera motion](../design/sustained-play.md#walking-through-delayed-updates), [terrain work](../design/terrain-streaming.md#walking-across-a-tile-boundary), [ground loot](../design/progress-commit.md#unclaimed-items-on-the-ground), [visibility](../design/moving-sky.md#longer-forecasts-and-a-clearer-road) and [diagnostic interpretation](../guide/diagnostic-reports.md#walking-and-world-updates). The earlier interrupted measurement predates these fixes. The merged change passed two hours. The full day remains open.

**[Hosted update · 0.37.2](../evidence/qualification-0372.md#hosted-update-for-closed-testers)** connects [DD-081](../requirements/DD-081-release.md) to [the release procedure](../design/release-checks.md), [menu focus](../design/menu-focus.md), [account safety](../guide/safe-return.md), [the system map](../guide/stability.md#follow-the-0372-checks) and the [decision by platform](../evidence/qualification-0372.md).

**Endurance follow-up** links the [Alderwick failure](../evidence/qualification-0372.md#alderwick-departure) to the [traveller controller](../design/realm-endurance.md#dodging-during-a-departure) and [DD-080](../requirements/DD-080-observation.md). Verify the complete sequence before recording a day.

**Existing characters and gameplay · 0.37.1** connects [faces and armor](../requirements/DD-005-gear.md), [combat cues](../requirements/DD-004-combat.md), [ground contact](../requirements/DD-049-motion.md), [weather fronts](../requirements/DD-035-moving-sky.md), [public defenses](../requirements/DD-073-field-combat.md) and [progression](../requirements/DD-012-ascent.md) to the [architecture map](../guide/stability.md#follow-the-0371-changes) and [comparative evidence](../evidence/polish-0371.md). The [endurance record](../evidence/stability-0370.md#two-hour-result-and-interrupted-day) belongs to the preceding candidate.

**Stability and performance · 0.37.0** starts with [the system map](../guide/stability.md), [client resource ownership](../guide/client-lifetime.md) and [room architecture](../guide/realm-architecture.md). [Repository boundaries](../requirements/DD-027-repository.md), [portrait memory](../requirements/DD-005-gear.md), [camera clearance](../requirements/DD-074-tree-sightlines.md), [durability](../requirements/DD-075-progress.md) and [continuous observation](../requirements/DD-080-observation.md) connect the [admission decision](../design/admission.md) and [day procedure](../design/day-observation.md) to [candidate evidence](../evidence/stability-0370.md).

**Finding your way and recovery · 0.36.0** connects [obstacle visibility](../requirements/DD-074-tree-sightlines.md) to [contact geometry](../design/tree-sightlines.md#walking-into-a-solid-object) and [render checks](../evidence/reliability-0360.md). [Capacity](../requirements/DD-006-capacity.md) and [operations](../requirements/DD-076-realm-ops.md) cover [increasing populations](../design/realm-ladder.md), [simulation timing](../design/simulation-trace.md) and the [day-long observation plan](../design/day-observation.md). [Recovery requirements](../requirements/DD-078-recovery-drill.md) link the [operator procedure](../design/realm-ops.md) and [recovery rehearsal](../evidence/recovery-0360.md).

**Multiplayer and world travel · 0.35.0** links [DD-077](../requirements/DD-077-zones.md), [public frames](../requirements/DD-002-frames.md) and [delivery](../requirements/DD-008-delivery.md) to [world ownership](../design/world-zones.md), [slow connections](../design/delivery-gateway.md), the [paired profile](../design/network-profile.md), [measurements](../evidence/networking-0350.md) and the [developer walkthrough](../guide/network.md).

**Extended exploration · 0.34.6** connects [tablet controls](../requirements/DD-003-controls.md), [lighting](../requirements/DD-051-lights.md), [terrain](../requirements/DD-054-streaming.md) and [waterfall travel](../requirements/DD-060-crossings.md) with the [sustained browser test](../design/sustained-play.md) and [measurements](../evidence/exploration-0346.md).

**Tablet recovery and light · 0.34.5** connects [DD-003](../requirements/DD-003-controls.md) to [tablet controls](../design/play-viewport.md), [DD-050](../requirements/DD-050-displays.md) to [adaptive recovery](../design/adaptive-recovery.md), [DD-035](../requirements/DD-035-moving-sky.md) to [mist and sky](../design/moving-sky.md), [DD-051](../requirements/DD-051-lights.md) to [shadow scheduling](../design/shadow-target.md), [DD-072](../requirements/DD-072-puddles.md) to [water geometry](../design/puddles.md) and [DD-070](../requirements/DD-070-responsiveness.md) to [Winter Crown](../design/spell-work.md). See the [results and hardware limits](../evidence/viewport-0345.md).

**Crowds and combat · 0.34.4** links [DD-050](../requirements/DD-050-displays.md) to [animation and skinning](../design/crowd-animation.md), [DD-071](../requirements/DD-071-hero-detail.md) to [rig preparation](../design/rig-construction.md), [DD-070](../requirements/DD-070-responsiveness.md) to [confirmed effects](../design/spell-work.md) and [DD-060](../requirements/DD-060-crossings.md) to [waterfalls](../design/travel-preparation.md). Compare [measurements](../evidence/combat-0344.md) using the [developer procedure](../guide/frame-time.md#check-combat-and-crowd-animation).

**City and dungeon travel · 0.34.3** connects [DD-054](../requirements/DD-054-streaming.md), [DD-059](../requirements/DD-059-arrival.md) and [DD-060](../requirements/DD-060-crossings.md) to [worker fallback](../design/terrain-streaming.md), [hall ownership](../design/hall-lifetime.md), [travel preparation](../design/travel-preparation.md) and [first visits and returns](../evidence/travel-0343.md).

**Texture delivery and GPU memory · 0.34.2** connects [DD-054](../requirements/DD-054-streaming.md), [DD-052](../requirements/DD-052-bundles.md) and [DD-067](../requirements/DD-067-return-loading.md) to [ground maps](../design/texture-delivery.md), [DD-051](../requirements/DD-051-lights.md) to [shadow storage](../design/shadow-target.md), and both to the [measurements](../evidence/textures-0342.md) and [KTX2 decision](../evidence/basis-0342.md).

**City and combat visibility · 0.34.1** connects [DD-050](../requirements/DD-050-displays.md) and [DD-051](../requirements/DD-051-lights.md) to [actor visibility](../design/actor-visibility.md), [building geometry](../design/scenery-visibility.md) and the [paired visual and timing checks](../evidence/visibility-0341.md). The tablet profile uses a desktop GPU. Physical Redmi verification remains open.

[Release roadmap from 0.32 through 0.37](../roadmap.md) · [0.34.0 rendering evidence](../evidence/rendering-0340.md) · [0.33.6 acceptance and limits](../roadmap.md#0336-acceptance-and-limits)

**Rendering at fixed detail · 0.34.0** connects [DD-050](../requirements/DD-050-displays.md) to [ground sampling](../design/ground-sampling.md), [frame costs](../guide/frame-time.md) and [DD-070](../requirements/DD-070-responsiveness.md) to [school portraits](../design/school-portrait.md). Reproduce the [browser profiles](../../tests/render-profile.mjs) and [forest replay](../../tests/forest-transfer.mjs). Physical Android measurements remain open.

Open the repository root in VS Code. In **Vaultbench → Projects → Velthrain**, expand a requirement to follow its design, implementation and verification. Use **Connections** on a source file to trace a change back to its requirements.

Earlier releases used **Dark Dance**. The [title decision](../evidence/names.md) explains the change. Keep the existing `DD-` requirement numbers and [save locations](../guide/platforms.md) when working from the [Velthrain repository](https://github.com/mirdadusi/velthrain).

**Public progress and recovery · 0.33.6** follows [DD-075](../requirements/DD-075-progress.md) through [in-flight simulation](../design/progress-commit.md#public-simulation-and-a-delayed-file), [market and trade interruptions](../evidence/economy-0336.md) and [rollback and reconnects](../evidence/recovery-0336.md). [DD-076](../requirements/DD-076-realm-ops.md) measures [server memory](../design/realm-ops.md#read-the-endurance-memory-series). Check the [200-player fault injection](../evidence/public-0336.md) separately from the [two-hour trials](../evidence/endurance-0336.md). The [third run](../evidence/endurance-0336.md#third-run-passed-all-720-intervals) passed all 720 intervals after two travel failures. The candidate has 188 executable examples across 76 requirements.

**Isolated gameplay saves · 0.33.5** has 186 examples across 76 requirements. Follow [DD-075](../requirements/DD-075-progress.md) from [the room boundary](../design/progress-commit.md#isolate-the-room-during-a-gameplay-write) to [storage and socket evidence](../evidence/isolation-0335.md). [DD-076](../requirements/DD-076-realm-ops.md) measures async saves separately from host stalls. The [two-hour run](../evidence/endurance-0335.md) passed [DD-006](../requirements/DD-006-capacity.md), including the check of all 200 restored characters.

**Realm delivery · 0.33.4** has 182 examples across 76 requirements. Follow [shared enemy visibility](../requirements/DD-002-frames.md) to the [packet comparison](../evidence/nearby-0334.md) and [private updates](../requirements/DD-008-delivery.md) to the [reward replay](../evidence/owner-0334.md). For [sustained population](../requirements/DD-006-capacity.md), see [individual delivery and recovery](../evidence/delivery-0334.md) and the [zero additional cost policy](../workflow.md#zero-additional-cost).

**Saving character progress · 0.33.3** has 177 examples across 76 requirements. Follow [choices and puzzle hints](../design/progress-commit.md#puzzle-clues-and-character-choices) from [DD-075](../requirements/DD-075-progress.md) to the [paired comparison and restart checks](../evidence/checkpoints-0333.md). Use [DD-076](../requirements/DD-076-realm-ops.md) to investigate [a slow save](../design/realm-ops.md#find-the-cost-of-a-synchronous-save). The [two-hour Ubuntu run](../evidence/endurance-0333.md) failed delivery. The public limit remains 200.

**Crowded cities · 0.33.2** has 173 examples across 76 requirements. [Private and shared frames](../requirements/DD-002-frames.md) covers nearby player selection and the [packet comparison](../evidence/nearby-0332.md). [Sustained population](../requirements/DD-006-capacity.md) covers the [initial misses](../evidence/realm-0332.md), [successful two-hour run](../evidence/endurance-0332.md) and [siege rehearsals](../capacity.md#reproduce-the-blood-moon-checks).

**Checkpoint performance · 0.33.1** has 171 examples across 76 requirements. Follow [the measurements](../evidence/checkpoints-0331.md), [offline data reuse](../design/progress-commit.md#reusing-offline-records), [startup and stall attribution](../design/realm-ops.md) and [the stricter endurance test](../design/realm-endurance.md). The same public save format and 200-player admission limit apply.

**Realm reliability · 0.33.0** has 167 executable examples across 76 requirements. Follow the [release evidence](../evidence/production-033.md) across four areas of work.

| Area | Requirement | Design notes |
| --- | --- | --- |
| Realm | [DD-075 · Saved victories](../requirements/DD-075-progress.md) | [Commit order and retries](../design/progress-commit.md) |
| Engineering | [DD-076 · Server health and recovery](../requirements/DD-076-realm-ops.md) | [Private monitoring and backup](../design/realm-ops.md) |
| Engineering | [DD-006 · Sustained population](../requirements/DD-006-capacity.md) | [Endurance checks](../design/realm-endurance.md) |
| Engineering | [DD-050 · Local performance](../requirements/DD-050-displays.md) | [Frame measurements](../guide/frame-time.md) |

**Monster balance and image clarity · 0.32.0 hosted update** covers 160 scenarios across 74 requirements. See the [level 1–100 audit](../evidence/monster-coverage.md), [monster appearance checks](../evidence/monster-render.md) and [tablet and Ultra comparison](../evidence/clarity.md). The [earlier field feedback](../evidence/field-feedback.md) explains the original controls and camera changes. Follow [the development rule](../workflow.md#keep-the-design-current-with-the-game) for every change a player can experience.

| Area | Requirement | Design notes |
| --- | --- | --- |
| Combat | [DD-012 · Experience to 100](../requirements/DD-012-ascent.md) | [Level thresholds, Crown and returning mages](../design/level-100.md) · [Quest payouts](../design/quest-experience.md) |
| Engineering | [DD-071 · Readable mage](../requirements/DD-071-hero-detail.md) | [Lighting, cape and Low framing](../design/hero-detail.md) |
| World | [DD-072 · Standing water](../requirements/DD-072-puddles.md) | [Puddles, currents and weather](../design/puddles.md) |
| Combat | [DD-073 · Field combat](../requirements/DD-073-field-combat.md) | [Enemy health and tactics](../design/field-combat.md) |
| Art | [DD-074 · Sightlines](../requirements/DD-074-tree-sightlines.md) | [Whole-tree fading](../design/tree-sightlines.md) · [Stone and fire](../design/ruin-sightlines.md) |

**Performance and responsiveness · 0.32.0** originally shipped with 143 executable examples across 70 requirements. Start with [DD-070](../requirements/DD-070-responsiveness.md), [client and server timing](../guide/frame-time.md) and [the verification report](../evidence/responsiveness-032.md).

**Safe Return to the Vale · 0.31.0** has 140 executable examples across 69 requirements. Open the [guide to returning players](../guide/safe-return.md), [local test record](../evidence/safe-return.md) and [title study](../evidence/names.md).

**Words of the Vale · 0.30.0** Start with [languages, travel and counterplay](../guide/languages.md) and [the verification report](../evidence/words.md). For earlier milestones see [character slots and duels](../guide/cinder-ring.md) and [their tests](../evidence/cinder-ring.md). Follow [a displayed frame](../guide/frame-time.md), the [comparison and limits](../evidence/steady-stride.md) or the [previous release](../evidence/nail-for-the-sky.md). To run one, open its Markdown file and choose **Terminal → Run Task → Velthrain · Run open requirement**.

**Review of 0.31.0** · [Server and device responsibilities, performance and release decisions](../guide/review-031.md) · [Reproduction steps](../evidence/architecture-031-replay.md)

**Reviews of 0.30.0** · [Architecture, game design and mobile versions](../guide/review-030.md) · [Trademark and licensing review](../guide/commercial-readiness.md)

**Art workshop** · [Use Blender as the 3D editor](../design/blender-workflow.md) · [Edit a mage, room and spell](../guide/handcraft.md) · [Adapt external scenes, models and animations](../guide/art-workshop.md) · [Preview a local GLB](../../tools/art-lab.html)

Board the cliff railway in Yewbridge, [Mireth](../design/mireth.md) for [Othrys](../design/othrys.md). Follow [one wheel lock](../guide/othrys.md) through the game and server. Find [all three routes](../design/moving-heavens.md) under **World Map → Atlas → New Horizons** in the Vale. Every dungeon offers a solo and an assisted rehearsal.

**New to 3D development?** Open [Your first 3D game](../guide/start.md), [turn the meridian needle](../guide/lethra.md), [architecture and code review](../guide/architecture.md) or the [source map](../guide/source-map.md). The [interactive lab](../../tools/learning-lab.html) runs under the development server.

The ferry to Eirn, barge to Orsava and icebreaker to Norrveil are open. Find all three routes in **World Map → Atlas** outdoors in the Vale. For [Selka](../design/selka.md), take the ferry to Eirn and use the cutter in Gullwatch. For [Dhoram](../design/dhoram.md), take the barge to Orsava and ride the freight cage in Veyra. For [Lethra](../design/lethra.md), board the ice skiff in Skallvik, Norrveil.

**Capacity.** Public admission stays at 200. Compare the [separate generator results](../evidence/responsiveness-032.md) with the [0.16 host test](../evidence/drowned-horizon.md).

| Question | Specification |
| --- | --- |
| Does combat keep real time during server stalls? | [DD-001 · Realm clock](../requirements/DD-001-clock.md) |
| What state can each player see? | [DD-002 · Private and shared frames](../requirements/DD-002-frames.md) |
| When does a client send movement? | [DD-003 · Responsive controls](../requirements/DD-003-controls.md) |
| What happens to an interrupted attack? | [DD-004 · Strike continuity](../requirements/DD-004-combat.md) |
| Can a mage inspect equipment from the side? | [DD-005 · Face and armor inspection](../requirements/DD-005-gear.md) |
| When is the host ready for 1,000 players? | [DD-006 · Sustained active population](../requirements/DD-006-capacity.md) |
| Which crossings are open? | [DD-007 · Drowned Horizon atlas](../requirements/DD-007-atlas.md) · [Continent plans](../design/continents.md) |
| Can a packed client recover its loot? | [DD-008 · Compact combat delivery](../requirements/DD-008-delivery.md) |
| Can I watch an attack without risking my mage? | [DD-009 · Combat Codex](../requirements/DD-009-codex.md) |
| How do we measure the active player ceiling? | [DD-010 · Population survey](../requirements/DD-010-survey.md) |
| Can a crew share a crossing and survive the flood? | [DD-011 · Sail to Eirn](../requirements/DD-011-eirn.md) |
| What does it cost to reach level 100? | [DD-012 · Progression](../requirements/DD-012-ascent.md) · [XP table](../design/level-100.md) |
| Can a crew solve the Kiln and survive an inversion? | [DD-013 · Cross Orsava](../requirements/DD-013-orsava.md) · [Dungeons and rewards](../design/continents.md) |
| Does lineage stay visible after reconnecting? | [DD-014 · Human and dark elf mages](../requirements/DD-014-lineage.md) |
| What happens if a lantern bearer disconnects during the relay? | [DD-015 · Norrveil](../requirements/DD-015-norrveil.md) |
| Can a dwarf keep a mantle and change lineage? | [DD-016 · Dwarves](../requirements/DD-016-dwarves.md) |
| What must a new expedition preserve? | [DD-017 · Expedition boundaries](../requirements/DD-017-expeditions.md) · [Architecture review](../design/ADR-004-expeditions.md) |
| Where will the next voyages lead? | [DD-018 · The Far Shores](../requirements/DD-018-far-shores.md) · [Cities and dungeons](../design/far-shores.md) |
| Can a player practise a boss handoff alone? | [DD-019 · Encounter rehearsals](../requirements/DD-019-rehearsal.md) |
| How can I inspect the existing cast in motion? | [DD-020 · Combat detail](../requirements/DD-020-combat-detail.md) · [Visual guide](../design/shores-art.md) |
| How does the surge affect the road to Highweir? | [DD-021 · Selka](../requirements/DD-021-selka.md) · [Quest guide](../design/selka.md) |
| Who can operate the next lever? | [DD-022 · River wards](../requirements/DD-022-sluices.md) |
| How can I see the sky above the city? | [DD-023 · Camera](../requirements/DD-023-sky.md) |
| What changes below the waterline? | [DD-024 · Motion and materials](../requirements/DD-024-river-motion.md) |
| How do I cross the gorge safely? | [DD-025 · Dhoram](../requirements/DD-025-dhoram.md) |
| Who answers the second note? | [DD-026 · Resonance](../requirements/DD-026-resonance.md) |
| What can a game rule import? | [DD-027 · Repository and guide](../requirements/DD-027-repository.md) |
| Which actors and armor appear in the forge? | [DD-028 · Existing cast](../requirements/DD-028-foundry.md) |
| How do I reach Stillglass? | [DD-029 · Lethra](../requirements/DD-029-lethra.md) · [Quest guide](../design/lethra.md) |
| Can I read the charts outside an eclipse? | [DD-030 · The missing hour](../requirements/DD-030-eclipse.md) |
| Who closes the west shutter? | [DD-031 · Totality](../requirements/DD-031-totality.md) |
| What changes in faces, equipment and motion? | [DD-032 · Lunar cast](../requirements/DD-032-lunar-cast.md) |
| Which voyages follow Lethra? | [DD-033 · New Horizons](../requirements/DD-033-new-horizons.md) |
| How can I practise either role? | [DD-034 · Sky trials](../requirements/DD-034-sky-trials.md) |
| Why does a passing cloud soften my shadow? | [DD-035 · Moving sky](../requirements/DD-035-moving-sky.md) |
| How does Inara return in a second encounter? | [DD-036 · Returning guard](../requirements/DD-036-returning-guard.md) |
| Where does the kite ferry land and when can I fly? | [DD-037 · Crossing Avara](../requirements/DD-037-avara.md) |
| What does the loom remember? | [DD-038 · City puzzles](../requirements/DD-038-loom.md) |
| How can two mages answer the same bell? | [DD-039 · Windward](../requirements/DD-039-windward.md) |
| How do terrain and animation respond to the wind? | [DD-040 · The steppe and cast](../requirements/DD-040-steppe.md) |
| Where can I cross the flooded streets? | [DD-041 · Mireth](../requirements/DD-041-mireth.md) |
| When can I open the silver pear? | [DD-042 · Orchard](../requirements/DD-042-orchard.md) |
| Who answers each cue? | [DD-043 · Reflections](../requirements/DD-043-reflections.md) |
| How do I recognise the returning cast? | [DD-044 · Silver](../requirements/DD-044-silver.md) |
| When do stars strike the high road? | [DD-045 · Othrys](../requirements/DD-045-othrys.md) |
| What survives a return to Halion? | [DD-046 · Scale and chart](../requirements/DD-046-scale.md) |
| Which player can turn the die? | [DD-047 · Forge and axle](../requirements/DD-047-axle.md) |
| What makes a gaze convincing? | [DD-048 · Existing cast](../requirements/DD-048-gaze.md) |
| Why does a walk look uneven at 60 fps? | [DD-049 · Smooth the spaces between updates](../requirements/DD-049-motion.md) |
| How much resolution fits a phone or a Mac? | [DD-050 · Fit the screen without losing control](../requirements/DD-050-displays.md) |
| Which passes can share a shadow map? | [DD-051 · Keep the light and combat cues readable](../requirements/DD-051-lights.md) |
| Which files survive a repeat visit? | [DD-052 · Reuse assets across visits](../requirements/DD-052-bundles.md) |
| How do gestures and the frame report work? | [DD-053 · Keep movement and feedback consistent](../requirements/DD-053-handling.md) |
| What gets prepared before entry? | [DD-054 · Prepare the next scene during exploration](../requirements/DD-054-streaming.md) |
| How can players control the GPU budget? | [DD-055 · Keep player control of rendering detail](../requirements/DD-055-detail.md) |
| How do saves and account identity interact? | [DD-056 · Keep four mages under one identity](../requirements/DD-056-characters.md) · [Sign-in and AutoFill](../guide/cinder-ring.md#browser-sign-in-and-autofill) |
| How do I practise and avoid a low arrow? | [DD-057 · Offer an optional in-world guide and timed jumps](../requirements/DD-057-first-steps.md) |
| Which players can exchange damage? | [DD-058 · Fight by consent and train in the Cinder Ring](../requirements/DD-058-duels.md) |
| Keep loading responsive through the first visible frame | [DD-059](../requirements/DD-059-arrival.md) |
| Prepare a city or dungeon before crossing its gates | [DD-060](../requirements/DD-060-crossings.md) |
| Choose English or Czech per device | [DD-061](../requirements/DD-061-languages.md) |
| Keep shared identity and game data independent of language | [DD-062](../requirements/DD-062-words.md) |
| Parry one direct spell and time a counterattack | [DD-063](../requirements/DD-063-counterplay.md) |
| Keep castle ownership and persistence consistent | [DD-064](../requirements/DD-064-clan-save.md) |
| Preserve loot across large roster checkpoints | [DD-065](../requirements/DD-065-dormant-loot.md) |
| Recover an account with an offline code | [DD-066](../requirements/DD-066-offline-recovery.md) |
| Prepare the returning character and recover texture uploads | [DD-067](../requirements/DD-067-return-loading.md) |
| Animate a reviewed GLB alongside a procedural mage | [DD-068](../requirements/DD-068-prism.md) |
| Understand the same world on different clients | [DD-069](../requirements/DD-069-return-client.md) |
| Keep controls responsive under load | [DD-070](../requirements/DD-070-responsiveness.md) |
| Keep the local mage readable on mobile Low | [DD-071](../requirements/DD-071-hero-detail.md) |
| Separate puddles from river currents | [DD-072](../requirements/DD-072-puddles.md) |
| Balance patrols, packs and rift waves | [DD-073](../requirements/DD-073-field-combat.md) |
| Follow the mage through trees, granite and ruins | [DD-074](../requirements/DD-074-tree-sightlines.md) |
| Hold rewards until the save succeeds | [DD-075](../requirements/DD-075-progress.md) |
| Check a stalled realm and verify backups | [DD-076](../requirements/DD-076-realm-ops.md) |

Use the [development guide](../workflow.md) for a change, the [architecture](../design/architecture.md) for boundaries and the [test record](../evidence/hour-without-stars.md) for release decisions.
