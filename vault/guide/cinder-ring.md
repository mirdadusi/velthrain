---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# The Cinder Ring implementation guide

Use [the Vaultbench project](../projects/velthrain.md) to start with a behaviour. Open the corresponding requirement and run **Terminal → Run Task → Velthrain · Run open requirement**. The runner reads the Given, When and Then lines straight from the note. Add a failing case in [the step definitions](../../tests/ring-steps.js), fix the smallest owning module and run the complete feature test before changing a view. Run `npm run guide:write` after adding modules and `npm run guide:check` before committing.

## Getting from the title to a street

[DD-054](../requirements/DD-054-streaming.md) and [DD-055](../requirements/DD-055-detail.md) cover the work that fits in a frame. At 60 Hz one frame has about 16.7 ms to process input, update poses, submit rendering work and allow the browser to present it. A complex building can stall even a one-player session.

1. [The browser entry](../../src/main.js) requests the renderer on input in either account form, except in data-saver mode. The player can still read privacy information or delete an account without starting WebGL. The map draws in slices. A solo save supplies its own arrival position. Before online sign-in succeeds the browser can only anticipate Sanctuary.
2. [The slice runner](../../src/render/slices.js) calls a generator until it consumes its time budget, then sends a message to schedule another browser task. A generator preserves its local variables at each yield. If travel beats preparation, finish the same generator synchronously. Publishing half a buffer could draw a wall with missing triangles.
3. [Terrain](../../src/render/terrain-cache.js) prioritises the visible region, reserves space for incoming tiles, and uses spare capacity for common waystone landings. The limit stays at 42 tiles. See [terrain streaming](../design/terrain-streaming.md) for the shared worker deadline, immediate landing fallback and cancellation rules. On eviction, release both the land mesh and the water geometry attached to it. Forest sectors store typed arrays and drop older sectors outside their retention radius. [Street residents](../../src/render/world/city.js) can retire after eight seconds away. Their meshes release shared outfit references through the existing byte-limited pattern cache.
4. [Architecture](../../src/render/world/architecture.js) builds a nearby interior on approach. Large halls retain the two most recent entries. Permanent city plots and story interiors have their own fixed identities. Completed batches can compile against the same lights, tone mapping and render target as the real scene while still detached. [The view](../../src/render/view.js) also prepares the first mage and approaching merchants. The GPU driver can still do work on the first actual draw.
5. The scene resolution setting scales the selected quality tier by 0.75, 1 or 1.25, capped at device pixel ratio and three million mobile or six million desktop pixels. Labels keep a separate allocation. CSS and picking use screen coordinates. Shadow detail can follow the quality tier or be fixed to off, 1024, 1536 or 2048. A fixed high shadow tier can cost frame time even when adaptive resolution reduces the scene buffer.

### Cache ownership

[Vite](../../vite.config.js) derives a SHA-256 revision for each public material. [The static server](../../src/server/static-site.js) checks the exact URL shape, byte limit and revision of the actual bytes. [The worker](../../public/vale-worker.js) may retain up to 16 matching material requests of 1.5 MiB each and 32 generated bundles of 1 MiB each if a proxy rewrites immutable headers. The maximum combined response body allowance is 56 MiB per scope. The browser manages its own HTTP cache separately. A digest mismatch, private or no-store response, redirect, partial range, signed-in API call or invitation must never become a worker entry. Stale versions leave in insertion order. Do not clear the browser profile to fix rendering problems. It can contain solo saves and private party keys.

## Choosing a journey

On the title screen, **Play solo** starts a local mage. **Continue solo** shows the name used when resuming the device save. **The Ashen Vale** marks the online route. On either account form, the solo button below the form uses that same device save. When there is no solo save, the solo appearance controls on Sign in belong below the account form. A returning online mage already has an appearance.

Use your first online mage’s name to sign in. **Sign in and play** resumes the account’s last active slot. **Your characters** shows the roster after authentication. A solo mage with the same name is independent. A private party has its own entry. Switching journeys should never copy equipment, replace the solo save or expose dormant online names before authentication.

The [menu](../../src/main.js) reads the existing solo save and local name preference. The [gateway](../../src/client/community.js) escapes that name before putting it on the solo control. Only a remembered account name can prefill sign-in. No new storage or save conversion is needed. Verify [DD-056](../requirements/DD-056-characters.md) with the [two-journey browser test](../../tests/roster-browser.mjs) and [Phase 17 results](../evidence/phase-17.md).

## Browser sign-in and AutoFill

[DD-056](../requirements/DD-056-characters.md) covers the original mage name across entry and character selection. The browser may have a saved password even when Velthrain has no local `dd.accountName`. In that case select **Sign in** from the initial registration screen. A remembered name opens sign-in directly.

