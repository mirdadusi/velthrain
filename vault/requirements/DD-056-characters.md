---
id: DD-056
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keep four mages under one identity

The original login and social identity survive a switch. Dormant characters keep their own progress and must remain private.

On **Sign in**, offer a password manager one account name and one existing password, even after visiting **Create account**. Only the public name may carry over. Registration needs two new-password fields. Both ways to sign in authenticate the same account, whether the player resumes or opens the roster.

Distinguish the online Ashen Vale from the solo journey on this device before entry. Identify a returning solo mage separately from the account name. Keep solo progress separate on registration and sign-in. See [journey identity](../design/architecture.md#journey-identity) and [entry choices](../guide/cinder-ring.md#choosing-a-journey).

## Acceptance criteria

```gherkin
Scenario: Returning to the online roster with a separate solo save
  Given a registration form for the first mage
  When the player selects Sign in
  Then both forms explain that online and solo progress are separate

Scenario: A returning player switches from registration to sign-in
  Given a registration form for the first mage
  When the player selects Sign in
  Then the browser sees distinct forms and only one current password on sign-in

Scenario: Old checkpoint
  Given a legacy public mage without slots
  When the owner opens the character list
  Then slot zero keeps the original sign-in and three spaces remain

Scenario: Private roster
  Given a second mage holding a private inventory
  When the owner opens the character list
  Then both names are visible without exposing gear or credentials
```

## Decisions

[Implementation guide](../guide/cinder-ring.md) · [Browser sign-in and AutoFill](../guide/cinder-ring.md#browser-sign-in-and-autofill)

## Implementation

[Account forms](../../src/client/account-form.js) · [Gateway](../../src/client/community.js) · [Panel transitions](../../src/main.js) · [server/characters.js](../../src/server/characters.js) · [server/party-store.js](../../src/server/party-store.js) · [client/roster.js](../../src/client/roster.js)

## Verification

[Steps](../../tests/ring-steps.js) · [characters.test.js](../../tests/characters.test.js) · [Mode changes and remembered names](../../tests/mobile-startup-browser.mjs) · [roster-browser.mjs](../../tests/roster-browser.mjs) · [Recovery](../../tests/recovery-browser.mjs) · [Measurements](../evidence/cinder-ring.md)
