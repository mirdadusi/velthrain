---
id: DD-059
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keep loading responsive through the first visible frame

Start a high-detail session without blocking on the complete forest, actor or image set. Reuse shared maps and wait for their latest load batch before the first full draw.

## Acceptance criteria

During [covered entry](../design/renderer-pacing.md#cold-entry-and-cave-previews), prepare bark and stone pixels on the existing device worker. Never wait for those optional replies. A missing, late or unusable result must produce the same texture through the sliced local builder. Preserve the editable grain and lichen controls. Allow four raw tile requests for the expected outdoor spawn while scenery is built. When the confirmed location differs, prepare the confirmed patch and discard obsolete work.

Build the first mage while preparing the ground. On ground failure, discard the unfinished or completed actor and propagate the failure. Keep the final appearance and ground under the cover until both are ready. When approaching a cave, [pace optional material previews](../design/renderer-pacing.md#cold-entry-and-cave-previews) at two samples per frame, reserving both slots for a transparent two-pass surface. Stop on entry or session change. Never delay the crossing for the preview.

On a confirmed entry, keep sound activation in the input gesture and reuse the device rate when synthesizing the hall. Preserve the waveform, mute and unavailable-device behavior. Build the [entry materials](../design/renderer-pacing.md#preparing-the-first-scene) in short tasks and use the same finished texture for portraits and play. When environmental reflections are active, separate their initial work from the full scene compilation. Keep the same images, lights, film, uniforms and draw quality. Do no additional work on a speculative form visit.

On [first entry](../design/renderer-pacing.md#preparing-the-first-scene), give the loading cover a chance to paint after sound activation. Decode each face atlas once at full resolution when supported. Start uploads as common tiles arrive. Give each upload and each regional scene builder a task without accumulating nested timer delays. Include the visible sky maps before the world draw. A stalled frame clock, unsupported decoder, obsolete tile callback or pending link must never block the fallback or change the player's appearance. Keep the admission boundary and verify both time to play and worst callback interval.

During [first scene preparation](../design/renderer-pacing.md#preparing-the-first-scene), separate reflection filtering from actor readiness checks. Include that same sample in the full scene. While the full scene links and discovers its ready bindings, allow two more full-size landscape transfers before waiting for that existing preparation pass. Optional room previews cannot hold up entry. Preserve compact maps, retry, image quality and ordinary travel. A failed link must still fail entry and release the upload queue.

Queue the ceramic normal map used by the initial breakable objects as soon as its image arrives. Reuse the same texture through the final sweep. Do not fetch any additional images.

On the [first authoritative snapshot](../design/renderer-pacing.md#assembling-the-selected-spawn), keep the loading indicator responsive while building the visible mountain ring, nearby deer and rift masonry. Permit cancellation between sections and attach only complete objects. Preserve the same terrain detail, poses, warning windows and first visible draw. Skip hidden scenery and reuse finished objects on another entry.

```gherkin
Scenario: Stage the first mage while waiting for the ground
  Given a covered entrance with a pending scene compilation
  When the first outfit can be built before the ground is ready
  Then start the outfit immediately and keep it covered until both jobs finish

Scenario: Ground preparation fails with an outfit waiting
  Given a covered entrance with a pending scene compilation
  When the ground fails after the outfit is assembled
  Then release the unused outfit exactly once and keep the entry failure

Scenario: Approach a cold cave from the waterfall
  Given a newly linked room program awaiting the driver
  When a detached cave queues several surfaces and I enter during the preview
  Then submit only one pair or one two-sided surface per frame until the crossing

Scenario: The mountain ring must yield before the skyline appears
  Given a cold outdoor arrival
  When the entrance builds the desktop mountain ring
  Then yield between terrain sections and finish the full ring

Scenario: An interrupted deer build cannot leave a partial herd
  Given a cold outdoor arrival
  When a new entry interrupts the first stag and then returns
  Then attach one finished stag and reuse its skeleton

Scenario: A cancelled first gate must leave no masonry or floor
  Given a cold outdoor arrival
  When an arrival beside Lantern Scar is abandoned during construction
  Then keep the gate detached until a new arrival completes it once

Scenario: The first ceramic texture is ready before the city
  Given a new renderer waiting for the common terrain
  When the ceramic batches request their surface and only its normal map arrives
  Then upload the ceramic texture once before the final scene sweep

Scenario: Limit large transfers during the first world link
  Given a covered entrance with a pending scene compilation
  When three distinct full size tiles queue during linking
  Then allow two full transfers before readiness and finish the third after binding discovery

Scenario: Keep actor readiness checks out of the reflection pass
  Given a floating point renderer with enabled reflections and a prepared actor sample
  When the first scene requests its programs
  Then submit the sample without polling and await the complete scene once

Scenario: Keep initial program discovery under the loading cover
  Given a covered entrance with a pending scene compilation
  When the driver completes the initial compilation
  Then inspect ready bindings before releasing the cover and never during sign-in

Scenario: Keep the regional builders on separate tasks
  Given a browser with message ports and no scheduler yield
  When the entrance yields for the next landscape
  Then use one message task before building the landscape

Scenario: Yield each upload without a chain of timers
  Given a browser with message ports and no scheduler yield
  When two loading textures are submitted
  Then use separate browser tasks without scheduling timers

Scenario: The first ground tile arrives before its neighbours
  Given a new renderer waiting for the common terrain
  When just one road texture finishes loading
  Then queue that texture immediately and only once through the final batch

Scenario: An entry atlas cannot use the preferred decoder
  Given a portrait decoder that rejects the face atlas
  When the entrance asks for the face texture
  Then use the original face image once without changing its orientation

Scenario: Upload visible sky maps before the first world draw
  Given a sky material with cloud and flash maps shared by two meshes
  When both materials enter the upload queue
  Then the two sky maps reach the renderer exactly once

Scenario: A silent audio output stops responding
  Given an audio clock that never confirms suspension
  When the entrance reaches its sound setup deadline
  Then close the silent device and use the ordinary output once

Scenario: Open the default speakers without losing the first cue
  Given a sound device that can switch outputs while suspended
  When the entrance requests the normal speakers
  Then open in the gesture and pause the clock before selecting the default output

Scenario: Create the hall response on the first gesture
  Given a stereo hall with a counted audio sample rate
  When the entrance builds its impulse response
  Then both channels keep the full duration using one device rate read

Scenario: A portrait needs the skin field while loading
  Given a cold skin texture for a new view
  When the entrance begins preparing the texture and a portrait requests it
  Then the entrance yields before completion and reuses the portrait texture

Scenario: Separate reflections from full scene compilation
  Given a floating point renderer with enabled reflections and a prepared actor sample
  When the first scene requests its programs
  Then prepare the sample first and restore the target before compiling the full scene

Scenario: Shared map
  Given two materials sharing one loaded image map
  When both materials enter the upload queue
  Then the driver receives the map once

Scenario: Late image
  Given a scene manager that became idle once
  When a second batch starts and the view requests readiness
  Then the view waits for the second batch to finish

Scenario: A preview expires before the shader is ready
  Given a newly linked room program awaiting the driver
  When the room is retired before compilation returns
  Then skip the abandoned program and prepare the next live room

Scenario: A first hit should not require a different debris shader
  Given the empty wood and ceramic pools at entry
  When a crate breaks, its pieces expire and a mana urn breaks
  Then both pools reuse their prepared colours and upload only live pieces
```

## Decisions

[Cold entry and cave previews](../design/renderer-pacing.md#cold-entry-and-cave-previews) share no critical dependency. Preserve the loading cover, visible mesh detail, travel authority and active room even when speculative work stops early.

[First use on a turn](../design/renderer-pacing.md#first-use-on-a-turn) covers the deer and fragment materials. Before the first interactive draw, prepare the same instance colour layout as the first impact. Keep the two existing meshes, zero initial fragments and a shared maximum of 192. A new or restored GPU buffer may require a full allocation. Later changes should upload only live rows.

[Limit preview work](../design/renderer-pacing.md) on coarse clocks. A preview task may inspect at most two linked programs and a loading task at most four. Each material scan should examine shared maps once, allowing another pass to see a late image. Keep interactive residents visible if a cold crossing overtakes preparation. Check [loading](../../tests/loading.test.js) and [street arrivals](../../tests/streaming.test.js).

[Travel preparation](../design/travel-preparation.md) separates preview work from the first draw. Keep driver work out of the construction slice, discover bindings for new programs only after they are ready and avoid retaining evicted rooms. Keep ordinary first-draw fallback if speculative preparation fails.

[Implementation guide](../guide/languages.md)

## Implementation

[Entry](../../src/main.js) · [Hall response](../../src/audio/sound.js) · [Actor surfaces](../../src/render/actors/actors.js) · [Skin field](../../src/render/actors/dermis.js) · [Film](../../src/render/motion/film.js)

[Fragment pools](../../src/render/world/breakable-art.js) · [First impact](../../tests/frame-steps.js) · [Burst and repair checks](../../tests/market-life.test.js)

[render/loading.js](../../src/render/loading.js) · [render/view.js](../../src/render/view.js) · [render/motion/film.js](../../src/render/motion/film.js)

## Verification

[Phase 14 cold starts and crossings](../evidence/phase-14.md)

[Phase 13 measurements and limitations](../evidence/candidate-0450.md) · [Approach](../../tests/crossing-steps.js) · [Entry and failure](../../tests/words-steps.js) · [Cave geometry](../../tests/cavern-profile.mjs)

Check the [repeated entry comparison](../evidence/entry-0440.md) and [ownership rules](../guide/client-lifetime.md#prepare-the-first-draw) for the [face sources](../../src/render/actors/visages.js) and [terrain callbacks](../../src/render/ground-tiles.js). Include disabled bitmap decoding and a replaced view.

Repeat [first entry](../guide/frame-time.md#time-the-first-entry) with [audio device regressions](../../tests/audio-start.test.js) and the [tablet menu check](../../tests/tablet-menus-browser.mjs). Record both the largest gap and the time until the player sees the world in the [loading results](../evidence/loading-0440.md).

Use the [first-use probe](../../tests/first-use.js) with the [frame harness](../../tests/frame-profile.mjs) on loopback. Inspect the first driver queries on the actual program objects and require both coats and the coloured debris to link under the loading cover. Exercise the fragments with one synthetic crate event. A turn can miss the animal, so report which variants were actually used. Run uninstrumented routes separately.

The [entry probe](../../tests/travel-profile.mjs) records the browser click and final loading overlay transition separately from the outer test wait. See the [repeat procedure](../design/sustained-play.md#repeat-a-slow-entry).

[Crossing steps](../../tests/crossing-steps.js) · [Preview checks](../../tests/travel-preparation.test.js) · [Release measurements](../evidence/travel-0343.md)

[Steps](../../tests/words-steps.js) · [loading.test.js](../../tests/loading.test.js) · [frame-profile.mjs](../../tests/frame-profile.mjs) · [Measurements](../evidence/words.md)
