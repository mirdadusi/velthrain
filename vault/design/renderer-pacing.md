---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Showing an attack before its detailed costume finishes · 0.37.5

The [movement reports](../evidence/rendering-0375.md) placed long frames inside rendering. They could not isolate a particular driver call or generator. A code review found work that could grow with the number of nearby arrivals in the same frame. The decision below limits that work and keeps combat readable. It covers [DD-050](../requirements/DD-050-displays.md), [DD-054](../requirements/DD-054-streaming.md), [DD-059](../requirements/DD-059-arrival.md) and [DD-071](../requirements/DD-071-hero-detail.md).

## Tablet frame budget

For [DD-050](../requirements/DD-050-displays.md), compare active intervals with 33.3 ms on a constrained tablet and 16.7 ms on a fast screen. Use the existing animation callback at display cadence. No new frame limiter. Keep the 3D scene, image size and text overlay independent. A stable low cadence can warrant a cautious image trial because the preceding drop may have been temporary. Protect the original fast recovery path and back off if the trial loses speed.

Cull only mountain sectors proved outside the side planes of the current view. The distant vertex shader replaces depth, so the usual far plane cannot reject the mountains. Keep the same triangle normals and silhouette. Clear the label surface once after the last mark disappears. In the opt-in local test measure the gap after completed game work separately from callback timestamp age. Neither measurement alone identifies a GPU bottleneck.

For [DD-051](../requirements/DD-051-lights.md), choose the mobile Low light path once on creation. Let Three calculate visibility for active lights. Skip only zero contributions on the ground, rocks and vegetation. Leave actor and cue materials untouched and fall back to the original shader if the expected point-light loop changes.

## What stays live

An enemy can first arrive in a snapshot halfway through an attack. Its target circle, health bar, bearing, facing, movement, hit feedback, spell socket and selection must be available immediately. The simulation owns the hit, collision and reward. The [view](../../src/render/view.js) only decides which body to draw. It calls the same update path for either body, including a shortened windup for a missed attack event.

1. The loading screen builds the selected outfits using cooperative slices. The local mage always has the real rig. During play the renderer checks new arrivals inside 27 m and retains existing actors out to 29 m. A rival, warden, hovered target, figure within 15 m or fighter with aggression, combat or windup state counts as urgent.
2. The [queue](../../src/render/actors/approach.js) keeps one unfinished urgent job and one unfinished background job. Each has a separate 1 ms allowance from its first eligible request, including time between calls. Each admits at most four requests and twelve iterator steps per frame, even when the clock stands still. A single step can exceed the deadline. The original owner continues when urgency changes. Leaving the set or ending the session closes unfinished iterators, releasing private geometry buffers through their cleanup handlers.
3. If an urgent arrival has to wait, use a [temporary figure](../../src/render/actors/arrival-figure.js). Seven shared meshes distinguish a mage, knight, archer, wraith, warden, local resident and four-legged creature. One material uses their vertex colours. An individual figure owns its pose and approximate weapon socket. Motion, recoil and death are simplified and the temporary outfit can be visible for several frames. A distant, inactive actor may still wait offscreen. The player retains the chosen model detail, lighting and resolution.
4. When a job completes, keep the same actor record. Copy pose and visibility onto the new root, transfer attached effects and socket children, then detach the temporary root. The separate world-space warning and cast timestamps stay intact. The original actor animation takes the current snapshot in that update. Defeat or departure can retire the temporary figure without ever binding a skeleton.

## People and scenery

The [town approach](../../src/render/view.js) uses a separate 1 ms allowance for one speaker or stall keeper. The nearest incomplete resident within 44 m and doors within 19 m have priority over speculative work for distant stalls. A room can prepare its speaker even after a cut without any outdoor approach frames. The quest label and interaction remain available. [Street performers](../../src/render/world/city.js) within 4 m can also use a temporary body. Street work advances up to twelve steps within 1.25 ms for a visible candidate. A retired idle callback cannot work on the next job. [River elders](../../src/render/actors/elder-preview.js) continue the same asynchronous job when a surprise crossing beats the preview.

On an unprepared outdoor arrival, [forest sectors](../../src/render/world/wilds.js) within 20 m still publish nearby trees, rocks, shrubs and contact shadows. Limit the expensive decorative sampling to one sector per frame at reduced scenery or two at full scenery. A sector awaiting decoration uses an empty grass grid. Growing it again from its own seed restores the identical layout, including the original blocker transforms. This costs a second pass over some trees and stones after an unannounced cut. Loading and map previews can prepare full nearby sectors in advance. [Terrain underfoot](terrain-streaming.md) and intersecting architecture still complete synchronously if a teleport beats their preview.

