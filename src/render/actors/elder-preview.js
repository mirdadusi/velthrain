import { elders, fallAt, FALLS } from '../../world/caverns.js'
import { stagedScene } from '../slices.js'

// Only these two permanent residents live beside the falls. Share a job
// between map focus and walking. The caller attaches it on actual arrival.
export function elderPreview(build, warm) {
  const ready = []
  const sites = elders.map(({ kind }, i) => stagedScene(() => build(kind), actor => {
    ready[i] = actor
    warm(actor.root)
  }))
  let preview = -1, nearby = -1
  return {
    prime(point) {
      const next = fallAt(point)
      if (preview !== next && preview !== nearby) sites[preview]?.cancel()
      preview = next
      return sites[next]?.prime()
    },
    approach(hero) {
      const next = FALLS.findIndex((f, i) => {
        const radius = nearby === i ? 44 : 38
        return (f.x - hero.x) ** 2 + (f.z - hero.z) ** 2 < radius ** 2
      })
      if (nearby === next) return
      if (nearby !== preview) sites[nearby]?.cancel()
      nearby = next
      sites[next]?.prime()
    },
    arrive(i) {
      if (preview === i) preview = -1
      if (!ready[i]) sites[i].prime()
      return ready[i]
    },
    clear() {
      for (const site of sites) site.cancel()
      preview = nearby = -1
    },
  }
}
