---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Travel preparation and the first visible frame

[DD-054](../requirements/DD-054-streaming.md), [DD-059](../requirements/DD-059-arrival.md) and [DD-060](../requirements/DD-060-crossings.md) cover different parts of a crossing. Trace a trip from the prompt to the first picture, then repeat the trace while cancelling the trip halfway through.

## Who owns the decision

1. The [HUD](../../src/main.js) sees a relevant nearby prompt, focus, mouse or pen motion, press or action. The [travel resolver](../../src/client/travel-preview.js) looks up a landing in the existing room, scroll, hunt and expedition data. Consecutive hints at the same coordinates share one request. A new play session resets the hint.
2. The [view](../../src/render/view.js) can prepare the grotto and the [realm](../../src/render/realm.js) in parallel. This prepares artwork only. The command still goes through the ordinary simulation rules for distance, combat, unlocks, inventory and floor transitions. There is no client permission to move and no preview packet. A rejected request can leave useful cached artwork.
3. The [destination scheduler](../../src/render/travel-jobs.js) alternates between architecture, outdoor ground, waterfall and forest work. While a worker is busy, other generators can run. When only a pending tile remains, yield to the event loop until reply or deadline. See the [tile ownership and fallback rules](terrain-streaming.md).
4. On arrival, use the actual coordinates. If a teleport beats a job, the same iterator can run to completion. The first draw can still be slow on an unannounced jump. A mesh with missing triangles or a delayed command would be a worse failure. A superseding destination retires old work at a yield boundary. Leaving play closes pending previews and invalidates queued shader callbacks.

## Focus and scroll

The [map input adapter](../../src/client/travel-preview.js) listens for focus, movement and presses on panel buttons. Focusing a waystone can scroll the list into view. The browser may then report a pointer entering an entirely different button under the stationary cursor. In the compact layout this event replaced Veilfall with another destination nine milliseconds after focus. The original job was cancelled and the correct one restarted only on activation.

Ignore pointer entry and zero-motion events. Keep explicit focus, pressure on a button and movement of a mouse or pen. A finger scrolling across other buttons cannot select a new preview by movement alone. Repeated hints for the same coordinates share one request. The [example](../../tests/crossing-steps.js) checks an intervening hover, a stationary move and touch scrolling followed by a deliberate change. The server still receives the chosen travel command through the same action path.

## Scheduling a waterfall preview

In 0.36.0 the landscape preview requested terrain and then waterfall geometry in sequence. When the tile generator yielded a worker wait, the cataract could not start even if the remaining CPU budget was free. The [blocked tile example](../../tests/crossing-steps.js) got zero completed waterfalls before the reply.

In 0.37.0 create the waterfall iterator alongside the tile iterator for an outdoor preview. Step them independently with the building and forest iterators. Only the terrain iterator can yield a worker wait. When it alone remains, the outer scheduler can wait up to the existing deadline. All four jobs still share a two-millisecond slice, one cancellation owner and the ordinary synchronous arrival fallback. Closing the preview runs each outstanding generator's cleanup. The blocked tile example now finishes the waterfall and releases the waiting tile when cancelled. Indoor previews skip all three outdoor jobs. If another builder starts issuing asynchronous waits, extend the scheduler to track each wait independently.

The order for a real arrival stays unchanged. Measurements must distinguish focus before using a map control from a server placing a mage directly in a destination with no warning. See the [candidate measurements](../evidence/stability-0370.md).

## Slices, ownership and memory

For the first Crypt visit, recognize the shared identity rotation of a masonry primitive. Translate its scaled template directly. Keep axial box normals and apply the existing inverse scale to curved primitives. Angled blocks still use their rotation matrix. Both paths share the UV edits and final authored geometry pass.

For [DD-060](../requirements/DD-060-crossings.md), pack each complete masonry part in an ordinary function between generator yields. Keep the existing 1,024-vertex scheduling threshold and material order. Calculate bounds of packed static XYZ arrays in [two bounded passes](../../src/render/packed-bounds.js), using 4,096 vertices for masonry and 8,192 in caverns. Use Three's box midpoint then farthest vertex. Do not apply this shortcut to skinned, interleaved or morphed positions. For [visibility](../../src/render/world/visibility.js), collect each indexed run’s coordinate extrema with the attribute accessors. Keep the existing eight-run yield, world translation and 0.1 m margin. No visibility math is added to the play loop.

A generator keeps its local arrays between calls to `next()`. [runSlices](../../src/render/slices.js) spends a short budget inside a browser task and returns control via a MessageChannel. A budget is checked **between** steps. A single geometry constructor or driver call can overrun it. `finishNow` drains the same recipe when the result is needed immediately. Test the worst individual step as well as total work.