## Driver work

Each [texture scan](../../src/render/loading.js) visits a shared material once. A later pass may find a newly decoded image on the same material. Existing texture ownership, serial uploads and retry policy remain unchanged. After the asynchronous shader link, read bindings for at most two programs per preview task or four per loading task. The [task runner](../../src/render/slices.js) also applies the existing 1 ms and 2 ms deadlines respectively. A retired preview gets a cancellation check between batches. A single driver call can still block. Compiling a new program, submitting geometry, changing a live mage's outfit or restoring a context remains a possible source of stalls.

The [timing hooks](../../src/client/scene-timing.js) separate world and scenery, actors, effects, transforms and draw submission. Town work falls under scenery. Shadow time is included in submission time and must only be counted once. Interpret changes in geometry, program and texture counts alongside the slow frame. These counters alone cannot prove a GPU bottleneck.

## Preparing the first scene

For [DD-059](../requirements/DD-059-arrival.md), a valid gesture opens sound once. Let the browser choose the context rate and read it once for the hall response. Keep two channels, 2.7 seconds, the 27 ms early cutoff and the same decay and random sequence. A muted player opens no context. Keep the device failure path and gesture activation. Measure time inside the browser's audio constructor separately from the work that follows.

On implementations with output switching, create a context in the input handler with no initial output, suspend it immediately and select the system default asynchronously. Construct the graph and play the first requested UI cue only after routing. Coalesce taps while pending, respect a later mute or page hide, and defer resume while hidden. Never enumerate devices, request permission, set a custom sample rate or change system volume. Use ordinary creation if unsupported, rejected or still waiting after two seconds. A late suspension cannot start another switch. Close any discarded context. Do not retry a refused ordinary device on subsequent taps.

Start the existing face atlas requests and common tile requests only after renderer creation. Keep the final image batch check and upload drain. The cloth and skin fields belong to the shared actor materials. Advance them in short tasks before the first faded figure reaches compilation. Generate the same pixels in the original order. A portrait that arrives in the middle must finish the same job. Never expose a partial texture. The view can upload the completed fields through its existing queue once.

Use the existing faded skinned sample to trigger the initial environment filter with the same target, lights and camera. Restore the previous target immediately. Give the browser a task boundary before asking for the entire scene, including the hidden samples. Skip this extra pass when floating point reflections are unavailable or disabled. Continue waiting for the real spawn, shader bindings, uploads and first world draw before lifting the loading cover. No change to speculative previews, authentication, timers, movement or active play.

Give the entry cover a frame opportunity before creating the graphics context. Bound the wait when the tab stops painting. Prefer a decoded full-size bitmap for each opaque face atlas with no orientation, premultiplication or colour conversion. Keep its source alive for portraits and restoration. Fall back to the original image loader on unsupported or failed decoding. Start common terrain uploads from completion callbacks owned by the current view. Use the same deduplicating queue for the final sweep and the visible sky's cloud and lightning maps. Ignore callbacks belonging to a replaced map. Keep each upload in its own browser task. Prefer a scheduler yield when available, otherwise post a message and close both ports on delivery. Share this yield with view construction, in particular the nine successive regional builders. Avoid a chain of nested zero-delay timers. Leave the separate fence polling delay in place.

After the initial camera, light and film setup, submit the faded sample with Three's synchronous `compile` and restore the target before yielding. This still runs the original environment filter. Reserve asynchronous shader checks and the film passes for the subsequent compile that includes the sample. Preserve the same cube faces, mip levels, materials and targets. Never move this cost to a playable frame.

Pass the entry queue to the existing breakable material requests. Their wood is already shared with the road queue. The ceramic normal can arrive before the roofs and wall plaster, so submit it through the same ownership check as common tiles. Keep the final sweep, including for a texture that was requested by another material first. No additional prefetch or permanent upload listener is needed.

During the full entry link and initial binding pass, allow two more 1,024-square landscape transfers (8 MiB of RGBA before mipmaps). If more are ready, let the serial queue resume on the existing binding promise and yield before upload. This covers the overlap with nearby architecture links without introducing a dependency on an optional preview. This bounds concurrent submissions while the driver is busy. It does not bound total texture memory. Count only full-size landscape maps after any mobile resize. Keep duplicate suppression, the final drain and retry. A failed link releases the pacing wait and the original promise still rejects entry. There is no new fence, timer, graphics query or pacing window during play.

