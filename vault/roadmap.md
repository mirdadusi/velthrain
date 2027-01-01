---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain release roadmap

Use this page from [the Vaultbench project](projects/velthrain.md) to decide what to measure next. Each stage has an outcome, an exception to test, and evidence to collect. A planned test, a passing isolated test and a live rollout are separate records. The version numbers describe intended work. They do not promise dates or authorize spending.

## Decisions that apply throughout

* Keep public admission at **200 simultaneous players**. Change it only after [DD-006](requirements/DD-006-capacity.md) passes for the proposed limit on a representative encrypted path with an independent generator. Saved accounts and concurrent players are different counts.
* Follow the [zero additional cost policy](workflow.md#zero-additional-cost). Existing hardware is the default. Use the guarded public standard Ubuntu workflow only while its cost conditions hold. Never buy capacity or incur metered overages for a target. If a hosted check cannot be verified as included, keep it open and publish the local evidence.
* Use [specifications, examples and tests](workflow.md) for each change. Link the requirement, architecture decision, failing case, passing checks, benchmark, known limits and rollback path. Preserve the old measurements. Keep diagnostic data private. Use a disposable realm for destructive tests.
* Keep combat authoritative on the server. Preserve the browser, Android and iOS clients, existing accounts and saved characters. A web update and a signed store release have separate checks.

## 0.32 · Performance and responsiveness

Delivered the [input and responsiveness work](evidence/responsiveness-032.md), configurable touch controls, optional diagnostics, [graphics and encounter changes](evidence/clarity.md). The last cited physical Android sample averaged 23.1 fps. Retain the [tester route](../mobile/play/closed-test-feedback.md) for comparison.

## 0.33 · Persistence, profiling and monitoring

| Revision | Scope and evidence |
| --- | --- |
| 0.33.0 | [Protect confirmed progress, measure the host and profile one active client](evidence/production-033.md) |
| 0.33.1 | [Reduce synchronous work on a large roster and measure startup](evidence/checkpoints-0331.md) |
| 0.33.2 | [Exercise both sieges and crowded travel](evidence/endurance-0332.md) |
| 0.33.3 | [Protect character choices](evidence/checkpoints-0333.md) and reproduce the [four-second interruption](evidence/endurance-0333.md) |
| 0.33.4 | [Measure every receiver and detect long writes](evidence/delivery-0334.md) |
| 0.33.5 | [Isolate rooms](evidence/isolation-0335.md) and [compare the complete persisted characters](evidence/endurance-0335.md) |
| 0.33.6 | [Delayed writes](evidence/public-0336.md), [trade and sale recovery](evidence/economy-0336.md), [rollback and reconnects](evidence/recovery-0336.md), [two-hour results and memory](evidence/endurance-0336.md) |

### 0.33.6 acceptance and limits

**The isolated 200-player check passed on 24 December 2026 UTC.** The [first two trials](evidence/endurance-0336.md) missed arrivals during combat. After updating the simulated travellers, the [third trial](evidence/endurance-0336.md#third-run-passed-all-720-intervals) met all 720 activity intervals, restored all 200 complete characters and had a 123.8 ms maximum delivery gap. The gameplay and server builds were the same in all three trials.

The [0.34.0 rollout](evidence/rendering-0340.md#live-rollout) kept the 200-player cap and used the existing hosting allowance. Carry the [785.1 ms gap in a separate rehearsal](evidence/public-0336.md) into the next investigation and monitor the lower range of used heap over a longer session. Physical tablet verification remains open.

1. [DD-075](requirements/DD-075-progress.md) must keep progress private until publication. Test one slow file and a complete storage failure separately. Require one committed result, exact balances, no stale overwrite and no replayed purchase. A sustained inability to save must stop the affected room safely.
2. With disposable accounts test a competing market purchase, staged trade, reward, full disk, process exit, recovery from a verified backup and rollback using a matching prior program and save. Check a synchronized return of disconnected players. Do not mix deliberate disconnects with the normal endurance tally.
3. [DD-006](requirements/DD-006-capacity.md) requires two hours with 200 simulated mages, travel and crowds, ten scheduled attacks, at least 8 updates/s per player, per-player p95 below 200 ms, no gap of one second or more, no unexpected disconnects or failed saves, 99–101% clock speed and a matching restart. Refuse player 201. Run the delayed-file experiment separately with the same population.
4. Use [DD-076](requirements/DD-076-realm-ops.md) to compare memory across the run, including lower percentiles of heap and buffer use after warm-up. Investigate sustained growth. Two endpoints cannot settle a leak question. Record the observed trend and any unresolved risk.
5. Before rollout, verify free host resources, an idle realm, protected backup and rollback, browser cache replacement, diagnostics consent, service readiness, build identity and preserved accounts. Keep the physical tablet check open until measured. An isolated pass only qualifies that workload.

## 0.34 · Rendering and mobile performance

Keep a fixed scene, camera path, device, game mode, screen resolution and weather for comparisons. Preserve mage recognition, clear enemy telegraphs, spell timing, HUD sharpness and the user’s detail ceiling. Keep a high-detail reference alongside every reduced-cost version. Start with [DD-050](requirements/DD-050-displays.md), [DD-070](requirements/DD-070-responsiveness.md), [mage detail](requirements/DD-071-hero-detail.md) and [frame timing](guide/frame-time.md).

| Revision | Work | Evidence before adopting it |
| --- | --- | --- |
| 0.34.0 | [Profile CPU, GPU, network, loading, allocations and draw cost](evidence/rendering-0340.md) | MacBook and emulated tablet baselines recorded. Check physical Redmi hardware before claiming a device result. Keep cold, cached, exploration, combat and menu traces separate |
| 0.34.1 | [City and actor visibility](evidence/visibility-0341.md) with existing distance-based detail | [Live](evidence/visibility-0341.md#live-rollout). City and combat comparisons passed for shadows, camera reversals, silhouettes and hidden attack cues. Repeat on the physical Redmi Pad SE |
| 0.34.2 | [Mobile texture delivery and GPU budgets](design/texture-delivery.md), [shadow memory](design/shadow-target.md) and [KTX2 evaluation](evidence/basis-0342.md) | [Live](evidence/textures-0342.md#live-rollout). [Paired checks](evidence/textures-0342.md) cover transfer, decoding, shader switching, image recovery, attribution, geometry and appearance. Verify physical Redmi behavior separately |
| 0.34.3 | [Stream terrain](design/terrain-streaming.md), [release abandoned rooms](design/hall-lifetime.md) and [prepare travel shaders](design/travel-preparation.md) | [Live](evidence/travel-0343.md#live-rollout). [Paired travel measurements](evidence/travel-0343.md) compare first visits, two return circuits, exact geometry and buffer counts. Investigate the first draw at Veilfall and check sustained exploration on the physical tablet |
| 0.34.4 | [Rig construction](design/rig-construction.md), [crowd animation and skinning](design/crowd-animation.md), [spell effects](design/spell-work.md) and [waterfalls](design/travel-preparation.md) | [Live](evidence/combat-0344.md#live-rollout). [Checks](evidence/combat-0344.md) compare poses, combat, crowds, full-detail rendering and first arrivals. Verify on a physical Redmi Pad SE |
| 0.34.5 | [iPad control recovery](design/play-viewport.md), [sky and weather](design/moving-sky.md), [shadows](design/shadow-target.md), [water](design/puddles.md), [ice](design/spell-work.md) and [automatic quality](design/adaptive-recovery.md) | [Live](evidence/viewport-0345.md#live-rollout). [Checks](evidence/viewport-0345.md) cover browser zoom, manual settings, lighting, near-white pixels, adaptation and first visits |
| 0.34.6 | [Extended sessions](design/sustained-play.md), [tab recovery](design/play-viewport.md#returning-from-a-suspended-tab), [lighting and river crossings](design/travel-preparation.md) | [Live](evidence/exploration-0346.md#live-rollout). [Browser results](evidence/exploration-0346.md). The original iPad Pro reporter confirmed the movement lockout cleared. Keep rotation, zoom and tab-switch checks. Repeat the original one-minute route on Redmi Pad SE, then 20 minutes per setting across city, dungeon, crowd and spells. Include fresh Low, switched Low and adaptive, rotation and heat |

Proposed sustained objectives are 30 fps on Redmi Pad SE, 45–60 on modern Android hardware, 60 where supported on iPhone and iPad, 60 on MacBook and at least 60 on a gaming desktop at maximum detail. Record frame p95, p99, worst gap, frames of at least 250 ms, touch latency, memory and thermal behavior. A desktop touch simulation cannot establish a device result. Publish gaps when hardware is unavailable.

## 0.35 · Networking and world partitioning

[0.35.0 shipped](evidence/networking-0350.md#live-rollout) with one simulation per world. [DD-077](requirements/DD-077-zones.md) covers doorway transfers, invitation worlds and recovery. The [delivery gateway](design/delivery-gateway.md) handles slow readers. The [replay](design/network-profile.md) compares five workloads. The [four short local runs](evidence/networking-0350.md#200-connected-clients-on-loopback) passed at 200. Investigate the 893.2 ms peak at Alderwick alongside the 271.8 ms repeat. Keep the 200-player admission limit through the next capacity checks.

Profile shared encoding, spatial interest, bandwidth priorities and slow receivers against [the delivery contract](requirements/DD-008-delivery.md). Separate gateway, realm ownership, world zones, cooperative dungeon instances and sieges behind testable interfaces. Split processes only where measurements justify it. Exercise cross-zone travel, party transfer, lost handoff, reconnect and a slow consumer. Require one authoritative owner per mage, no duplicated rewards, correct visibility, compatible clients and bounded queues.

## 0.36 · High load and disaster recovery

[0.36.0 is live](evidence/reliability-0360.md#live-rollout). The [measurements](evidence/reliability-0360.md) cover the [visible obstacle fix](design/tree-sightlines.md#walking-into-a-solid-object), [simulation timing](design/simulation-trace.md) and [local load trials](design/realm-ladder.md) through 1,000. The first 1,000-client setup stopped during a save. The repeat passed. [Recovery](evidence/recovery-0360.md) covered process interruption, an upgrade rollback, a full-disk simulation and reconciliation on surviving storage. Keep **200** public seats. Still open are an independent encrypted trial, [one continuous day](design/day-observation.md), host replacement from a separate protected copy and a physical tablet check of obstacle visibility.

Start with isolated mixed play and a concentrated 200-player siege. With verified headroom, try 350 across cities and trading, 500 in concurrent boss fights and 1,000 distributed players. Follow [the capacity procedure](capacity.md) and stop promotion on a miss. Repeat on the independent encrypted path where included. Plan a 24-hour 200-player observation on suitable existing equipment. Record long-session memory, disk, delivery, clock, lost connections and recovery. No unverified external traffic.

Rehearse loss of a process, disk exhaustion, interrupted upgrades and host loss using protected, separately stored copies when available. Specify acceptable data-loss and recovery-time limits before making service promises. Measure both, reconcile later deletions, credentials and trades, and demonstrate restoration and rollback. See [the operating procedure](design/realm-ops.md).

## 0.37 · Production release candidate

### 0.37.0 · Stability and performance

The [first stage](evidence/stability-0370.md) covers [server and client architecture](guide/stability.md), camera clearance, portrait resource disposal, save-aware admission, cross-browser controls and the [continuous observation procedure](design/day-observation.md). Require a clean two-hour result before starting the uninterrupted 24-hour run. Keep public admission at 200. Record stalls, failed runs, thermal behavior and physical device gaps even when the average frame rate looks good.

### 0.37.1 · Existing content and gameplay

The [candidate](evidence/polish-0371.md) refines the existing six mage appearances, armor, ground contact, interrupted attacks and the northern weather transition. Public caravan and gate rewards follow participation. Compare the same routes, graphics settings, animation beats and saved builds across all 100 levels. The [architecture map](guide/stability.md#follow-the-0371-changes) explains the owners of the changes.

The [0.37.0 two-hour check](evidence/stability-0370.md#two-hour-result-and-interrupted-day) passed. The day run stopped on battery power. Repeat the full sequence with the chosen release revision on external power. Keep the 200-player limit, device checks and deployment decision separate.

### 0.37.2 · Release checks

The [first local two-hour attempt](evidence/qualification-0372.md#alderwick-departure) stopped after 91 minutes and 10 seconds. The corrected traveller completed the repeated two-hour stage. A Mac restart [interrupted the day after 82 complete intervals](evidence/qualification-0372.md#interrupted-day-on-28-december). Investigate save and scheduler delays separately and repeat the continuous sequence. Keep the 24-hour result open until all three journals pass independent replay.

**[Hosted 0.37.2 checks](evidence/qualification-0372.md#hosted-update-for-closed-testers)** covered existing Android testers and other clients on the same origin. The [decision](evidence/qualification-0372.md) records the local upgrade and rollback results, platform evidence and remaining risks. Follow [DD-081](requirements/DD-081-release.md) and the [runbook](design/release-checks.md). Prioritize the uninterrupted observation, physical tablet and mobile checks, asset review and a verified recovery path. Keep public admission at 200.

Freeze a tested revision and record the actual capacity and supported devices. Verify migration from earlier saves, browser and mobile updates, accessibility, English and Czech UI, account recovery and deletion, privacy, moderation, asset notices and store readiness. Rehearse staged deployment, monitoring, restore and rollback. Require a release decision that lists known limits, open defects, tester feedback and evidence for each platform. Publish only after the relevant release authorization and checks.

### 0.37.3 · Stable graphics during play

[Hosted 0.37.3](evidence/graphics-0373.md#hosted-update) reached closed testers on 28 December 2026. Repeat the [three browser comparisons](evidence/graphics-0373.md#compare-the-same-walk) on a physical iPad Pro and Redmi Pad SE. Check the first draw under pressure and the return to full detail after a fight. Use only voluntarily submitted reports.

The earlier local 200-player run on `30b10a3` passed two hours. The operator stopped the day after 13 intervals. No day has been certified for this update.

The [save recovery candidate](evidence/save-recovery.md) covers the lone online mage, the 300 ms pause boundary, held input and crowded-room scheduling. Inspect the new per-window timings and qualify one unchanged revision from rehearsal through the two-hour stage and the full day. Never join two parts of an interrupted test.

The [walking and visibility checks](evidence/walking-and-loot.md) cover delayed public and invitation updates, terrain work, ground item deadlines and slower weather. Verify on a physical tablet and MacBook, including a walk with just one connected player. Compare consenting reports on a matching route. Preserve the partial evidence and qualify the new revision separately before release.

### 0.37.4 · Walking and delayed updates

The [next closed-test build](evidence/delivery-0374.md) compares server sends and client arrivals on the same connection. It paces the end of a confirmed walk when updates arrive late. Run the [same test route](../mobile/play/closed-test-feedback.md#28-december-2026--online-walking-in-0374) first on the usual preset. Follow up on physical iPad Pro, Redmi Pad SE and MacBook hardware, including High and Ultra where practical. Compare the number of holds and bursts per active minute, the largest correction a player sees and the preceding frame times. Keep submitted reports private.

Prioritize publication waits or queue pressure when the corresponding host send was late. When regularly sent updates arrive together, compare the same device on two networks and look for browser dispatch delays. Investigate long frame intervals separately. Recheck the 200-player ceiling only after the independent capacity and endurance checks. No change to store rollout or paid resources is planned for this test.

### 0.37.5 · First encounters

Measure [the same approach](evidence/rendering-0375.md) before increasing population. Spread construction of first encounters across frames. Review the draw and its shadow pass, growth in live renderer resources and dispatch delays. Repeat on the same physical tablets before attributing a freeze to the GPU or to the network. The next separate milestone expands the Vale for training and revises group loot.

### 0.38.0 · Open hunting grounds

Test [twenty shared packs](design/hunting-grounds.md) with the [independent group rolls](design/grouped-loot.md) after measuring the separate rendering checkpoint. Keep the existing level curve and roster. Check that spectators cannot farm from the waystone, high-level carries affect standard loot, qualifying Spoil remains independent and repeated Sweep cannot duplicate a reward. Review [the evidence](evidence/hunting-0380.md) before comparing a longer session, drop availability, gold growth and actual tablet usability. Maintain the hosted 200-player limit and the zero additional cost policy.

### 0.39.0 · Towns, tombs and open combat

The [local milestone](evidence/districts-0390.md) added twenty wards and tombs, open-country roads in all ten regions, new hunts, public raid requirements, monster dispositions and deliberate player targeting. Preserve existing campaign stops, character inventories and encounter progress when joining the roads.

### 0.40.0 · The Living Continents

[DD-089](requirements/DD-089-continents.md) connects the mainland at nine borders and the offshore regions by three ferries. The [travel table](design/living-continents.md#travel-table) defines the connections. The [verification record](evidence/living-0400.md) separates local results from hosted coverage. The atlas reports the route across actual roads alongside story crossings. Confirm that a saved character and a nearby friend stay together across a border and that a forged ferry request cannot move either character.

Before rollout, compare an ordinary walk and a four-region junction on a physical tablet with identical settings. Record freezes, peak renderer resource counts and the return to the ordinary cache after leaving. Retain the matching data snapshot for rollback and update client and host together. Keep the public cap and pricing policy unchanged.

### 0.41.0 · Mainland scale

[DD-090](requirements/DD-090-scale.md) sets the mainland footprint at 237.12 km². The [design](design/mainland-scale.md) preserves the central roads, adds 64 trading villages and 192 hunting grounds and keeps terrain work close to the camera. The [local results](evidence/mainland-0410.md) include a 20.215 km coast-to-coast walk and save recovery.

The [hosted test](evidence/mainland-0410.md#hosted-update) opened on 29 December 2026. During this round, compare an extended circuit, a four-region junction and a ferry arrival on a Redmi Pad SE and an iPad. Check frame times and memory at the start and again after returning along the same route. Keep the existing public player cap.

### 0.42.0 · World encounters and practice

[DD-091](requirements/DD-091-practice.md) adds a walkable practice court per land. The [three investigations](guide/world-testing.md) cover ordinary spawns, boss distribution and duel isolation. The [hosted update](evidence/world-0420.md#hosted-update) went live on 29 December 2026 with the existing 200-seat limit. On physical devices check a wounded pack at its pursuit boundary, a second hunt after victory and two simultaneous pairs entering or leaving a circle.

The [distribution reviews](guide/world-testing.md) identified a gap in regional scheduled fights, rear tombs and moving enemies on long roads.

### 0.43.0 · Regional encounters · local evaluation

[DD-092](requirements/DD-092-regional-hunts.md) rotates one hunt across the nine lands beyond the Vale. [DD-093](requirements/DD-093-tombs.md) adds one encounter per rear chamber. [DD-094](requirements/DD-094-road-patrols.md) puts 104 pairs beside trading roads. [DD-095](requirements/DD-095-regional-guide.md) connects the journal to the map. The [evaluation](evidence/world-0430.md) keeps the 200-seat cap and the 0.42 deployment separate.

The [local performance review](evidence/performance-0430.md) reduced repeated traffic and the cost of distant encounters. [Travel measurements](evidence/world-scale-0430.md) show that a mage leaving a western gate at opening would miss every 0.43 regional window. Compare how often players use the eastern gate or arrive early before changing encounter timing or world size. Check the quiet mainland edges separately from trade routes.

Before further tuning, measure how often a traveller can reach the advertised fork before expiry, the wait for three eligible attackers, public completion rates by level and earnings per minute on repeats. Compare safe-road and patrol frame times on physical tablets. Record human attempts separately from scripted fights. Compare encoded traffic for crowded forks and dispersed travellers before considering a rollout. Keep the existing capacity.

### 0.44.0 · Lost waymarks · local evaluation

The [loading follow-up](evidence/entry-0440.md) separates player wait from the longest frame. On physical phones verify portrait reuse, backgrounding and memory when returning to the same character. Keep the full reflection pass and compare cold and cached entries.

The [first-entry check](evidence/loading-0440.md) separates opening the audio device from graphics setup. Confirm sound, first draw, backgrounding and re-entry on physical phones before deciding whether to change image preparation further.

The [standing and scheduling follow-up](evidence/scheduling-0440.md) reuses static camera ground and avoids repeated writes to unchanged controls. Test on a quiet machine before sharing it with the editor suite. On physical phones repeat the [standing route](evidence/scheduling-0440.md#device-checks) and [first turn and impact](evidence/webkit-0440.md#device-checks). Keep arrival delays separate from a pause after entry.

The [new route](evidence/world-0440.md) moves nine timed encounters to central clearings and adds a departure reminder. [DD-096](requirements/DD-096-discoveries.md) places 32 stories in quiet areas. The 104 patrol pairs keep their original homes. [Signs and walking cues](evidence/forks-0440.md) identify all 192 outer forks and 40 central patrol junctions. [The delivery comparison](evidence/performance-0440.md) covers the siege roster, scoped clocks, moving mages and missiles. Preserve the 200-seat limit.

Before changing patrol density, ask parties how often they took a marked path, missed a fork or waited for opponents. Compare both gates with three human attackers, sustained mobile play and prior saves. Keep short loopback results separate from the encrypted and endurance requirements. No hosted or store rollout is part of this milestone.

### 0.45.0 · Integrated local web candidate

[Phase 13](evidence/candidate-0450.md) combines the regional previews with the visual authoring and rendering work. Repeat first entry and the [rapid cave approach](evidence/candidate-0450.md#earlier-cave-preparation) on physical devices, compare crowd pacing under thermal pressure and complete [release checks](design/release-checks.md) on the exact candidate. Keep the current 200-seat limit.
