---
id: DD-050
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Fit the screen without losing control

Change the 3D cost independently from the HUD. A poor stretch should recover gradually, while opening a menu or turning the phone should leave player preferences intact.

## Acceptance criteria

Target sustained 30 fps on constrained tablets while keeping Ultra at 60 fps or faster on capable devices. A stable 20–23 fps after a slow start may try one sharper step. Give it back promptly when it costs too much. Never cap a fast display or override fixed settings. Preserve the visible skyline, labels, warnings and control coordinates. The [tablet design](../design/renderer-pacing.md#tablet-frame-budget) separates local callback timing from GPU time.

For 0.44.0 a stationary landscape view may reuse [static floor samples](../design/ground-sampling.md#standing-still) at identical coordinates. Keep camera motion, wall avoidance, tides, animation and every world draw live. A shift in either coordinate must read the new terrain immediately.

Keep the [standing HUD](../design/renderer-pacing.md#standing-controls) responsive to a changed action, shortcut or danger on its usual update. Avoid rewriting the same quest action, signature visibility or key label and rift visibility.

```gherkin
Scenario: Recover some definition after a slow tablet start
  Given a tablet using automatic detail at its lowest scene tier
  When a slow start settles at twenty frames per second for eight seconds
  Then try the middle resolution and retreat if the extra pixels slow the tablet

Scenario: A mage waits without a signature spell
  Given a hidden signature control and a mage without a school
  When the HUD refreshes twice and a stale control becomes visible between refreshes
  Then only the stale control is hidden and the next refresh leaves it alone

Scenario: Stand still through a rising tide and then turn
  Given a landscape camera with an unobstructed view
  When the water rises under the stationary lens and the player turns
  Then the tide lifts the camera without more ground samples and the turn refreshes the nine sightline points

Scenario: Short hitches during smooth tablet play
  Given a touch display holding Balanced at sixty frames per second
  When several late frames and an isolated pause interrupt the walk
  Then keep the selected detail until a sustained slowdown needs relief

Scenario: A loaded desktop
  Given High graphics and automatic resolution
  When rendering continues at 35 frames per second for four seconds
  Then reduce the load while keeping the selected ceiling

Scenario: A large screen
  Given a high density phone, iPad and desktop display
  When the display turns from landscape to portrait
  Then each orientation has the same bounded game pixel count

Scenario: Avoid a soft image under moderate tablet load
  Given a tablet using automatic detail at its lowest scene tier
  When it holds 23 frames per second for six seconds
  Then keep an intermediate resolution with the emergency scale reserved for heavier load

Scenario: A power-saving tablet recovers after a fight
  Given a tablet using automatic detail at its lowest scene tier
  When an isolated pause and a sustained slowdown interrupt steady 30 Hz play
  Then only sustained pressure softens the image and the Low pixel budget returns in steps

Scenario: A long wait between two fast draws
  Given a player starts the local profiler
  When a late first timestamp precedes a real 266 millisecond gap and a much slower draw
  Then pair the gap with three milliseconds of game work and 263 milliseconds before the next callback

Scenario: Measure a stutter on the device
  Given a player starts the local profiler
  When a slow frame and world updates straddle a long menu visit
  Then the local breakdown excludes the menu and separates client work from scene preparation and drawing

Scenario: Distinguish the browser clock from skipped world draws
  Given a visible blank page delivering sixty animation callbacks per second
  When only alternate active callbacks draw the world on either side of a pause
  Then the frame harness reports sixty callbacks and thirty drawn intervals per second with the pause excluded

Scenario: Identify a slow frame without changing its detail
  Given a player starts the local profiler
  When a rare hitch interrupts a hundred intervals with the same graphics settings
  Then distinguish the longest interval from p99 and measure each scene stage without counting a draw twice

Scenario: A street performer passes behind a building
  Given a solid house between the camera and a street performer
  When the wall fades and the camera turns away under a moving light
  Then skip only the fully concealed or offscreen rig and keep its shadow when needed

Scenario: A turn reveals two separated parts of a street
  Given three adjacent runs of street triangles
  When the near and far runs remain visible around a hidden middle
  Then transfer only the moved run and restore only the overwritten slot at full detail

Scenario: A tower casts a shadow from outside the screen
  Given the moon and the player look in different directions
  When the city checks masonry against both views
  Then include each visible or shadow casting section and keep all sections if the shadow view is missing

Scenario: A group changes outfits during combat
  Given a remote mage with a complete outfit and a cold replacement
  When the first fitting step consumes the shared frame allowance
  Then keep the previous outfit moving until the new face body and inlay are ready together

Scenario: A group enters the street together
  Given six distant arrivals with ready outfits and a nearby attacker
  When the renderer prepares the crowd during one frame
  Then four distant rigs and the attacker appear and the other two can follow next frame

Scenario: A pack attacks as the player arrives
  Given an unfinished distant outfit and two cold attackers
  When their first construction steps consume the frame allowance
  Then continue the same work next frame without draining either queue
```

In live play show an urgent actor at once, including its position, attack warning, spell origin, health and targeting. If an outfit is still being built, use a temporary figure until the detailed rig is complete. A stall keeper or indoor speaker must also be visible and available while their costume is prepared. Keep the local mage and loading screen at their selected detail. See [renderer pacing](../design/renderer-pacing.md).

In Settings → Diagnostics, offer a one-minute sample of active gameplay. Keep it in memory, stop on request and forget it when the session ends. Show frame hitches, observed world-update gaps and their variation, and separate client, scene and submission times. GPU timing is optional. Skip unavailable samples without waiting for the GPU. Never include these measurements in the copyable or sendable report. The issue selector and one-time consent continue to apply only to that report.

During the [local timing test](../design/renderer-pacing.md#timing-the-longest-interval), measure the interval between actual callback entries. Split its maximum into work through the end of the earlier game loop and the remaining time until the next entry. Show WebGL submission within that work. Show a GPU duration for the interval only when the corresponding draw was measured successfully. Support both languages and small screens. Preserve the existing report contract, quality controller and simulation clocks. Compare sustained crowded touch play with and without extra browser instrumentation.

The [loopback frame harness](../../tests/frame-profile.mjs) compares the same page before navigation and in active play. Keep existing draw statistics and [report callbacks separately](../design/renderer-pacing.md#callback-reference), including visible intervals with no world draw.

A single 250–2,000 ms interruption on a stable 30 Hz tablet must leave the image sharp. Recurrent long frames still count. After a real slowdown, let the mobile Automatic buffer recover before increasing scene cost. Allow a stable 30 Hz display to restore Low. When a higher setting immediately loses its frame rate, wait longer before trying that same step again. A menu or hidden page breaks consecutive samples. Keep manual settings, model detail overrides and the selected preset independent.

## Phase 11 · Heat and memory during travel

Use [local native readings](../design/renderer-pacing.md#device-pressure) alongside repeated travel. Expose current and peak thermal state when available and platform-specific memory information without exporting it to the game, saving it, changing player preferences or polling during draws. Keep unavailable readings explicit. Compare resource ownership at the same stop after warm-up.

**Physical acceptance remains manual.** Given a phone running a diagnostic build, when the tester reopens Device settings during a warm journey, then the current thermal reading can recover while its observed peak stays visible. Unsupported Android versions show unavailable. The native sheet must still cancel and apply normally. Repeat on actual Android and iOS hardware and record settings, interruptions and frame intervals privately.

## Detail overrides

Temporary congestion on a fast screen must leave the player's detail ceiling and preferences intact. A group of slow frames confined to a short burst is insufficient to lower the scene tier when normal play stays smooth. Require sustained load or recurring interruptions. Defer the canvas change until the current draw finishes and discard superseded requests. Keep the existing lighting when the automatic controller crosses Balanced. See [the decision and exceptions](../design/adaptive-recovery.md#keeping-detail-during-a-short-interruption), [lighting rules](DD-051-lights.md) and [browser checks](../../tests/quality-switch-browser.mjs).

For 0.34.1 keep the existing near and distant costumes, face geometry, animation clock and shadow settings. Skip a rig's matrix traversal only if its whole padded body is hidden from the camera and no current shadow needs it. Never skip the local mage. Keep attacks, target selection, bearings, nameplate priority and warning circles independent of rig visibility. A cut, newly visible wall edge or fading house must restore the current pose in that frame. Keep the original material order and triangle detail in every submitted building section.

For 0.34.0 preserve the selected drawing buffer, character detail, scenery, lighting, shadow cadence, effects and controls. Compare the same camera and journey on both tablet Low and desktop Ultra. Reuse an [exact ground sample](../design/ground-sampling.md) within its frame. For flying wildlife reuse only a matching grid and realm timestamp, then evaluate visibility, wing motion and the current camera on each display frame.

Show the worst frame interval and p99 separately. Within preparation, time the world and scenery, actors, effects and labels, and scene matrices. Count average draw calls and triangles including shadow and film passes, and peak textures and geometries. Keep these numbers local and bounded. Unsupported GPU timers must not block drawing. Never report a desktop simulation as evidence of tablet hardware performance.

On a forest walk or camera turn, skip unchanged instance matrices in GPU updates. Preserve order and every visible transform at GPU precision. Changes queued while hidden must survive the next rebuild. A fade must never rescale the root position or accumulate across frames.

Full character detail applies at creation to monsters and residents as well as the mage. Keep the compact automatic budgets available when the player prefers performance. Check the [monster render audit](../evidence/monster-render.md) and [frame budget](../../src/render/frame-budget.js). [Street residents](../../src/render/world/city.js) follow the same character detail preference.

During crowded play, bound [remote outfit changes](../design/renderer-pacing.md#live-outfit-changes) independently of first arrivals. Preserve the local mage, attack clocks, warning, motion and chosen quality. Abandon obsolete requests. Measure the worst live interval separately from capture delay on Low touch and Ultra.

During a turn in Low, keep unchanged sections in the current index buffer. Preserve exact triangle order across a hidden gap, delayed draws, shadows and a change to full detail. For [crowd timing](../design/renderer-pacing.md#timing-the-longest-interval), record callback timestamps and entry times separately. Keep diagnosis local to the test page.

## Decisions

[Adaptive scene and pixel recovery](../design/adaptive-recovery.md)

[Rendering budget and exceptions](../design/crowd-animation.md)

[Actor visibility](../design/actor-visibility.md) · [Building sections and shadow passes](../design/scenery-visibility.md)

[How a frame reaches the screen](../guide/frame-time.md)

[Exact terrain and actor heights](../design/ground-sampling.md) · [Magic Schools portraits](../design/school-portrait.md)

## Implementation

[Android controller](../../mobile/android/GameActivity.java) · [Android readings](../../mobile/android/DeviceSettings.java) · [iOS controller](../../mobile/ios/Velthrain.swift) · [iOS sheet](../../mobile/ios/DeviceSettings.swift)

[Camera ground samples](../../src/render/ground-sampling.js) · [Camera pose](../../src/render/camera.js)

[HUD](../../src/main.js) · [Signature spell](../../src/client/grimoire.js) · [Rifts](../../src/expeditions/rifts/rift-ui.js) · [Standing browser check](../../tests/local-profile-browser.mjs)

[Crowd scheduler](../../src/render/actors/approach.js) · [Local rotation](../../src/render/motion/joint-rotation.js) · [Skin shader](../../src/render/actors/surface-detail.js)

[Actor bounds](../../src/render/actor-visibility.js) · [Masonry](../../src/render/world/masonry.js) · [Static batches](../../src/render/world/visibility.js) · [Street schedules](../../src/render/world/city.js) · [Architecture](../../src/render/world/architecture.js) · [Realm](../../src/render/realm.js)

[Runtime](../../src/client/mobile-runtime.js) · [Resolution policy](../../src/render/frame-budget.js) · [Scene](../../src/render/view.js) · [Local profiler](../../src/client/local-profile.js) · [GPU timer](../../src/render/gpu-profile.js) · [Diagnostics screen](../../src/client/diagnostic-ui.js)

## Verification

[Phase 19 measurements and physical acceptance](../evidence/phase-19.md) · [Automatic image replay](../../tests/adaptive-browser.mjs) · [Skyline coverage](../../tests/escarpment.test.js)

[Intervals during repeated travel](../design/sustained-play.md#messages-between-draws) · [Phase 12 measurements](../evidence/character-return.md)

[Phase 11 evidence](../evidence/session-pressure.md) · [Native settings](../../mobile/native.md) · [Resource comparison](../../tests/sustained-profile.test.js)

[Phase 10 measurements](../evidence/callback-pacing.md) · [Local profile](../../src/client/local-profile.js) · [GPU timer](../../src/render/gpu-profile.js) · [Device display](../../src/client/diagnostic-ui.js)

[Phase 9 evidence](../evidence/crowd-pacing.md) · [Refit and timing checks](../../tests/crowd-refit.test.js) · [Moving crowd](../../tests/crowd-profile.mjs)

[Standing frames in Chrome](../evidence/scheduling-0440.md#standing-in-chrome)

[Recovery and interruptions](../../tests/adaptive-recovery.test.js) · [Long play replay](../../tests/adaptation-profile.mjs)

[Crowd steps](../../tests/crowd-steps.js) · [Frame replay](../../tests/animation-profile.mjs)

[0.34.4 evidence](../evidence/combat-0344.md) · [Regression tests](../../tests/tablet-actors.test.js)

[0.34.1 results](../evidence/visibility-0341.md) · [Camera and walls](../../tests/actor-visibility.test.js) · [Shadow and index tests](../../tests/scenery-visibility.test.js) · [City replay](../../tests/scenery-replay.mjs) · [Pixel and timing comparison](../../tests/visibility-browser.mjs)

[0.34.0 results](../evidence/rendering-0340.md) · [Cold and warm routes](../../tests/render-profile.mjs) · [Forest replay](../../tests/forest-transfer.mjs) · [Instance updates](../../tests/scenery.test.js) · [Actor placement](../../tests/ground-sampling.test.js)

[Steps](../../tests/frame-steps.js) · [Measurement](../../tests/frame-profile.mjs) · [Results and limits](../evidence/steady-stride.md) · [Ultra comparison](../../tests/ultra-clarity-browser.mjs) · [Tablet tests](../../tests/graphics-preferences.test.js)

[Local sampling tests](../../tests/local-profile.test.js) · [English and Czech device flow](../../tests/local-profile-browser.mjs) · [Tablet procedure and browser evidence](../guide/frame-time.md#measure-one-minute-on-a-tablet)