After the first scene compilation, use the remaining covered preparation time for ready program bindings, four at most per task. Include this pass in the initial preparation barrier. Never inspect them from the sign-in form. Do not start a connection early or defer the final mandatory binding pass. Compare equal presets and verify the actual uploaded pixels, program counts, sound, total time and gaps.

See [texture transfers and reflection filtering](../evidence/graphics-entry-0440.md) and [loading pauses and time to play](../evidence/entry-0440.md) for paired entry measurements and remaining device checks.

## Assembling the selected spawn

[DD-059](../requirements/DD-059-arrival.md) keeps the actual first snapshot under the loading cover. After destination preparation, advance cold geometry with the same cancellable 3 ms assembly loop. Its budget is a target checked between generator steps. A single geometry operation may take longer. Do not start a second worker or generate the whole world. Only a visible landscape needs the outer ring. Keep its original indexed grid, including the seam, and preserve the order of the normal sums. Split generation across small groups of columns and normal batches.

Select deer using the current snapshot, room and distance rules. Build only the required rigs, yielding between body sections. Keep the existing 44-unit rift loading boundary and stage the masonry apart from terrain updates. Attach the complete arch and floor together. Leave the warning, cooldown, visibility and pose calculations in the ordinary update. Discard unfinished local buffers on cancellation. Retain finished objects for later frames and keep synchronous first-use fallback on ordinary crossings. Never suspend the active game loop. Compare work before the first post-welcome link, time to the final cover release, the longest callback gaps and subsequent live frames.

See the [first snapshot comparison](../evidence/snapshot-0440.md) for measured task lengths, callback intervals and geometry checks.

## First use on a turn

