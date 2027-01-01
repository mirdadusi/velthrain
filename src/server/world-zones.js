import { expeditions } from '../expeditions/regions.js'
import { areaId, interiorAt, ROOMS } from '../world/places.js'

// Reuse the simulation's doorway boundaries and catalog identities. The
// original Vale exterior uses null. The eight connected marches share one
// stream key while keeping distinct local maps, climates and hunt tables.
const regions = new Map(expeditions.map(r => [r, r]))
for (const room of ROOMS) if (room.crypt) regions.set(room, { key: 'tombs', index: room.index })
export const sceneZone = (x, z) => ROOMS[interiorAt(x, z)] ?? null
export const streamZone = (x, z) => ROOMS[areaId(x, z)] ?? null
export const encounter = zone => regions.get(zone) ?? null

// Built once per broadcast, from the committed simulation. Only occupied
// zones need an index. Keep source order within each zone for targeting.
export function worldZones(heroes, enemies, cell) {
  const zones = new Map()
  for (const p of heroes) {
    const key = streamZone(p.x, p.z)
    let zone = zones.get(key)
    if (!zone) {
      zone = {
        key, region: encounter(key), mages: new Map(), foes: [],
        cells: new Map(), views: new Map(),
      }
      zones.set(key, zone)
    }
    zone.mages.set(p.id, p)
    if (!cell) continue
    const k = cell(p)
    let list = zone.cells.get(k)
    if (!list) zone.cells.set(k, (list = []))
    list.push(p)
  }
  for (const e of enemies) zones.get(streamZone(e.x, e.z))?.foes.push(e)
  return zones
}

// A crowded siege may overflow the twelve neighbours. Give the roster
// priority only inside its own space. The war bulletin stays realm-wide.
export function siegePriority(war, viewer, include) {
  if (war?.roster?.includes(viewer)) for (const id of war.roster) include(id)
}