* [Hall ownership](hall-lifetime.md) protects the occupied interior, limits completed halls and releases obsolete partial masonry. A map request can share work with a real approach.
* [Caves](../../src/render/world/grotto.js) start preparing within 26 m and retain the approach to 32 m to prevent repeated restarts at the edge. The two finished caverns can be reused. A pending generation loses ownership on cancellation, including when its first task has yet to run.
* [Waterfalls](../../src/render/world/cascade.js) start within 75 m, attach below 53 m and abandon an unfinished approach beyond the 81 m margin or on indoor entry unless a destination request still owns it. Completed basins stay reusable. A detached scene is still allocated. The fixed two-site cache is unsuitable for an unbounded list of new waterfalls.
* [Cavern grids](../../src/render/world/cavern-batch.js) grow typed arrays while filling rows. Release scratch references before normal calculation. Use 16-bit indices when possible. The [normal pass](../../src/render/vertex-normals.js) keeps the triangle order and Float32 accumulation of the actor path. It can yield after 8,192 triangles or vertices. Actor generation still drains that pass immediately.

## Waterfall construction on first arrival

The [bank and water builders](../../src/render/world/cascade.js) run on approach, on a destination preview, or immediately if travel beats preparation. No bank geometry is built at startup for a distant mage.

* Each slab starts with the same cylinder topology. Deform its rings and sample the rock colour band once at each indexed vertex. Keep the two Float32 rounding steps of the rotation. After expanding each triangle, round its cross product to Float32 before normalizing once for all three corners. Lighting, moss and UVs still depend on that individual face. The [arrival test](../../tests/world-cover.test.js) compares one full slab to Three's generic normal calculation.
* Wyrmwater's 666 fern leaves copy the prepared buffers of two shapes. Cloning the octahedron subclass had constructed a fresh octahedron before replacing its buffers. The arch now yields between the rings, supports and crystal groups.
* Collect sheet parameters in their original random order. One plane provides the UVs, normals and indices for all 23 sheets at Veilfall or 25 at Wyrmwater. Each sheet writes its own positions and flow data into a single mesh. Reuse the curve along each column and yield between groups of at most four sheets. Index offsets still address every vertex.

On 25 December 2026 the [geometry replay](../../tests/falls-profile.mjs) matched both 0.34.3 digests on all trials, including the camera cutaway, spray and water flow attributes. Run `node tests/falls-profile.mjs "$REFERENCE"` five times from the new checkout with the previous checkout as `$REFERENCE`. Each invocation starts a new Node process per build and site, then builds five times. Each cell below compares 0.34.3 with 0.34.4 in milliseconds on the M2 Pro.

| Site | Median of five first builds | Median of all 25 builds | Largest generator step observed |
| --- | ---: | ---: | ---: |
| Veilfall | 32.61 → 28.86 | 14.60 → 12.15 | 5.41 → 2.26 |
| Wyrmwater | 45.74 → 33.92 | 24.89 → 19.70 | 4.44 → 3.05 |

