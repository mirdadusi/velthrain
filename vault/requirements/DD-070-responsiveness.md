---
id: DD-070
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Responsive controls with authoritative results

A player should see an immediate response to movement and casting. The host still decides which actions succeed. The device must respond to sustained or recurring frame stalls.

Ease a confirmed, continuously held walk when updates arrive late. Limit the distance shown without confirmation. Stop predicting on release, collision, expiry or an explicit save pause. Reconcile a burst in order. Never extend the host input lease, anticipate damage or collect an item from a projected pose.

Compare gaps between server sends with gaps at the browser. Count long gaps where the walk reached its limit separately from slow frames. Keep one bounded breakdown of the longest paired gap, even if a later burst finishes after the preview opens. Do not retain coordinates, clocks, input history or packet contents. Accept reports and state messages from the prior version.

When a player reviews a freeze, show which measured work preceded the gap. Limit the optional report to eight recent freezes and bounded graphics timings. Keep it independent of the local profiling session. Preserve consent, existing reports, the 24 KiB upload limit and the exclusion of device identity, game content and absolute timestamps.

On a freeze, include the previous complete scene phases and renderer counts. Distinguish shadow work inside the draw and count paired delivery gaps containing a render of at least 250 ms. Suppress changes in resource counts across pauses. Never force a GPU wait or start the optional local profiler on the player's behalf.

On an explicit save pause, hold the last displayed position and stop sending gameplay input. Drop pending movement history, spell gestures and unsent actions. Accept direction changes and releases while waiting. The next authoritative state resumes held movement immediately with a new sequence number. Keep old taps, jumps, auto-casts and purchases cancelled. Other notices and delayed packets alone must leave input active.

A mage changing schools during a cold preview should see the latest selection without restarting the same model. Keep the existing visual tier and all three facial atlases. Give the browser a chance to paint the controls between uploads. Discard obsolete builds on a different surface, detail tier or outfit, and leave the controls usable if WebGL becomes unavailable.

