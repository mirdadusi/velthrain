---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Continuous realm observation

[DD-080](../requirements/DD-080-observation.md) extends [the two-hour procedure](realm-endurance.md). The question is whether one live world can run all day without a slow receiver, a resource leak or a restart. Short tests and synthetic fixtures validate instrumentation. Only the complete [day report](../../tools/day-report.mjs) can establish a day on the tested machine. See [0.37.0 evidence](../evidence/stability-0370.md) for what has actually run.

## Run locally

Use the existing installation on a quiet computer. Keep it powered with the lid open. Avoid concurrent builds, battery use, changing source and other heavy workloads. On macOS `caffeinate -i` prevents idle sleep for the life of this command. A closed lid can still suspend the test. On another operating system use the normal local power controls.

```sh
# Fast path for development, about two minutes plus registration and muster
npm run test:observation

# Full qualification on macOS, in one quiet window
caffeinate -i node tests/observe-realm.mjs --through-day
```

As an alternative on a Mac, use `node tests/observe-realm.mjs --through-day --wait-for-power` without an outer sleep inhibitor. It records `waiting-for-power`, checks for external power once per minute for at most 24 hours and allows sleep while waiting. Wall time includes sleep. On power it checks the original source and disk reserve, then starts its own idle sleep protection. A lid closure can still interrupt the run. The first active power failure ends the sequence. There is no automatic retry. To cancel a detached wait, verify the PID in the private status file still belongs to this supervisor and send it SIGTERM. Do not start a second sequence concurrently.

Choose a single path. For a two-hour check use `--through-two-hours`. The [supervisor](../../tests/observe-realm.mjs) always starts with a 120-second mixed Alderwick rehearsal. A longer sequence starts a fresh two-hour world after that passes. A day requires a passing two-hour result and adequate storage. The final 86,400-second run starts a fresh world and keeps it alive for all 144 intervals. Setup time is additional. Every stage uses 200 generated accounts, one isolated server, one generator and direct WebSockets on loopback. Account creation, travel, casts and shutdown use the normal server code. The rehearsal alone seeds the evening start. No external service, billable runner or live account is involved.

The command prints a private directory under `test-results/`. Read `status.json` for state, current duration, PID, candidate fingerprint and Node version. Each stage has its own progress log, observation journal, measurement with restore row and, on success, a report. A status of running after an unexpected host interruption is insufficient. Verify the process and heartbeat age. Stop deliberately with Ctrl+C in the foreground. Preserve the partial logs. Start a fresh run after interruption.

```sh
# Run from the game root using the directory printed by the supervisor
node tools/day-report.mjs "$RUN/120-watch.jsonl" "$RUN/120-play.jsonl" --rehearsal
node tools/day-report.mjs "$RUN/7200-watch.jsonl" "$RUN/7200-play.jsonl" --require-two-hours
node tools/day-report.mjs "$RUN/86400-watch.jsonl" "$RUN/86400-play.jsonl" --require-day
```

## What moves between processes

```mermaid
sequenceDiagram
  participant R as Local supervisor
  participant G as 200 client sockets
  participant H as Disposable server
  participant J as Private journal
  R->>G: Start a stage with a fixed seat limit
  G->>H: Register, refuse seat 201, muster
  loop Measured play
    G->>H: Sample controls at 30 Hz
    H-->>G: Per-player world updates
    H-->>G: Five-second aggregate over process IPC
    G->>J: Resource heartbeat and receiver intervals
  end
  G->>H: Stop and verify checkpoint
  H-->>G: Matching progress count
  G->>G: Reload accounts and match every hero
  R->>J: Reconcile journal with final result and restart
```

[The fixture](../../tests/realm-capacity.mjs) sends resource pulses over the existing local child-process channel. A separate reply emitter prevents a pulse from satisfying a save or stop request. Counters reflect the [host collector](../../src/server/realm-ops.js). Pulse fields include elapsed time, PID, cumulative steps, save count and maximum duration for the period, peak queued bytes, remaining space, world file bytes, warnings, failures and connection changes. Each process contributes resident memory, used heap and CPU. CPU is process time divided by wall time. It can exceed 100% on multiple cores. Reported MiB use 1,048,576 bytes.

