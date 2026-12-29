---
type: decision
project: '[[vault/projects/velthrain]]'
area: World
status: active
---

# From the gate to the rear tomb

[DD-086](../requirements/DD-086-districts.md) expands the [districts](districts.md) below ground. Each catacomb has a southern entrance, an antechamber, two flanking galleries and a ceremonial tomb in the north. A group can use the side passages to bypass the central nave and converge in the rear tomb. Preserve at least five metres of clearance around all four camp centres for the fixed formations. The first camp lies directly north of the entrance. The entrance itself has no ambush.

The [tests](../../tests/necropolis.test.js) check the area, continuity, clearance, alternate routes, masonry and guide. An inaccessible or solid destination must fail before a character starts walking.

## Scale and ownership

The [district catalogue](../../src/world/boroughs.js) assigns each of the 20 tombs a separate X band. Local X = 0, Z = 110 is the way out. The rear camp at Z = −94 is 204 m north of it. [Each plan](../../src/world/necropolis.js) covers 21,888–23,216 m² of connected floor after removing solid tomb furniture. Together they add 452,928 m². For comparison, the nine [original dungeon floor rectangles](../../src/world/plan.js) total 3,432 m² per hall before furniture. The original halls remain accessible.

Both client and host derive the same immutable layout from the settlement index. The index selects the west and east passages independently and determines which central passage divides around a pillar of solid rock. Changing a band's index, camp order or coordinates changes the meaning of saved positions and [enemy homes](../../src/core/hordes.js). Keep those stable and append new bands. If revising an inhabited layout, migrate affected players, shots, drops and pack homes before loading an old world.

## Building the floor

1. Carve rooms and straight corridors on a 120 × 120 grid. One cell represents a 2 × 2 m square. Keep all bounds on even metres and the outermost ring empty. A cell holds solid rock, open floor or a stone coffin.
2. Join consecutive rows of equal runs into disjoint paving slabs for the [chart](../../src/client/boroughs.js) and the renderer. Sweep both axes for transitions between rock and excavated cells. An exposed edge gives one wall with its normal pointing into rock. Adjacent rooms share an opening. A coffin replaces the floor beneath it and supplies its own collision box.
3. [Movement](../../src/world/land.js) checks four corners of a 0.6 m square around the mage. Bolts use the same wall and furniture dimensions in the host's lazy collision grid. The [walking guide](../../src/world/paths.js) tries a direct route first, then a breadth-first search of at most 14,400 cells. Two reusable arrays cost 57,600 bytes per JavaScript runtime. Shortcuts sample at intervals of at most 0.4 m with 0.6 m of clearance. Corners retain the centre of a safe cell. The guide suggests directions while ordinary movement still enforces collisions.
4. The [art builder](../../src/render/world/necropolis.js) uses the [shared masonry kit](../../src/render/world/masonry.js) for worn walls, stacked burial niches, low stone coffins, vault ribs and a raised sarcophagus. The long ray in each compass points north. The regional colour identifies the camp markers. The southern compass is always warm gold. The shared interior cutaway opens the ceiling at steep camera angles. A staged approach may yield or be cancelled before the room is attached. The [hall cache](../../src/render/world/architecture.js) owns the finished geometry and private lamps.

## Checks for 0.39.0

Run `node --test tests/necropolis.test.js tests/abyss.test.js tests/streaming.test.js`. All 30 tests passed locally. The crypt examples flood every chart cell, test the west and east routes separately with the nave blocked, check paths between all camps, fire across every solid and verify the larger hall's private buffers are released. A low-detail scene check visits the 200 map destinations in all 40 wards and crypts, checks that only one hall is attached and verifies that the oldest hall retires when the third is prepared.

In a local inspection across all 20 layouts each room used four static material batches, ten lamp positions and 51,112–54,576 triangles before culling. The geometry attributes and index arrays occupied at most 3,580,296 bytes per crypt. This excludes textures, visibility data, drivers and scene bookkeeping. A standalone Chrome view checked the camera cutaway, entrance, compass and rear tomb with game materials. Frame time on a real tablet and multiplayer encounters need separate checks.