These are local geometry timings. The first draw can also include terrain, tree placement, culling bounds, driver uploads and shader work. Use the [browser travel comparison](../guide/frame-time.md#measure-crossings-and-returns) for that separate question.

## Preparing the graphics driver

For [DD-060](../requirements/DD-060-crossings.md), reserve predictable grid storage on the first write. Treat counts as hints only. Size face indices separately from vertex attributes. Reuse exact arrays on publication, trim excess and widen when the actual vertex count crosses 65,535. Cache the width and trigonometric terms shared by one floor row. Copy color channels before reusing the scratch color. Process normals in bounded blocks and use the packed Float32 positions for the same bounding sphere as Three. Compare both chambers byte for byte with the shipped generator. The [profile](../../tests/cavern-profile.mjs) reports vertex and index counts by mesh in publication order.

For a cave, prepare two opaque materials or one two-sided transparent material per frame using position and normal attributes with zero vertices. Match the real geometry's shader flags. Submit through the existing optional driver path, independently of slow readiness checks. Reuse the cavern's material instances and the common forest map. Leave marble and geometry allocation with the actual builder. Abandon the pending samples on cancellation, session change or attachment. An interrupted attempt retains at most one material set per cave, with no partial floor or persistent render loop.

The [waterfall approach](../evidence/candidate-0450.md#when-the-player-crosses-immediately) may also trigger a separate cave preview. The [chamber budget](renderer-pacing.md#cold-entry-and-cave-previews) applies only to detached chambers. A fast authoritative crossing can still require all ten programs during the draw. Test the crossing and the outdoor approach independently.

The first outdoor frames prioritize the visible world. If neither waterfall is ready, frames 48, 54, 60, 66 and 72 submit at most two materials each. The detached compile samples have zero-length position attributes and, for meshes, zero-length normals. Three uses attribute presence when choosing a shader. Removing these attributes caused the preview to compile incompatible programs. Their materials are the actual first basin's eight bank variants, water sheet and spray. The second basin shares program variants through the renderer. The trade-off is earlier shader work even if the player never visits either basin. Keep these out of the loading gate and check the first seconds of play when changing this schedule.

An [optional preview](../../src/render/loading.js) yields before compilation. The [film pass](../../src/render/motion/film.js) supplies the live light set, colour target and tone mapping. Three submits links before the readiness promise resolves. Capture only the new program objects during submission, wait for the driver, then query ready bindings in 1 ms slices. A retired hall, departed player or destroyed program must not trigger those queries. A speculative failure leaves the normal draw path available. Recheck these assumptions on Three upgrades.

## Preparing river elders

The [elder preview](../../src/render/actors/elder-preview.js) uses the existing resident builder for Neris and Thane. The map can request one site while the mage approaches another. A walker starts work within 38 m and retains it until 44 m. This margin prevents repeated starts at the boundary. Both owners share the same staged job. If the map changes or the player turns away, discard an unfinished job when its last owner leaves. Clear queued work on session change.

The two completed actors can persist for the lifetime of the view. Their roots stay detached until [riverSigns](../../src/render/view.js) encounters the matching location within 23 m. Only then add the shade, position the actor, animate and draw the quest label. An unannounced arrival uses a [temporary body](renderer-pacing.md) while the existing builder continues in slices. A preview never changes a quest, an interaction radius or a travel command.

For the adjacent ground, read [terrain streaming](terrain-streaming.md). A free worker slot can supply raw data for the first tile beyond the landing. The current patch, the 42-mesh limit and the fallback if the worker is late all remain in force.

## Switching graphics in Settings

Crossing between Low and Balanced changes the [reflection probe](../../src/render/motion/film.js). Switching shadow casting on or off changes the lighting program. The [view](../../src/render/view.js) checks those two transitions after a deliberate choice in Settings. It schedules shader preparation for the scene, including hidden city geometry, and the ten detached waterfall materials. A new lighting revision or session invalidates unsent work. The driver can still complete links it has already accepted.

The trade-off is more shader submissions during a setting change. Do not wait for them before accepting input or sending commands. Leave resolution-only changes, shadow dimensions alone, ordinary rotation and automatic quality changes out of this pass. Switching to Low retains the starting light count and already loaded textures. This makes a quality switch a different workload from a fresh Low start. Use the [paired browser route](sustained-play.md) to check both the menu and the first visits. Compare [shader links, draw gaps and callback times](../evidence/exploration-0346.md) separately.

## Automatic changes during play

The [world view](../../src/render/view.js) uses the selected preset to choose the [reflection probe and HDR passes](../../src/render/motion/film.js) and the [directional light](../../src/render/frame-budget.js). The adaptive tier controls the cost of the scene. The preset also controls HDR eligibility under the 3.4 million pixel limit. Otherwise a smaller buffer could unexpectedly activate postprocessing on a high resolution desktop. Check both the selected and actual pixel counts. Manual overrides remain in control of shadow presence and size.

When a tablet adapts from Balanced to Low, it retains the existing reflection texture, shadow map, prepared depth programs and light count. The light refreshes at 15 Hz on Low and 10 Hz at the emergency setting. Cuts, renewed light and newly allocated depth still force a refresh. The [visibility code](../../src/render/world/visibility.js) uses the same shadow decision when retaining buildings outside the eye frustum. Keeping the map and lighting consumes more memory and shading work than starting at fixed Low. It avoids recompiling visible surfaces and reallocating the shadow map inside combat. The [browser comparison](../evidence/graphics-0373.md) counts actual program links, including between draws.

New materials, explicit Settings changes and context recovery can still require shader work. For a live preview, record the submission time separately from the delay until the asynchronous request settles. Ignore a late completion after its session or scene is gone. See [the timings](../guide/diagnostic-reports.md#reading-a-freeze).

## Verify and roll back

Run the [crossing examples](../../tests/crossing-steps.js), [preview tests](../../tests/travel-preparation.test.js), [bank tests](../../tests/world-cover.test.js) and the [paired route](../evidence/travel-0343.md). Compare new links, frame gaps, first draw, buffers at each return and appearance. Driver caches may survive a browser restart. A steady buffer count cannot prove a GPU or heap memory bound. Revert the web bundle to the previous verified release if a crossing exposes incomplete meshes or stale rooms. No save or protocol migration is needed.
