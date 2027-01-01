// Isolate the edited module cache from the other BDD worlds.
import { Vector3, Quaternion } from 'three'
import { castDuration } from '../src/core/spell-duration.js'
import values from '../src/render/visual-values.json' with { type: 'json' }

values.fireballRoll = Number(process.argv[2])
const { createActor } = await import('../src/render/actors/actors.js')
let seed = 937
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const samples = []
for (const hz of [30, 60, 120]) {
  for (let spell = 0; spell < 5; spell++) {
    const actor = createActor('mage')
    const duration = castDuration(spell)
    const poses = []
    for (let i = -hz; i <= hz; i++) {
      const t = i / hz
      actor.animate(1 + t, 1 / hz, { alert: true, spell, cast: t < 0 ? 0 : Math.max(0, 1 - t / duration) })
      if (i === Math.round(0.175 * hz) || i === Math.round(0.3 * hz) || i === hz) {
        poses.push({
          tip: actor.tip.getWorldPosition(new Vector3()).toArray(),
          wrist: actor.tip.parent.getWorldQuaternion(new Quaternion()).toArray(),
        })
      }
    }
    samples.push({ hz, spell, duration, poses })
  }
}
console.log(JSON.stringify(samples))