The [arrival contract](../requirements/DD-059-arrival.md) includes the first debris burst and the [first crossing by a deer](ruin-sightlines.md#waterfall-banks-waystones-and-deer). Both can happen while turning without a local cast. A new material variant can force synchronous driver queries during drawing. Select the live program variants during normal scene compilation and use the existing bounded binding preparation. Keep the ordinary rendering fallback after a context reset. Never wait for a shader from the game loop.

The [two fragment pools](../../src/render/world/breakable-art.js) begin empty but already own RGB attributes for their entire capacity. This moves 4,608 bytes of typed arrays to entry. The first hit overwrites each live colour before drawing it. The simulation owns the hit, repair time and rewards. The renderer writes a dense prefix from slot zero on each tick. Replace any pending matrix and colour upload ranges with that complete prefix, including after overlapping hits. An empty tick schedules no new upload. A draw after skipped renders can still flush a pending range. A first buffer allocation transfers its full capacity. Reuse the same arrays across expiry, later bursts and different materials.

The optional browser check observes shader sources when the browser receives them. Match attached shaders to their program by identity. Record the first link, uniform discovery and use separately. Never issue an extra synchronous WebGL query to identify the material. The check inserts one synthetic impact into a disposable local receiver after entry. Keep it out of ordinary timing runs and the shipped client.

## Standing controls

On each HUD update calculate the current quest action and signature state. On each map update calculate the current rift trigger and warning. Check the attributes and shortcut text on the actual elements before assigning them. Keep these checks independent so a change in one control cannot delay another. Cooldowns, alerts and progress still advance while the player stands still. Do not retain a previous player, assume an element survived a screen change or lengthen any refresh interval. [DD-050](../requirements/DD-050-displays.md) covers an externally changed control. The [browser check](../../tests/local-profile-browser.mjs) observes repeated writes on a stationary mage.

## Callback reference

Before navigation, the [frame harness](../../tests/frame-profile.mjs) samples 100 intervals on the visible blank page after ten warm-up callbacks. Keep the viewport, browser and page for the whole run. During play the observer runs ahead of the game callback. Attribute accumulated realm draws to the interval ending at this observation. Break the sequence across loading, hidden pages, panels and measurement boundaries.

The [interval summary](../../tests/frame-cadence.js) counts an interval with one or more WebGL submissions once. Preserve the older draw-only FPS and timings for comparison. Equal 30 Hz callback rates on blank and active pages with no skipped draws show that the game kept pace with the available callbacks. They leave the source of the browser cadence and spare GPU capacity unresolved.

## Reproduce the checks

```sh
node --test --test-name-pattern='fresh queue' tests/tablet-actors.test.js
node --test tests/{streaming,tablet-actors,travel-preparation,loading}.test.js
node --test --test-name-pattern='DD-050|DD-054|DD-059|DD-071' tests/behaviour.test.js
```

| Local check | Before | With pacing |
| --- | --- | --- |
| [Two cold attackers and one background costume](../../tests/crowd-steps.js) | Both attackers finished despite the synthetic deadline | One step per active queue, both continue the next frame |
| [Eighty yields with a stationary clock](../../tests/tablet-actors.test.js) | Finished immediately | Twelve steps, then twelve more, then one cleanup when abandoned |
| [Surprise street visit and river crossing](../../tests/travel-preparation.test.js) | Synchronous resident construction | A visible street figure or asynchronous elder job while the rig finishes |
| [Cold forest at (34, 34)](../../tests/streaming.test.js) | 930 visible grass tufts in the first frame | At most two 21 × 21 grids, more grass on frame two, unchanged nearby blocker matrices after settling |
| [180 pieces with one material](../../tests/loading.test.js) | 180 map reads per scan | One read per scan, one upload after the image becomes available |
| [Cancellation with ten shader programs](../../tests/loading.test.js) | All ten queried before cancellation | Two queried, remaining work cancelled |

The first command starts a fresh Node process, prepares the mage, then presents a knight, wraith, archer, warden and two more soldiers. With the synthetic clock held still it took 182 iterator calls over 16 simulated frames, at most twelve calls in any frame. The seven temporary meshes held 277,784 bytes of index and vertex arrays in total. This excludes scene objects and driver storage. The replay measures work counts. Device frame times, shader latency and the original tester route require separate [browser and hardware checks](../evidence/rendering-0375.md).

Revert the client bundle if an attack lacks a visible target, an interaction is delayed, a temporary body survives after its correct rig arrives or a blocker moves as detail fills in. No persistence or server migration is involved.

## Live outfit changes

[DD-050](../requirements/DD-050-displays.md) requires remote costume construction to share a bounded allowance across the view. Keep the last complete outfit on its live skeleton. Reuse prepared buffers, cancel abandoned work and preserve the separate arrival lanes.

[The view](../../src/render/view.js) starts and ends one [refit lane](../../src/render/actors/approach.js) per assembly. Only a changed remote outfit enters it. The numeric part of the recipe uses the weapon and armour tier as digits in base eight, followed by flags for appearance, portrait, ancestry and distance. Detail and the forge or mantle key complete the identity. Matching players can continue the same recipe. Reversing the camera, changing gear again or leaving range stops an unrequested job at frame end. Clearing actors closes it immediately.

The lane allows four requests and 64 iterator advances with a shared 3 ms target. Check the clock between advances. An individual step, material binding or GPU upload may run longer. The original two attack and arrival lanes retain their own limits. A trial with twelve steps and 1 ms left five players waiting after 180 frames on WebKit Ultra. See the [tradeoff and measurements](../evidence/crowd-pacing.md).

[Construction](../../src/render/actors/actors.js) pins shared meshes until the complete body, visible face and inlay can be adopted in one call. Generator cancellation and adoption both release temporary pins. The live skeleton, braid, costume proportions and visible face stay together while the job runs. The same pose, hit, spell, fade, ground and selection paths continue. The local mage and portraits remain immediate. No network state, collision, gear stats, animation clocks or adaptive thresholds change.

## Timing the longest interval

[DD-050](../requirements/DD-050-displays.md) requires an opt-in measurement on the device. Compare successive active entries using a monotonic clock. The previous completed loop owns the work inside the gap. A menu, hidden page or fresh session breaks the pair. Keep the final interval even when it closes the sixty-second test. Match sparse GPU queries to the draw that issued them. No waiting, forced presentation or extra queries in ordinary play.

[The main loop](../../src/main.js) takes an extra entry reading only when the local measurement is active. It keeps the original animation timestamp for simulation, quality control and existing report fields. [The profiler](../../src/client/local-profile.js) measures work through the previous finish marker. This includes the HUD. The remainder includes any subsequent bookkeeping, asynchronous tasks and browser scheduling. It is not a GPU duration. The timestamp age at the closing callback is an overlapping clue. Only complete pairs get a breakdown. The maximum retains its exact duration outside the histogram and the first occurrence wins a tie.

One sequence number identifies each measured draw. [The existing GPU query](../../src/render/gpu-profile.js) carries that number through delayed readback. A valid sample always contributes to the GPU distribution. Only a matching owner can fill the current maximum. Disjoint, unsupported, pending and superseded measurements cannot be borrowed. Stopping disposes the query. Reset drops the result. [The local display](../../src/client/diagnostic-ui.js) formats a snapshot without changing the report payload or consent.

The [crowd harness](../../tests/crowd-profile.mjs) can schedule one extra task and one zero-timeout fence check per draw. It owns at most one sync object, deletes it even if the task loses the race and ignores stale messages. The delayed timer is cancelled at the next callback. The harness neither flushes nor waits for a signal. No shipping game code imports the experiment. See [Phase 10 results](../evidence/callback-pacing.md).

In the local crowd probe keep the browser's two animation timestamps alongside actual callback entry times at the peak. The difference between the two intervals reflects the change in callback age. A late entry and a gap in animation timestamps are different observations. Neither proves a GPU stall. Keep continuous monitoring outside the shipped loop.

## Cold entry and cave previews

At [confirmed entry](../requirements/DD-059-arrival.md), use the existing device worker for the two 256-square procedural maps during landscape and ruin construction. Each request carries the surface kind, grain and green contribution. Transfer one RGBA buffer per map. Keep texture creation, mipmaps, ownership and GPU upload on the renderer. If a buffer is unavailable when needed, retire the request and immediately run the same sliced generator. Keep synchronous creation independent of the worker. Leave the eight prefiltered mobile maps and their fallback queue unchanged.

Start the existing four terrain worker slots when the outdoor landscape exists, before ruins and forest assembly. Pass only the confirmed entry coordinates or the usual default origin. Skip interiors. Replan before consuming tiles if the location changes. Keep the existing fallback deadline and leave the shader preview on its frame boundary.

The [loading helpers](../../src/render/loading.js) run the first actor generator in cooperative 2 ms tasks while [the view](../../src/render/view.js) waits for terrain. Actor surfaces have already loaded. Only the CPU work overlaps. Wait for ground and actor together before compiling the actor. On a ground error, close pending work at the next slice or dispose the completed actor. Propagate the original error. Keep the existing snapshot, selection and final draw barriers.

At the start of the [chamber](../../src/render/world/grotto.js) generator, prepare the seven actual materials representing ten passes. The floor and marble use the same shader as the rock with different uniforms. Queue five empty meshes carrying the position and normal flags of the finished surfaces. Missing either attribute risks compiling unused variants. The first two groups each pair opaque materials. The final three submit a single transparent material each. Only finished geometry enters the scene. The normal texture sweep still covers late maps, points and sprites.

Schedule at most one group per animation frame and let the existing preview helper resolve bindings asynchronously. The budget limits these submissions. Other rendering and a forced early crossing can still link programs. A generation counter invalidates a cancelled request before a retry can revive it. The view guards session changes. The two caves retain at most one palette each and can rebuild discarded grids with it. See [measurements and remaining limits](../evidence/candidate-0450.md).

[DD-059](../requirements/DD-059-arrival.md) lets a staged first mage use idle turns during ground preparation. The actor must join the existing readiness checks before sign-in. Near a waterfall, pace the detached cave's material submissions across frames. Skip work after a session change or room attachment. Never postpone authoritative entry or change the first visible surface to satisfy the preview budget.

## Device pressure

[DD-050](../requirements/DD-050-displays.md) keeps heat and memory indications in the existing native settings. Use event notifications and one snapshot when opening the sheet. No graphics loop polling, web bridge fields, persistent counters, network requests or automatic quality changes. OS thermal categories are not temperatures or proof of throttling.

[Android activity](../../mobile/android/GameActivity.java) owns [DevicePressure](../../mobile/android/DeviceSettings.java). On Android 10 and later, read [PowerManager thermal status](https://developer.android.com/reference/android/os/PowerManager) at startup and on opening. Track the highest reported category through a listener and unregister on destruction. An unavailable listener leaves the peak unavailable. Older releases skip this API. A separate [system low-memory flag](https://developer.android.com/reference/android/app/ActivityManager.MemoryInfo) is sampled only on opening. A missing service must leave the settings usable.

The [iOS controller](../../mobile/ios/Velthrain.swift) reads [ProcessInfo thermal state](https://developer.apple.com/documentation/foundation/processinfo/thermalstate-swift.property) before observing changes. Capture the state on notification and update the maximum on the main queue. Count [memory warnings delivered to the controller](https://developer.apple.com/documentation/uikit/uiviewcontroller/didreceivememorywarning%28%29). Pass these values separately to the [sheet](../../mobile/ios/DeviceSettings.swift), outside its Codable preferences.

A native window may span several journeys, including time in the background. Recreation resets the observations. Compare readings taken around the same [local capture](../guide/frame-time.md#extend-the-test-to-twenty-minutes). A low warning count does not establish app memory usage, available GPU space or absence of pressure. See [Phase 11 evidence](../evidence/session-pressure.md).
