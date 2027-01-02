---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Alpha feedback patch 0.45.2

2 January 2027 · [Release checks](../design/release-checks.md#alpha-patch-0452) · [Previous release](rollout-0451.md) · [Tester route](../../mobile/play/closed-test-feedback.md)

The owner authorized a bug fix release to the existing shared web game and the Google Play closed Alpha. This branch carries [steering during delayed delivery](phase-18.md) and [tablet rendering](phase-19.md), including the [Low silhouette correction](phase-19.md#white-outline-on-the-local-mage). No change to world rules, account data, report uploads, public capacity or enrollment. The local timing test stays on the device. Physical Redmi frame pacing, sustained heat and the cause of the intermittent WebKit pause remain open. No new endurance qualification.

## Web

Candidate for the existing shared origin with a 200-seat limit. Baseline 0.45.1 uses entry `DAZn-Qkc`. Existing Android and iOS clients can load new web assets independently of a store update.

## Android

Play Console showed 4501 available to closed Alpha testers before the update. The candidate uses `tech.inspaired.velthrain` with code 4502. [Release notes](../../mobile/play/README.md#android-0452-4502-closed-test-notes).
