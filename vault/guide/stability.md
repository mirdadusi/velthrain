---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Architecture and stability · 0.45.0

## Tablet rendering in Phase 19

The [view](renderer.md#tablet-drawing) owns the visible mountain range, label clearing and landscape materials. [Automatic resolution](../design/adaptive-recovery.md) changes the local buffer only. The optional [timing distributions](frame-time.md#measure-one-minute-on-a-tablet) expire with the session. See [verification and rollback](../evidence/phase-19.md). No new network messages, account fields or persistent device profiles.

## Trace a standing pause

Use the [standing comparison](frame-time.md#standing-in-chrome) to separate browser cadence, callback work and driver calls. The view owns [twelve static terrain samples](client-lifetime.md#camera-ground). The HUD checks the actual elements before changing visibility or actions. If the host also slows, compare elapsed time, thread CPU and context switches with the [local suite](../design/architecture.md#testing-beside-the-preview) stopped. A new camera or game session takes no scheduling state from a previous one.

For a pause as players change outfits, run the [crowd probe](frame-time.md#crowd-and-outfit-changes). Check both the longest callback interval and the last completed outfit. [Live refits](../design/renderer-pacing.md#live-outfit-changes) share one per-view deadline and release intermediate meshes when the camera or session changes.

For a pause after drawing, use the [longest interval](frame-time.md#read-the-longest-interval) in the opt-in local test. Its clock, draw sequence and GPU sample stay local and expire with the session. A second task and command fence are available only in the [browser experiment](../evidence/callback-pacing.md). They add no per-frame work to the shipped renderer.

For pauses during repeated journeys, compare [the second and last visit to the same destination](../evidence/session-pressure.md). Check [mobile cleanup](../design/terrain-streaming.md#mobile-session-exit) separately. An uninterrupted route never exercises title-screen release.

For a slow return to a character, compare [the first and later arrivals](safe-return.md#repeat-a-mobile-return) with the same equipment. Check [messages between draws](../design/sustained-play.md#messages-between-draws) separately during sustained travel. Neither the exit cache nor the test observers run on a simulation tick.

For an online walk that stops during smooth frames, separate [control polling](../design/walk-continuity.md#timer-delays-and-visible-movement) from [delivery in each direction](../design/delivery-timing.md#isolating-a-pause). The page owns one polling clock. On reconnect the input history belongs to the new socket. The host still expires input after 300 ms. The [local experiments](../evidence/phase-17.md) require no live traffic.

## What crosses the network

The [siege bulletin](../design/ADR-003-delivery.md#changing-battle-records) comes from one host. Its previous serialized fields live for one broadcast. The [reader](../../src/net/stream.js) merges only on a continuous stream. A missing send or reconnect replaces the baseline, and a different room replaces both encounter slots. Neither a siege clock nor a client discovery grants a reward. Test with [mixed readers](../../tests/battle-stream.test.js) and [paired replays](../evidence/performance-0440.md).

The [journal](../../src/client/discoveries.js) remembers recognised location IDs in `dd.discoveries` for this browser origin. An inaccessible store falls back to memory. [Trail marks](../../src/world/road-forks.js) and [waymarks](../../src/world/discoveries.js) use fixed coordinates, local scenery and the existing guide. They do not become actors or add state to the saved mage. See [the ownership and rollback checks](../evidence/world-0440.md).

## Trace a first draw

For [0.45.0](../evidence/candidate-0450.md), check the [first actor and cave preview](../design/renderer-pacing.md#cold-entry-and-cave-previews) separately. The cave builder prepares five batches of shader samples while building the floor. A queued preview may stop after the live scene takes ownership. The first draw still has to prepare every visible object.

For a pause after welcome with no draws, follow [first arrival](../evidence/snapshot-0440.md) through [the view](../../src/render/view.js). Check cancellation while building the mountain belt, a deer and the gate. Only a completed object may enter the scene. The next arrival must reuse it or build it once. Check the first warning on an active rift as well as a quiet gate. If the scene fails to appear, restore the previous complete client bundle and repeat on the same local save. This change requires no data conversion.

The [entry comparison](../evidence/graphics-entry-0440.md) separates the cost of a graphics call from the whole interval between browser callbacks. The view owns the link promise. [Texture jobs](../../src/render/loading.js) release the large upload limit on success or failure. [Film](../../src/render/motion/film.js) restores the target before the next task and retains the original reflection filter. Exercise [link failure, retry and target restoration](../../tests/loading.test.js). If an actual device loses reflections, delays the first turn or uploads a tile twice, restore the previous client bundle together. No world migration is involved.

For [remaining loading pauses](../evidence/entry-0440.md), separate the submit gesture, graphics setup, server reply and final cover release. A single delayed callback can include several tasks. Check for face atlas fallback, a late ground image or a blocking program query and compare with an ordinary uninstrumented run.

For [first entry](../evidence/loading-0440.md), trace the sound gesture before the WebGL context, then measure the reflection draws, texture transfers and first world frame separately. Cover release must still follow the latest image batch and the actual spawn. The [target restoration checks](../../tests/loading.test.js) include a failed compile and the Low path.

The view retains [two deer coat materials and two fragment buffers](../design/renderer-pacing.md#first-use-on-a-turn) across scene changes. The samples stay hidden and own no skeleton. The server still owns destruction and repair. An interrupted or restored graphics context uses the normal renderer path. Compare [program links and first draws](frame-time.md#first-turn-and-impact) before blaming packet delivery. Roll back the client if a real animal disappears on return, fragments change colour or first-use work returns to the turn.

## Trace a public road update

The [isolated traveller check](../design/world-zones.md#isolated-travellers) bounds the search for nearby mages without changing receiver priority. Count fine cell probes separately from the once-per-zone index. The [timing follow-up](../evidence/timing-0440.md) distinguishes time charged to the main thread, elapsed time for one broadcast and intervals between browser callbacks.

Follow a player at Harrow Dell from [the road plan](../../src/world/marches.js) through [ordered enemy movement](../../src/core/battle-grid.js) and [cell selection](../../src/server/realm-stream.js). Each tick still belongs to the host. The server and client retain one matching set of public positions for [short updates](../design/ADR-003-delivery.md#position-updates-on-the-marches). On a gap the [gateway](../design/delivery-gateway.md) forgets the baseline, and the next delivery replaces the owner's private data and the local scene. Compare [world cost](../evidence/performance-0430.md), [route lengths](../evidence/world-scale-0430.md) and [combat and saves](../evidence/simulation-0430.md).

## Trace a regional fight

At noon in Eirn the [calendar](../../src/core/regional-hunts.js) and [journal](../../src/client/regional-guide.js) agree on the level 17 Mire Queen. Walk from either gate to the [clearing near Netters’ Rest](../design/regional-hunts.md#approaches). At 32 m the next quarter-second check can create a boss. The solo simulation or online room owns all spawns. The [actor selector](../../src/render/actors/expedition-cast.js) shares her Vale costume. The [public projection](../../src/server/realm-stream.js) keeps the actor near the visitor. The remote calendar uses world time and victory plus a temporary land number only while a restored 0.43 encounter remains on its original fork. Check the [upgrade and expiry drill](../evidence/hunts-0440.md#compatibility).

Compare the lifetime of a [patrol pair](../design/road-patrols.md) with [rear seal progress](../../src/core/tombs.js). Both reuse the [pack census](../../src/core/hordes.js). Camps and patrols store death deadlines. A guardian attempt also holds defeated slots during the fight. Hostile shots belong to one boss or its guards. The [loader](../../src/core/sim.js) rejects inconsistent encounter records. See [room recovery](realm-architecture.md#regional-encounters), [client lifetime](client-lifetime.md#regional-guides-and-actors), [the test route](world-testing.md#regional-encounters) and [results and rollback](../evidence/world-0430.md).

## Trace a long road

Use [the atlas](../design/world-atlas.md) to choose a land. The [route adapter](../../src/client/atlas/world-routes.js) lists roads and ferries separately from the story crossings. The map projects the actual [road plan](../../src/world/marches.js) at a common mainland scale with separate 4× island insets. Follow the [geography contract](../design/living-continents.md) before adding a province. The [survey](../design/marches.md#regional-survey) measures the bends. The two road gates are always 1,360 m apart in a straight line.

A character in the Vale arrives at X = 74,320 and Z = 0. Subtract the region centre (75,000, 0) to find the point (−680, 0) in the drawing and mesh. To check a bug on the road to Rowan End, compare [the guide destination](../../src/client/marches.js), the [worker path](../../src/world/paths.js) and actual movement in the [walking test](../../tests/march-walk.test.js). Next check [the rendered floor](../../src/render/world/marches.js) and [the merchant](../../src/render/view.js). The gate glyph and the stone arch stand 22 m apart so the camera stays clear when you arrive. The [region tests](../../tests/march-art.test.js) check both camera space and height continuity.

At a hunt, the host wakes a five-member pack. A player near another camp in the same region can be a kilometre away. Verify the public [delivery filter](../../src/server/realm-stream.js) with [two groups](../../tests/march-play.test.js) before extending a room's dimensions. A room identifier alone cannot tell you who is close enough to interact.

At Hoarfrost Pass the Vale and Norrveil meet at Z = −2280. Step north and the local map changes. Keep the stream and guide active. Inspect the [multiplayer trace](network.md#cross-a-mainland-border) and the [streaming scenarios](../../tests/continent-streaming.test.js) for the distinction between scene identity and visibility.

At Briarwatch, compare the square and three hunting forks on **Province** with the guide's final position. Follow [the new road graph](../design/mainland-scale.md#movement-encounters-and-old-saves) and [the terrain cache](../design/mainland-scale.md#work-per-view). Repeat across a page wrap and check that the surface under the character remains stable.

## Trace a town gate

Start with the [district catalogue](../../src/world/boroughs.js). The chart, travel preview and server all refer to the same numbered gate. The host checks a nearby living player and an open trade blocks passage in either direction. A crossing changes the hero’s coordinates in the same world. The [region stream](../../src/server/region-stream.js) changes the visible room. It keeps existing story coordinates intact for older saves.

Follow a street to the north entrance. The [crypt generator](../../src/world/necropolis.js) builds a stable layout from the district index. The map, walking grid, line of sight and staged geometry share this floor plan. Only nearby players wake the hunting camps. See the [district table](../design/districts.md), [tomb design](../design/necropolis.md) and [raid rules](../design/raid-parties.md).

## Trace a training fight

Follow a level 1 mage north from Cindermead. The [world catalogue](../../src/world/hunting.js) describes a real location in the existing Vale. Its [paths](../../src/world/terrain.js), [tree exclusions](../../src/world/grove.js), [chart](../../src/client/chart.js) and travel menu share the same coordinates. [Pack scheduling](../../src/core/hordes.js) considers the living visitors every quarter second. One slot per level caps the extra population at 100 across the five grounds. A client sees a projected subset. It never creates a second pack for a second player.

A damaging spell changes the enemy's HP in the [simulation](../../src/core/sim.js). A [damage ledger](../../src/core/grouped-loot.js) records the actual loss per hero. On death the simulation freezes the leading level before awarding XP. The [reward service](../../src/core/rewards.js) applies the penalty and calls the same two-stage algorithm for each group. A separate Dwarf roll uses the marking level and stores what can be collected. The UI sends only an action. Writes go through the existing checkpoint and recovery path. Private invitation messages and public snapshots omit both the random seed and the damage ledger. Compare [world design](../design/hunting-grounds.md), [balance tables](../design/grouped-loot.md) and [browser checks](../evidence/hunting-0380.md).

## Trace open combat

Follow [DD-084](../requirements/DD-084-open-combat.md) from the [PvP panel](../../src/client/arena-ui.js) to one [pending cast](../../src/server/realm-input.js). The socket authenticates its owner and the room enforces blocks. [Eligibility](../../src/core/open-combat.js) restricts each shot to one opponent. The simulation owns real HP and the existing Cinder mark. The client clears its selection on a new session. The [design and checks](../design/open-combat.md) cover impact, player recovery, crowd priority, downgrade and the difference between a duel and an attack.

## Trace a slow draw

Start with the [diagnostic guide](diagnostic-reports.md#reading-a-freeze). The [world renderer](../../src/render/view.js) assembles the scene in order and the [scene clock](../../src/client/scene-timing.js) observes the existing phases. After a slow actor phase, look at [approach scheduling](../../src/render/actors/approach.js). For repeated draw spikes, compare the cold pass with the [sustained route](../evidence/rendering-0375.md) before adjusting a preset.

## Follow an automatic quality change

Trace a slow walk from the [sample window](../../src/client/mobile-runtime.js), through the [queued task](../../src/render/adaptation.js) to the [world resize](../../src/render/view.js). The browser owns the entire decision. One renderer retains the lighting selected by the player. A smaller image or reduced weather can change on the next task. A new manual preset cancels the queued work. The server sees neither the selected graphics nor the frame history during normal play. Only an explicit diagnostic submission sends bounded measurements through the [strict validator](../../src/net/diagnostics.js). Check the [controller](../design/adaptive-recovery.md), [lighting](../design/travel-preparation.md#automatic-changes-during-play) and [release evidence](../evidence/graphics-0373.md).

Start here to follow a failure through the whole game. For a first programming exercise use [one action](architecture.md). For exact imports and callers use the [generated map](source-map.md). See the [0.37.1 comparisons](../evidence/polish-0371.md) and [0.37.0 endurance record](../evidence/stability-0370.md) for measurements and outstanding checks.

## System context

```mermaid
flowchart TB
  Browser[Browser] --> Page[One web client per page]
  Android[Android WebView] --> Page
  iOS[iOS WKWebView] --> Page
  Page -->|HTTPS game and assets| Proxy[HTTPS reverse proxy]
  Page <-->|WSS player frames and commands| Proxy
  Page -->|Optional diagnostic report| Proxy
  Proxy --> Host[Node HTTP and WebSocket host]
  Host --> Static[Versioned build and static assets]
  Host --> Public[One public room]
  Host --> Party[Private rooms]
  Public --> Shared[Shared gameplay rules]
  Party --> Shared
  Page --> Solo[Solo world in page]
  Solo --> Shared
  Solo --> Local[Browser storage]
  Page <-->|Preparation jobs| Worker[Browser worker]
  Public --> Writer[Checkpoint writer]
  Party --> Writer
  Writer --> Saves[Private world files]
  Host --> Inbox[Separate diagnostic storage]
  Saves --> Copy[Verified recovery generation]
```

The boxes for rooms and rules represent JavaScript objects and modules. Each host loads its own copy of the rules, as does each solo page. They share source code. There is no shared memory between the host and a browser. The browser worker prepares data and cannot change the active room. Run only one writer on a world directory. The capacity experiment launches a disposable second process on loopback with its own directory.

A network round trip crosses a proxy in production. The application sees a static request, a WebSocket upgrade or a diagnostic request in [server.js](../../server.js). A working `/health` proves that HTTP answered. Verify `/realm-status`, current room metrics and a test client's frame delivery separately. Local direct sockets skip the public network and TLS. The [capacity rules](../requirements/DD-006-capacity.md) therefore need independent evidence before raising admission.

## Find the owner of a change

| Question | Authority and representation | Follow the implementation and check |
|---|---|---|
| Did a touch become a cast? | The page owns layout, focus, cancellation and pending input. The room validates the requested action. | [Controls](../../src/client/controls.js), [touch layout](../../src/client/touch-layout.js), [tablet recovery](../design/play-viewport.md), [viewport test](../../tests/viewport-browser.mjs) |
| Who decides where the mage stops? | World geometry supplies walkable space. Shared rules integrate motion. Prediction is a temporary local pose. | [Physics](physics.md), [land](../../src/world/land.js), [prediction](../../src/client/prediction.js), [contact route](../../tests/contact-steps.js) |
| Why does a building appear to move? | The camera chooses an eye point. The visibility pass changes opacity. Neither owns collision. | [Lens probes](../../src/render/lens-clearance.js), [building fade](../../src/render/world/masonry.js), [rendered poses](../../tests/contact-browser.mjs) |
| Was damage, loot or a level earned? | The simulation owns combat, world time and rewards. A fresh world chooses a loot seed. Preserve the seed and command order when reproducing a fight. | [Simulation](../../src/core/sim.js), [progression](../../src/core/ascent.js), [gameplay](gameplay.md), [rule tests](../../tests/sim.test.js) |
| What holds the last 40% of a public boss? | The host counts living mages with recent valid strikes. On restart or reconnect each returning mage must strike again. Existing HP and quest credit persist. | [Ward design](../design/raid-parties.md), [host rule](../../src/core/raid-party.js), [failure cases](../../tests/raid-party.test.js) |
| Which quest or boss is active? | Expedition plans supply locations. Encounter logic applies actions and persists the relevant progress. Views consume encounter state. | [Dispatcher](../../src/expeditions/expedition-actions.js), [shared cues](../../src/expeditions/timed-ward.js), [expedition design](../design/ADR-004-expeditions.md), [cooperative test](../../tests/othrys-network.test.js) |
| Who can see another player or item? | The host assigns a world and zone. The stream selects the recipient's public rows and private changes. | [World zones](../design/world-zones.md), [frame reconstruction](network.md), [stream checks](../../tests/region-stream.test.js) |
| Can a new login interrupt a save? | The room owns the pending write and its deadline. Authentication and roster authorization can expire while waiting. | [Admission](../design/admission.md), [save boundary](../design/progress-commit.md), [isolation tests](../../tests/progress-isolation.test.js) |
| Is the inventory safe to display after a disconnect? | The host's last committed ownership controls recovery. A screen or notification may lag. | [Realm and restart flow](realm-architecture.md), [trade](../../src/server/trade.js), [market](../../src/server/market.js), [economy recovery tests](../../tests/economy-recovery.test.js) |
| Is an actor using too much memory? | The renderer owns the live rig and frame state. Caches own shared geometry and textures. Each graphics context tracks its own resources. | [Client lifetimes](client-lifetime.md), [rig construction](../design/ADR-002-rigs.md), [mirror replay](../../tests/inspection-browser.mjs) |
| Why was an impact heard before a picture appeared? | The client consumes gameplay events into sound, motion, feedback and particles on different schedules. Only rule state determines the hit. | [Audio](../../src/audio/sound.js), [motion](../../src/render/motion), [spell effects](../design/spell-work.md), [startup check](../../tests/audio-start.test.js) |
| Which language and settings survive reopening? | The page chooses a locale and reads preferences locally. Stable IDs identify gameplay entities on the wire. | [Languages](languages.md), [graphics settings](../../src/client/graphics-settings.js), [catalog checks](../../tests/languages.test.js) |
| Who can view chat, reports and diagnostics? | The host checks a private moderation decision against the current case and its 30-day deadline. Optional diagnostic intake has a separate storage and review path. | [Operator policy](../../src/server/MODERATION.md), [account recovery and restrictions](safe-return.md#recover-a-restricted-account), [moderation tests](../../tests/moderation.test.js), [diagnostic fields](diagnostic-reports.md), [intake checks](../../tests/diagnostic-server.test.js) |
| Which release is running? | Native wrappers load the hosted game. The HTML, worker and versioned assets have different cache lifetimes. | [Platform guide](platforms.md), [worker](../../public/vale-worker.js), [cache update test](../../tests/cache-browser.mjs), [notices](../../THIRD_PARTY_NOTICES.md) |

## Time and pressure

```mermaid
sequenceDiagram
  participant U as Input and display
  participant H as Room
  participant F as Checkpoint writer
  participant G as Joining client
  U->>H: Movement and one cast
  U->>U: Predict visible movement
  H->>H: Apply the next fixed step
  H->>F: Save a durable reward
  G->>H: Sign in during this write
  alt Write finishes in time
    F-->>H: Complete the required writes
    H->>H: Recheck socket, proof and capacity
    H-->>G: Continue admission
    H-->>U: Deliver the committed result
  else Failed or overdue
    H-->>G: Saving response
    H->>H: Keep uncommitted changes private
  end
```

The diagram shows dependencies. Delivery and a new sign-in can finish in either order. The [server clock](../../src/server/realm-clock.js) advances in 50 ms steps. It can pay back four steps before yielding. Beyond twenty owed steps it resets the deadline to prevent unbounded work. A normal flush follows two steps. Falling behind can stretch a flush to four or eight steps. A 60 Hz display can draw several pictures between updates. The browser's input preview, the authoritative result and the next image have separate latency budgets.

The [operator dashboard](../design/realm-ops.md) measures server behavior in five-second windows. The [continuous recorder](../design/day-observation.md) additionally measures each client's arrivals and compares client time with the world clock. A short render frame cannot establish server health. Similarly, a steady server clock can coexist with a client spending too long compiling shaders. Use [frame timing](frame-time.md) to isolate the slow path. Keep synchronized write timings separate from background write duration and actual simulation cost.

## Follow a delayed save

1. Follow [DD-075](../requirements/DD-075-progress.md) from [immutable capture to publication](../design/progress-commit.md#public-simulation-and-a-delayed-file). The store owns a single optional second copy even with one public player. The room holds rewards until publication. Reject late generations and discard stale input after a real pause.
2. The [input session](../design/sustained-play.md#resuming-after-a-save) belongs to one connection. It keeps movement responsive after recovery and forgets actions that the host discarded. A welcome starts a new session. Older clients ignore the optional notice field. The save format stays unchanged.
3. If the event loop was also behind, [DD-001](../requirements/DD-001-clock.md) bounds recovery work in a crowded public room. The scheduler preserves combat steps and events. It may combine an intermediate view before sending the current one.
4. Inspect the local generator and host separately with [DD-080](../requirements/DD-080-observation.md) and [the observation guide](../design/day-observation.md#diagnosing-stalls). Follow the [recovery evidence](../evidence/save-recovery.md) before considering a rollout. Roll back the client and host together and retain the reader matching each private journal.

## Follow the 0.37.2 checks

| Question | Ownership and evidence |
|---|---|
| Where does Tab go after a redraw? | [Menu navigation](../design/menu-focus.md) stores IDs and commands, scopes focus to the dialog and restores it when the panel changes. The controller handles movement separately. |
| Can an expired report still lead to suspension? | [Moderation](../../src/server/moderation.js) checks the case at the point of action. The [staged restore exercise](../../tests/commons.test.js) covers credentials, suspension, privacy and deletion after restart. |
| Which game is running? | [Launchers](platforms.md) report their own versions. The web entry identifies the browser build. The host exposes a health version. Compare all three during updates. |
| Is the earlier observation still relevant? | The [release tool](../../tools/release-check.mjs) and [supervisor](../../tests/observe-realm.mjs) use one source digest. The tool separately verifies the built browser files and reads the three original observations. |
| Why did a connected player miss a waystone? | Trace [received warnings and movement](../design/realm-endurance.md#dodging-during-a-departure) through the generator and [the arrival sample](../design/day-observation.md#thresholds-and-failure-behavior). The host alone resolves damage and travel. Reproduce the [Alderwick failure](../evidence/qualification-0372.md#alderwick-departure) before changing any game rule. |
| Which state can we restore? | [Recovery](../design/realm-ops.md#stage-a-recovery-copy) isolates each generation. Test the previous program only before admitting new progress. Preserve all later committed changes when recovering. |

Follow [one full staged switch](../design/release-checks.md#rehearse-switching-versions) and consult the [decision](../evidence/qualification-0372.md) before acting on a result.

## Follow the 0.37.1 changes

| What the player sees | Owner and lifetime | How to check it |
|---|---|---|
| Softer faces and trim that sits on the plate | The [mage profile](../../src/core/mage-profile.js) supplies the shape. The renderer builds and shades it when creating a rig. Mirror views reuse that geometry until eviction. | Follow [the rig design](../design/ADR-002-rigs.md) and [mirror ownership](client-lifetime.md). Inspect both detail tiers and the same pose under different lights. |
| An interrupted attack settles on thaw | The host owns the attack and its cancellation. The client keeps a short pose history on that actor and queries nearby ground for stance. These transforms cannot move the collider. | [Replay the strike](../design/ADR-002-rigs.md#replaying-the-change) at several frame rates. Check a fresh attack after a freeze. |
| Rain blends into snow | Realm time and position determine both weights. The browser reuses one [precipitation field](../../src/render/world/squall.js). Each frame uses those weights to light the sky, wet the ground and set the sound level. | Walk both roads through the [snow line](../design/moving-sky.md#the-northern-snow-line). Reverse course and repeat on Minimal. |
| Defense rewards follow participation | [Damage and defeat](../../src/core/sim.js) run in the authoritative world. A successful hit marks the hero for the current attack. Restart loads the mark from that hero's checkpoint. The next attack uses a different mark. | Follow [the public realm](realm-architecture.md) and [three sockets across restarts](../../tests/defense-network.test.js). Check that a spectator sees the win and gets no private reward. |

These changes leave wire formats, profile imports and native launchers intact. Older characters can start defending on their next hit. Reverting the participation rule changes who receives future awards. Preserve balances and item ownership from the latest committed world. Never replay a completed attack to repair an animation.

## Walk through the four fixes in 0.37.0

1. **Inspection.** A face crop shares a robe's vertex data with a different draw range. A weak reference lets JavaScript reclaim a key. The graphics driver still needs an explicit release signal. The cropped geometry follows the original garment's disposal. Closing the mirror while another mage wears the garment must leave that mage rendered. Watch active buffer and vertex array counts after the second full outfit circuit.
2. **Approaching a wall.** Walking uses the physical radius. A camera segment from the mage to the eye starts with zero extra width and grows toward the lens. Test a wall on both sides of the mage. A wall behind the camera path must leave the preferred distance alone. A wall between eye and target can shorten the camera and show a low textured edge. Static footprint cells restrict candidate searches. A moving or newly spawned structure would need the index updated or a separate dynamic check.
3. **Registration.** An ordinary short save can complete while the same socket waits. Up to eight requests can wait on one write. The remaining time comes from the original 300 ms deadline. Closed sockets, a replacement write, a revoked choice, a failed write or a timeout cannot grant admission. No pending login owns a player slot. Read the [detailed decision](../design/admission.md) before changing any await in authentication.

4. **Travel.** The [map input adapter](../../src/client/travel-preview.js) keeps the chosen waystone when a keyboard focus change scrolls another button under the cursor. A waystone preview needs buildings, terrain, trees and sometimes a waterfall. Terrain can yield while a worker prepares its next tile. The [destination scheduler](../../src/render/travel-jobs.js) lets waterfall geometry advance independently under the same time budget. A change of destination closes the remaining generators. A direct unannounced jump can still require synchronous work.

## Following a late state from the host to the display

The [room](../../src/rooms.js) measures work through each broadcast. The [gateway](../design/delivery-timing.md) owns the send interval for each connection. A client sees only its own queue and bounded durations. An older client can ignore the additional field. The [walking predictor](../design/walk-continuity.md) uses confirmed positions and recent direction to budget visual travel. The timing field never controls movement or grants game authority.

The [browser recorder](../../src/client/delivery-report.js) keeps counters, the longest paired gap and at most one pending burst check. Silence can delay walking while the frame loop runs normally. Follow [the decision guide](diagnostic-reports.md#paired-delivery-intervals) and [browser exercise](../../tests/delivery-browser.mjs) to distinguish these observations. The [strict validator](../../src/net/diagnostics.js) accepts the old shape, and a rollback to the older host can reject newer optional reports. Upgrade or revert host and web client together using [the release checks](../design/release-checks.md). No change to saves is required.

## Architecture review and change discipline

The [Blender workflow](../requirements/DD-097-visual-sync.md) shares one source record among builders. [Vite](../../vite.config.js) validates and replaces named reads with literals before bundling. [The collar recipe](../../tools/prism-collar.py) reads brass offline. The colour checker changes reviewed RGB digits directly. No runtime editor, server import, frame callback or player message is involved. Review the [authoring boundary](../design/visual-sync.md) and [rollback](blender-sync.md#verify-and-undo).

The [Phase 8 compiler](../design/art-compiler.md) owns a disposable local cache. The renderer owns [typed buffers](../../src/render/art-buffers.js) and each eligible room releases its [instanced boxes](../../src/render/world/repeated-boxes.js). Revalidation precedes reuse. [Artist rollback](art-compiler.md) · [Cost and comparison results](../evidence/art-compiler.md).

The [Phase 7 design](../design/world-workshop.md) keeps [ground edits](../../src/render/world/ground-art.js) in the preparation worker and local fallback. The renderer owns the [world material and time data](../../src/render/world/world-art.js). A failed review leaves the accepted record intact. Use [Workshop history](world-workshop.md) to roll back. [Tests and cost](../evidence/world-workshop.md).

The [Phase 6 character compiler](../design/character-workshop.md) validates compatible rigs and socket meshes in the offline workflow. [Character playback](../../src/render/actors/character-art.js) belongs to the existing renderer. Cached suits own their geometry and relative face attributes. Actors own pose channels and expression weights. Revert through [Workshop history](blender-workshop.md). [Measured costs and limits](../evidence/character-workshop.md).

The [Phase 5 workshop](../design/blender-workshop.md) owns private snapshots, guarded file replacement and a disposable loopback preview of the existing development server. Blender owns the child lifetime. No simulation, host or browser module imports the tools. See [conflicts and recovery](blender-workshop.md#when-a-check-stops-you) and [the restart check](../../tests/blender-workshop.py).

[Direct edits](../design/direct-art.md) use a separate [source record](../../src/render/art-edits.json) and [renderer helpers](../../src/render/authored.js). The build validates the source and strips inactive features. Active geometry corrections happen at construction. Active wrist curves use a bounded lookup at recovery. Material expressions join existing programs. See the [cost comparison](../evidence/direct-art.md) and [rollback](direct-art.md#export-and-review).

The [source audit](../../tools/code-atlas.mjs) found 518 source entries in this revision. The browser reaches 483 and the host reaches 141, including 110 shared by both. The simulation reaches 105. Four additional operator entry points run independently. There were no unreachable source entries or import cycles. These counts describe the source graph. They do not measure installed bytes, loaded chunks or per-frame CPU. Literal dynamic imports and worker URLs can be followed. A generated path, native bridge, shader include or server message needs a separate runtime check.

Run `node tools/code-atlas.mjs --audit` and then `node tools/code-atlas.mjs src/server/progress-commit.js` to find consumers before editing. The [boundary examples](../../tests/dhoram-steps.js) check that browser modules cannot import server code, rules cannot import a rendering adapter and server rooms cannot pull in the browser. The [Vaultbench workflow](../workflow.md) links an observable requirement, failing example, design decision, code and regression. Update this guide and the owning table whenever a resource, trust boundary, schema or lifetime changes.

Three constraints remain relevant. The UI and rules still have large composition files. Extract an operation with explicit inputs and a test before adding more responsibilities. The static grid assumes world geometry remains fixed. Revisit that assumption before introducing destructible structures with changing colliders. Finally, one Node process owns the public room. Before splitting it, measure simulation, serialization, backpressure and storage independently and define a transfer that preserves a single owner and committed reward.

## Deployment and rollback

1. Use a disposable world to verify the candidate and an older checkpoint. Check assets, locale placeholders, source map, requirements, behavior, runtime and browser suites before considering deployment. Review [the platform decisions](../evidence/qualification-0372.md#platform-decisions) for missing hardware evidence.
2. For an authorized web rollout, confirm included storage and traffic, retain a working previous release and check for active players before stopping the writer. Back up the final committed files privately. Run the new loader on the copy. Never put saves, credentials or tester reports in the public build.
3. Check the version and realm status, registration and return paths on an isolated service, a cached browser reopening online, and fresh operator samples. On an incompatible startup, close admission, preserve both revisions and follow [staged recovery](../design/realm-ops.md#stage-a-recovery-copy). Reconcile newer sales, credentials and deletions before reopening an older save.
4. A native package, a store promotion, a higher admission limit and an independent encrypted load have separate prerequisites. A passing local test cannot authorize any of them.
