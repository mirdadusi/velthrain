---
id: DD-080
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Continuous realm observation

An operator needs to distinguish an uninterrupted day from a short or stitched run. Exercise exactly 200 local accounts on one disposable host. Preserve the [delivery and activity thresholds](DD-006-capacity.md) and check every ten-minute interval. Track both processes' memory and CPU, disk reserve, timing, queue pressure and progress writes. Stop on missing observations, disconnection, storage pressure or a missed target. Verify all accounts and progress after shutdown. Keep evidence private and bounded.

## Acceptance criteria

Record a caught termination signal as an interruption, distinguishing it from a failed workload. Keep raw error text out of the status summary. Both states must fail the release check. Verify the [stop classifier](../../tests/realm-observation.test.js) and [release reader](../../tests/release-check.test.js).

```gherkin
Scenario: A server monitoring gap cannot be hidden by a healthy final sample
  Given a monitored realm with two complete heartbeats
  When the next heartbeat omits a minute
  Then continuous observation fails even if the game is healthy again

Scenario: Keep the two-hour and day results distinct
  Given a matching restart after a full local two-hour run
  When an operator requests a full day of evidence
  Then the short run cannot certify a day

Scenario: A traveller walks into a warned strike while leaving Alderwick
  Given a departing mage outside a visible knight warning
  When a later position crosses into danger before impact
  Then the mage requests one jump and waits for combat to clear before travel

Scenario: Separate slow progress from unrelated background saves
  Given a slow progress flush while a longer background save completes
  When the observer takes two consecutive samples
  Then each save class and the wait to publish appear only in the first sample

Scenario: Examine a Mac restart
  Given an interrupted day with two saved pulses
  When an operator inspects the journal without a shutdown measurement
  Then the inspection shows elapsed time and saves without certifying a day
```

## Decisions

In the private endurance journal, measure the host and generator event loops separately. Keep the peak tick, deadline overrun, delivery gap and time waiting to publish progress in the same heartbeat. Separate the three kinds of saves and retain the slowest traced gameplay write's phases. Replaying a previous journal must still work. Keep the 32 MiB limit and all existing pass criteria.

Use only received positions and warnings to guide test clients. Continue to count every mage at the first update five seconds into the window. An arrival count of 189 out of 200 still stops the run, including during a siege.

In 0.37.2 a Mac may wait for power before starting the first rehearsal. A deadline, cancellation or changed source prevents launch. After a run starts, a power interruption still invalidates it. The [release check](DD-081-release.md) verifies the matching source, Node version and three ordered runs.

Starting with 0.37.1 the local supervisor records separate reasons for loss of external power on macOS and insufficient disk space. Keep the same thresholds and start again from the beginning after either interruption.

[Continuous observation](../design/day-observation.md) · [Component boundaries](../guide/stability.md)

## Implementation

[Observation](../../tools/realm-observation.mjs) · [Host and clients](../../tests/realm-capacity.mjs) · [Local sequence](../../tests/observe-realm.mjs) · [Report](../../tools/day-report.mjs)

## Verification

[Executable examples](../../tests/observation-steps.js) · [Siege departures](../../tests/realm-siege.test.js) · [Missing and interrupted observations](../../tests/realm-observation.test.js) · [Evidence](../evidence/stability-0370.md)