The [journal](../../tools/realm-observation.mjs) opens a fresh private file exclusively, limits writes to 32 MiB and retains no messages, credentials, character records or account names. Each write goes to the OS before the next record. A power loss can truncate the file. The report rejects incomplete lines and missing samples. The supervisor compares the code fingerprint around each stage. The [shared fingerprint](release-checks.md#freeze-once-and-check-often) now covers the host and browser entries, Vite configuration, public assets, source, tests, tools and package manifests. The status includes the successful stage IDs in order. Use `npm run release:check -- --day DIRECTORY` to check the frozen web output and replay the evidence. Record the Git revision, machine and runtime separately. A checksum cannot detect an edit reverted between checks.

## Diagnosing stalls

For a running or interrupted stage, point `RUN` at the supervisor's private directory. Use the stage's matching journal. This local command only reads the file.

```sh
node tools/day-report.mjs "$RUN/86400-watch.jsonl" --inspect
```

Inspection always returns `status: unqualified` for a valid journal, including after a complete run. It checks every heartbeat and completed interval with the release reader. A broken record, missed activity or failed sample stops the command. `lastHeartbeatMs` measures elapsed time at the latest server sample. `completedSeconds` covers the contiguous intervals used for clock and per-receiver statistics. Check the journal timestamp and supervisor separately to learn whether the host is still running. Only the full procedure above checks shutdown and restored progress.

The [interrupted Mac run](../evidence/qualification-0372.md#interrupted-day-on-28-december) recorded a slow save near a long update gap. Its single save maximum could belong to any of three write paths. For new observations, the [private probe](../../tools/realm-observation.mjs) wraps the disposable host metrics. Only the local `--watch` fixture uses this wrapper. These timings stay out of public dashboards, player messages and tester reports. The separate [save pause notice](progress-commit.md) controls input recovery.

Read each five-second `timings` object together with its neighbours. All durations are in milliseconds. Each peak describes one window and resets on the next sample.

| Fields | Interpretation |
|---|---|
| `deliveryMs`, `deliveryAtMs` | Longest interval between consecutive decoded updates for any receiver during this pulse and when the later update arrived. The generator clock starts with measured play. The separate interval limits still include a silent tail. |
| `hostLoopMs`, `generatorLoopMs` | Independent peaks from the Node event loop monitors. The sampling resolution is 20 ms, so readings near 20 ms are normal. A blocked generator can make many receivers appear to pause together. |
| `tickMs`, `lateMs` | Longest host update and largest deadline overrun. They can come from different callbacks. |
| `progressMs`, `backgroundMs`, `barrierMs` | Maximum gameplay checkpoint, routine background save and synchronous transaction save. The largest of the three must equal `saveMs`. |
| `progressPhases` | Capture, write, flush and filesystem publication times for the single longest traced gameplay save completed in that pulse. These are elapsed times including any scheduling delay. When the second file wins, `spareWaitMs` separates the delay before opening it from its actual write time. A missing trace omits the breakdown. |
| `publicationMs`, `publicationAtMs` | Longest wait from starting a public progress write to readiness to broadcast, including ordered follow-ups. Its end time uses the host clock from the start of measurement. The wait excludes sending updates. |

Server heartbeats use the same monotonic time source as simulation. The generator still aborts if its wall and monotonic clocks diverge by at least one second. Both elapsed clocks start around the local start acknowledgement, with a small IPC offset. A peak belongs to the window in which it finishes. If a slow publication ends just before a delayed update, inspect the previous host sample as well. If the generator loop alone stalls, inspect the load process first. Matching peaks suggest a reproduction to try. They cannot establish a cause on their own. Keep the durable reward rule in [progress commits](progress-commit.md).

The [report](../../tools/day-report.mjs) lists `timingPeaks` for the whole run and up to three `slowWindows` ranked by received update gaps of at least 250 ms. Recheck the raw journal for additional gaps. Timing version 1 requires complete measurements and reconciles host loop, deadline and all three save peaks with the independent final health summary. Older headers still replay without timings. The [synthetic day](../../tests/realm-observation.test.js) checks the encoded byte budget for all 17,280 pulses and 144 delivery intervals. The file cap and qualification rules remain unchanged. After rolling back the probe, retain the corresponding reader for each existing journal. Start a fresh sequence after any code change.

## Thresholds and failure behavior

For an `activity` failure read the last journal entry and the preceding progress window together. The reported second closes a ten-second window. Each mage contributes its first position update at or after the midpoint. A later successful travel request cannot repair that sample. Separate combat at the previous stone from deaths, out-of-range positions and waiting for travel. The [Alderwick example](../evidence/qualification-0372.md#alderwick-departure) shows how to reproduce a possible mechanism without inferring an individual's hit history. After changing the generator, freeze again and restart at the rehearsal.

When the supervisor catches SIGINT, SIGTERM or SIGHUP it records `interrupted` and the signal in the private status file. Compare the signal time with the Mac boot time to distinguish a restart from a manual stop. A sudden loss of power can still leave stale `running` status. Older versions recorded `failed` even for external signals. [Release validation](../../tools/release-check.mjs) accepts only a completed, independently verified sequence.

If the private status file reports `off-ac-power`, the Mac lost external power. Even a full battery triggers this guard. A `disk-reserve` reason means the journal or temporary volume could not meet the free space requirement. Check the last heartbeat and local power history when reviewing those runs. Only allowlisted stop reasons go into the status file. Keep detailed errors in the private logs. A stage halted by either guard supplies partial evidence only.

| Window | Evidence and rejection rule |
|---|---|
| Each update | Keep bounded histograms per receiver for the entire run, each travel phase and the current interval. Carry the last timestamp across a boundary so one long gap cannot become two short ones. Check the final silent tail. |
| Every five seconds | Reject a stale or non-monotonic heartbeat, different host, lost socket, reconnect, skipped delivery, failed save or critical alert. Keep noncritical warnings visible for review. The generator stops after six seconds without a pulse. A supervisor also checks power, disk and the age of the journal. |
| Every ten seconds | Each count must independently reach 190 for movement, successful casting and arrival. Position is sampled midway through each window. Keep failures even when subsequent movement succeeds. |
| Every ten minutes | Each receiver must sustain at least eight updates per second, p95 below 200 ms and a maximum gap below one second. Validate world speed between 99% and 101%. Record p99 and the longest gap. The short rehearsal ends with one partial interval. |
| End of stage | Reconcile all receiver frame totals, server windows, elapsed time, steps and save totals with the second evidence file. Check [the full workload](../requirements/DD-006-capacity.md), all original heroes, their persisted fields and a successful final save. A day includes 120 attacks in alternating towns. The two-hour check requires ten. |

The full-run memory summary retains up to 122 observations per ten-minute bucket, then summarizes them. Keep twelve buckets for two hours and 144 for a day. The last sample belongs to the last bucket even when IPC adds milliseconds. Earlier code could create a thirteenth bucket. Compare hourly minima of server RSS, server heap, generator RSS and generator heap in that order. Investigate sustained growth after warm-up alongside external memory, array buffers and queue peaks. A successful delivery report does not certify the absence of a leak. View aggregate and interval results together.

Before starting a day, take twelve times the two-hour log sizes and measured peak world bytes, plus a separate checkpoint and copy, leaving 2 GiB spare. Maintain at least 2,144 MiB on the temporary and journal volumes. The larger projection wins. Space checks do not delete data. A full drive, saturated journal or unavailable filesystem blocks the run. The temporary server is stopped and its synthetic world removed on normal cleanup. A timed-out process is terminated only within that disposable job.

[Regression tests](../../tests/realm-observation.test.js) inject an omitted sample, mixed runs, a failed receiver, a wrong restore, storage pressure, an interrupted interval and a missing final siege. [Executable examples](../../tests/observation-steps.js) distinguish a short report from a complete day. Reconnect and [interrupted upgrade](../evidence/recovery-0360.md) are separate experiments. Public admission still requires independent encrypted evidence.
