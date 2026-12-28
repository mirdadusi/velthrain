---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Showing an attack before its detailed costume finishes · 0.37.5

The [movement reports](../evidence/rendering-0375.md) placed long frames inside rendering. They could not isolate a particular driver call or generator. A code review found work that could grow with the number of nearby arrivals in the same frame. The decision below limits that work and keeps combat readable. It covers [DD-050](../requirements/DD-050-displays.md), [DD-054](../requirements/DD-054-streaming.md), [DD-059](../requirements/DD-059-arrival.md) and [DD-071](../requirements/DD-071-hero-detail.md).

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
