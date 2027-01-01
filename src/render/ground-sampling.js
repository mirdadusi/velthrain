import { height } from '../world/terrain.js'
import { interiorAt } from '../world/places.js'
import { airLift } from '../expeditions/avara/avara-plan.js'

// Static terrain only. The target starts each frame, followed by up to
// two stair probes and nine sightline probes. Never reuse the pose itself.
export function cameraGround(sample = height) {
  const slots = new Float64Array(12 * 3).fill(NaN)
  let next = 0
  function probe(x, z) {
    const i = next
    if (i >= slots.length) return sample(x, z)
    next += 3
    if (slots[i] === x && slots[i + 1] === z) return slots[i + 2]
    const y = sample(x, z)
    slots[i] = x
    slots[i + 1] = z
    slots[i + 2] = y
    return y
  }
  function center(x, z) {
    next = 0
    return probe(x, z)
  }
  return { center, probe }
}

// The camera may lag the actor. Even a small offset can cross a stair.
// Return the caller's scratch vector. Air and jump heights are separate.
export function actorDestination(out, { x, z }, actor, cx, cz, centerY, ground = height) {
  let y = x === cx && z === cz ? centerY : ground(x, z)
  if (interiorAt(x, z) < 0) y = Math.max(actor.kind ? -0.43 : -0.73, y)
  if (actor.gust) y += airLift(actor)
  return out.set(x, y, z)
}