The [gateway](../../src/client/community.js) mounts one [account form](../../src/client/account-form.js) at a time. Registration and sign-in used to share their form and field identifiers. Safari could suggest generating a password on sign-in even with the current-password hint. Keep distinct form names, IDs, field names and labels across the two screens. Follow [Apple’s AutoFill guidance](https://developer.apple.com/documentation/safari-developer-tools/autofill) and [sign-in form guidance](https://web.dev/articles/sign-in-form-best-practices).

| Selection | Browser fields | Result |
| --- | --- | --- |
| Sign in | `loginForm` with `username` and one `current-password` | **Sign in and play** or Enter resumes the last mage. **Your characters** authenticates before showing the roster. |
| Create account | `accountForm` with `username` and two `new-password` hints | Check matching passwords and realm rules before requesting registration. |

[Panel changes](../../src/main.js) discard the previous inputs. Carry only the public name through tab changes, a failed login or [account recovery](safe-return.md). Keep password values out of the markup, browser storage, URLs and diagnostics. The browser decides which saved credentials to offer.

For a native check on macOS and iOS, use a test account saved for the game host. Select **Sign in** from **Create account**, then try a fresh visit with a remembered name. Focus the password field and confirm Safari offers the saved account. Switch back to registration and check that generation is available there. Keep passwords and AutoFill menus out of captures.

## One person, several mages

[DD-056](../requirements/DD-056-characters.md) starts at [the authenticated character chooser](../../src/server/characters.js). Slot zero always supplies the login. A legacy save without a slot is already valid. A modern quick sign-in requests the last selected slot. A client without a roster capability returns to slot zero. Roster requests authenticate first and return only appearance, name, level, slot and selection information. Never put a password or a verifier into the roster.

The server holds one active hero per account. A switch moves the old hero, cycle and owned drops to the inactive list, restores the requested hero, updates name lookup and saves before publishing the new state. Inventory, quest progression, appearance, gold and market receipts belong to a slot. The account ID owns friends, clan, blocks, moderation, damage penalties and listing limits. The market must pay even an inactive seller into the correct slot. Siege commitments restrict switching. Test failed writes, two simultaneous selectors, account deletion and old saves with [roster tests](../../tests/characters.test.js) and [a phone browser](../../tests/roster-browser.mjs).

**Rollback warning.** The first extra character advances the public checkpoint to schema 2. Earlier servers reject that file. Keep a consistent, access-controlled pre-upgrade backup and verify a restore in an isolated data directory. After players create alternates, prefer a forward fix or another schema-2-aware build. Restoring an old checkpoint would lose later play. Private party saves retain their own schema.

## Following a jump from input to impact

[DD-057](../requirements/DD-057-first-steps.md) connects [the guide](../../src/client/first-steps.js), [input](../../src/server/realm-input.js) and [the shared trajectory](../../src/core/leap.js). The local choice can be skipped or replayed. A public level-one mage without kills may practise inside the 6 m Sanctuary ward. PvE attacks cannot cross that protection to farm kills or rewards.

The browser sends a jump edge. The server queues it independently of later neutral movement input and consumes it once. At takeoff it records realm time. For a fraction `t` of the 0.74 s flight, lift in metres is `4 × 1.48 × t × (1 − t)`. Both ends are grounded. The apex is 1.48 m. A 1.65 s cooldown prevents chaining. The pose tucks the legs and keeps the foot shadow on the floor. The normal horizontal collision path and camera continue to use ground height.

A fast bolt can pass a mage between two samples. Intersect the whole segment with each eligible standing cylinder using the quadratic discriminant. At the first entry fraction compare lift with the projectile height plus clearance. Continue to the next eligible contact when the shot passes underneath. The renderer uses the same height curve and aligns the arrow shaft with its tangent. Fire blasts and heavy Warden slams remain area threats. The test suite covers the apex, early and late inputs, grazing two targets, frozen mages and a saved midair jump.

## Consent, combat and recovery

The **F2** panel and **Menu → PvP** distinguish three choices. **Target** selects an opponent for [open combat](../design/open-combat.md) with real damage across the world. **Challenge** sends an invitation in the Vale or the ring. **Enter the Cinder Ring** moves the mage to a practice area. An opponent in that area must accept before any player spell can hurt them.

In a march, **Map → Practice arena** starts a walking guide. From the west gate walk 60 m south and meet a partner inside the line. The [outdoor design](../design/practice-arenas.md) lists all ten sites. Only the original Cinder room has a return action. From its map, selecting practice opens the duel panel. Escape returns to the map and Escape again returns to play.

[DD-058](../requirements/DD-058-duels.md) separates [the server rules](../../src/core/arena.js), [the interaction panel](../../src/client/arena-ui.js) and [the arena artwork](../../src/render/cinder-ring.js). The ring has a 17 m walkable radius. Its repeated bays share geometry, and the camera can hide obstructing foreground sections. The renderer turns to the opponent once at the starting cut, preserving free rotation afterwards.

Two available mages within 15 m must share the same mode. A challenge ID binds the response to the intended pair. Invitations follow privacy and block rules and expire after 30 seconds. Acceptance gives a three-second countdown, then up to 90 seconds to fight. Only the opponent can take duel damage. The server tags bolts with the match serial and discards them at the end. Connected spectators and monsters cannot collect training rewards. A field fight also ends if players separate by over 26 m or a monster interrupts it.

Preserve each real health, mana, cooldown and position snapshot through a match and project it into saves. A match can end on victory, timeout, yield, disconnect or interruption. Finishing blows in field duels and open combat set the winning account’s temporary mark. Its damage multiplier is 0.75 for 120 seconds of realm time, except in training and castle sieges. Test on a disposable two-player realm with `node tests/ring-browser.mjs`. For the privacy, block and bystander cases run `node --test tests/arena*.test.js`.

See the [verification report](../evidence/cinder-ring.md) for reproduction commands and remaining costs.