If a confirmed straight walk runs out of prediction and an ordered burst then catches up, smooth the already confirmed distance for at most 250 ms from the first returning state. Keep the 300 ms speculative distance limit, input expiry and existing save-pause, combat and transfer rules. Stop the extra smoothing when direction or eligibility changes. Keep the displayed endpoint walkable. See [movement recovery](../design/walk-continuity.md#confirmed-burst-recovery).

On the longest paired update gap, include the [browser event age](../design/delivery-timing.md#browser-event-age) if the local timestamp is usable. Show it in both languages and private review. Keep raw timestamps out of reports and accept older reports without this measurement.

During a 1,168 ms interruption, spread the remaining travel of a confirmed walk across visible frames as long as fresh input continues. Stay within 300 ms of travel. If the input timer stalls while frames continue, sample current controls without replaying missed polls or resending actions. An inactive page, blocked thread or explicit save pause cannot generate fresh movement.

Rapid changes of stick direction and release must not move the displayed mage at the instant a new command is sampled during an interruption. Keep [input history bounded](../design/walk-continuity.md#rapid-steering). If the history fills, hold the pose until a fresh state arrives. Keep forwarding commands and respect release and expiry.

## Acceptance criteria

```gherkin
Scenario: A quick series of turns ends before the next state
  Given the same eastward walk on the client and the host
  When the stick alternates diagonals every 33 milliseconds and releases during a 1168 millisecond gap
  Then each turn preserves the current position and the released mage stays put

Scenario: A renewed walk continues through a long interruption
  Given the same eastward walk on the client and the host
  When the client keeps renewing east for 1168 milliseconds without a state
  Then the last half second still advances within the original travel limit

Scenario: A long draw overlaps an update gap
  Given an active frame with a shadow pass and program growth
  When the next frame and state arrive 480 milliseconds later
  Then the report separates drawing and shadows and marks the paired gap

Scenario: Moving through a touch command
  Given a mage holding the stick east
  When the touch Ultimate arrives without movement axes
  Then walking continues until the original lease expires

Scenario: An online mage walks east during a late update
  Given the same eastward walk on the client and the host
  When a world update arrives after a 250 ms gap
  Then the displayed mage continues forward during correction

Scenario: A long interruption ends with a burst of confirmed walking
  Given the same eastward walk on the client and the host
  When a held walk receives eleven straight steps together after a long gap
  Then the displayed mage resumes without jumping and catches up within a quarter second

Scenario: An update waited between browser event creation and handling
  Given a walking mage waiting for a normally paced server
  When a delayed browser message reaches the handler with a usable event timestamp
  Then report its age separately from decode and host spacing without saving the timestamp

Scenario: Recover from a confirmed save pause
  Given a mage holding a direction with a spell awaiting confirmation
  When the host pauses for a save and the first real state arrives
  Then the client immediately sends the held direction without replaying the spell

Scenario: Distinguish delayed updates from an interrupted game loop
  Given two long gaps between world updates
  When the game submits frames throughout only the first gap
  Then the optional report distinguishes the gaps without recording player input

Scenario: Separate host pacing from a burst of delayed states
  Given a walking mage waiting for a normally paced server
  When three states arrive together after the walk reaches its limit
  Then the longest paired gap shows the hold and burst without a server send stall

Scenario: Locate a graphics change around a freeze
  Given a graphics change and a shader submission during active play
  When the next frame arrives after a long pause and draws quickly
  Then the freeze report keeps the preceding work separate from the recovery frame

Scenario: An unavailable spell
  Given a local spell gesture awaiting approval
  When the server acknowledges the input without a cast
  Then the gesture stops and the client awards no hit

Scenario: Intermittent freezes
  Given a tablet using the Low preset
  When an 800 ms stall interrupts every fifteenth frame
  Then detail drops to the emergency scale and stays there

Scenario: A confirmed ice crown on a slope
  Given a confirmed ice signature crossing uneven terrain
  When its 24 spikes rise together
  Then one instanced draw keeps all 24 original ground heights and the same expiry

Scenario: Two ice spikes overlap the mage near Veilfall
  Given a confirmed ice signature crossing uneven terrain
  When its 24 spikes rise together
  Then overlapping ice blends with the scene and the time dial still adds light
```

## Decisions

[Pacing a walk](../design/walk-continuity.md), [server timings](../design/delivery-timing.md) and [reading the paired intervals](../guide/diagnostic-reports.md#paired-delivery-intervals) describe the two clocks, player-visible limits and exceptions.

[Frame attribution](../design/sustained-play.md#measuring-a-freeze) and the [operator guide](../guide/diagnostic-reports.md#reading-a-freeze) describe the difference between submission time, shader readiness and a frame gap. The [buffer tests](../../tests/diagnostic-buffer.test.js) check the timing boundary and the [payload tests](../../tests/diagnostic-report.test.js) check privacy and size.

[Resuming after a save](../design/sustained-play.md#resuming-after-a-save) explains why an explicit pause and a delayed update require different treatment. [DD-075](DD-075-progress.md) covers the host's decision to withhold progress.

[Walking through delayed updates](../design/sustained-play.md#walking-through-delayed-updates) and [reading the gap counters](../guide/diagnostic-reports.md#walking-and-world-updates) cover local movement, collision and the limit on replay. Keep the optional report independent of the detailed local profiler.

[Rendering budget and exceptions](../design/spell-work.md) keep all 24 Winter Crown spikes, their timing and the cyan school tint. Blend translucent facets over the scene at a maximum of 38% opacity per face. Keep the time dial and common cast cues luminous.

[Schedule the school portrait](../design/school-portrait.md) independently from gameplay and admissions.

[Separate visual feedback from committed changes](../guide/review-031.md#3-where-each-job-belongs) and retain compatibility with older installations. [Save and resume](../design/progress-commit.md) defines when input pauses and how a lost connection recovers.

## Implementation

[Scene hooks](../../src/client/scene-timing.js) · [Reading a freeze](../guide/diagnostic-reports.md#reading-a-freeze) · [Reproduction and checks](../evidence/rendering-0375.md)

[State handler](../../src/main.js) · [Paired updates](../../src/client/delivery-report.js) · [Diagnostic allowlist](../../src/net/diagnostics.js)

[Signature batching](../../src/render/spells/ritual-fx.js) · [Storm](../../src/render/spells/sorcery.js) · [Particle motion](../../src/render/spells/spray.js)

[Controls](../../src/client/controls.js) · [Local prediction](../../src/client/prediction.js) · [Server input](../../src/server/realm-input.js) · [Frame controller](../../src/client/mobile-runtime.js)

## Verification

[Browser jitter and interruption test](../../tests/delivery-browser.mjs) · [Gap assertions](../../tests/response-steps.js) · [Release measurements](../evidence/delivery-0374.md)

[Keyboard, stick, goal and spell cancellation](../../tests/controls-input.test.js) · [Prediction and sequence recovery](../../tests/responsiveness.test.js)

[Timing aggregates](../../tests/diagnostic-report.test.js) · [Deferred public and party messages](../../tests/diagnostics-browser.mjs) · [Follow-up checks](../evidence/walking-and-loot.md)

[0.34.5 device and rendering checks](../evidence/viewport-0345.md)

[Ice crown steps](../../tests/spell-work-steps.js) · [Effect replay](../../tests/spell-profile.mjs)

[0.34.4 evidence](../evidence/combat-0344.md) · [Regression tests](../../tests/spell-work.test.js)

[Portrait scheduling and cancellation](../../tests/school-portrait.test.js)

[Executable steps](../../tests/response-steps.js) · [Timing and ordering](../../tests/responsiveness.test.js) · [Browser taps](../../tests/responsiveness-browser.mjs)
