---
type: decision
project: '[[vault/projects/velthrain]]'
area: Art
status: active
---

# Phase 7 · World authoring inside the existing Workshop

[DD-097](../requirements/DD-097-visual-sync.md) · [Review transaction](blender-workshop.md) · [Artist controls](../guide/world-workshop.md) · [Evidence](../evidence/world-workshop.md)

## Ownership and exchange

[Blender world scenes](../../tools/blender-world.py) and developers edit four optional dictionaries in [art-edits.json](../../src/render/art-edits.json). The direct editor captures changes relative to the opening scene. A proposal replaces one named subject or removes it with null. [Workshop](../../tools/visual_workshop.py) snapshots scripts and source, checks for overlap and stale inputs and stages the candidate in a temporary project. [Art review](../../tools/art-review.mjs) validates the whole record, including the 512 KiB compact limit, before acceptance or build. [Reference export](../../tools/visual-preview.mjs) strips existing additions when opening layouts and verifies existing mesh identities against proposed layouts.

[World review](../../tools/world-review.mjs) owns ranges and extracts source geometry. [Vite](../../vite.config.js) packs each family separately. The [runtime helpers](../../src/render/world/world-art.js) and [terrain helpers](../../src/render/world/ground-art.js) use the same JSON in native Node. Empty families compile away. No Blender session, image file path, live watcher, expression interpreter or network protocol enters play.

## Record format

* `tiles[finish]` contains `uv: [a,b,c,d,tx,ty]` and `pixels`. A stock map uses null pixels. Otherwise store exactly 8,192 bytes of little-endian RGB565 as canonical base64, bottom row first. The affine mapping is `(au+bv+tx, cu+dv+ty)`. Each coefficient has magnitude at most 16 and the absolute determinant is at least 0.01. [Masonry](../../src/render/world/masonry.js) transforms both maps during vertex packing, keeping shared textures intact. Custom colour expands once per material to a repeating sRGB texture with mipmaps. Original maps may still be requested for shared use. The Blender bake evaluates colour through emission at unit UVs on the local CPU. Procedural, vector, ramp and arithmetic nodes flatten to pixels. The editable [bounded shader expressions](direct-art.md) remain separate.
* `grounds[pIzJ]` holds ordered rows `[index, metres, road, bank, cover]`. I and J each range from −18 to 17. Index is row × 43 + column. Rows and columns 2–40 are writable. Limits are ±0.025, ±0.7, ±2 and ±0.5 respectively. Relief within 9 cm of the water plane is protected. [Terrain assembly](../../src/render/terrain-data.js) applies rows before normals and detail indices on both worker and fallback paths. [Ground shading](../../src/render/realm.js) reads the changed blend distances. [Current](../../src/render/world/cascade.js) and [cover](../../src/render/world/wilds.js) sample the nearest point during construction via binary search, preserving placement randomness. The shared terrain and navigation functions stay authoritative.
* `layouts[hall0…hall5 or ward0…ward39]` holds up to 48 rows `[finish, RGB24, x,y,z, width,height,depth,yaw]` in metres and radians. Blender maps game coordinates to (x, −z, y). The seven box finishes are stone, wood, plaster, metal, roof, tile and cobble. For light rows replace dimensions and yaw with `[power,halo,0,0]`. Up to three feed the current lamp selector. [Interiors](../../src/render/world/interiors.js), [wards](../../src/render/world/boroughs.js) and [crypts](../../src/render/world/necropolis.js) append parts to their original material batches before packing. Collision references derive from [houses](../../src/world/houses.js), [ward plans](../../src/world/boroughs.js) and [crypt walls](../../src/world/necropolis.js). Conservative footprint and marker checks protect known walkways. They cannot establish that an object is attractive, supported by architecture or clear from every camera angle.
* `timelines.day` accepts sun, sky, mist and dust. `timelines.boss` accepts orbit, distance and lift. For each channel the source keys are `[frame,value,leftX,leftY,rightX,rightY,interpolation]`. [The existing sampler](../../src/render/authored.js) builds 101 values per channel once. Runtime interpolation uses the solar arc in [weather](../../src/render/weather.js) or the existing [four-second countdown](../../src/expeditions/abyss/abyss-film.js). No change to event timing, warning particles, reduced-motion bypass or camera ownership. Blender rebuilds a read-only reference camera from the same function on demand.

## Limits and failure handling

This is explicit synchronization on review. Keep a separate .blend for brush settings and editable graphs. The old draft revision guard includes tool changes. Reopen fresh scenes if a saved revision no longer matches. The six stock images provide a starting swatch outside the source snapshot. Constrain independent texture replacement during painting and inspect again after asset updates. An invalid edit stops validation before publication. Undo follows the existing protected file history.

**Non-executable acceptance examples for future work**

* Given a custom rock normal and an arbitrary UV unwrap, when an artist reimports a high-resolution texture set, then preserve island seams, tangent direction and mobile texture budgets. Require matched device measurements and a reversible asset manifest before enabling it.
* Given an edited river course or new doorway, when two players enter from different sides, then navigation, server collision, map, water and saved locations must agree. Require migration and multiplayer tests before allowing changes to gameplay geometry.
* Given a new particle emitter or cutscene, when effects or motion are reduced, then every warning remains visible and the first actionable frame is unchanged. Require encounter and accessibility review before opening additional event tracks.
