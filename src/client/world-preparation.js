import { pathTo } from '../world/paths.js'
import { cage } from '../expeditions/dhoram/dhoram-plan.js'
import { skiff } from '../expeditions/lethra/lethra-plan.js'
import { terrainData } from '../render/terrain-data.js'
import { surfacePixels } from '../render/world/wild-surface.js'
import { finishNow } from '../render/slices.js'

export function prepareWorldJob(job) {
  if (job.kind === 'surface') return finishNow(surfacePixels(job))
  if (job.kind === 'tile') return finishNow(terrainData(job.i, job.j))
  const goal = job.crossing === 'cage' ? cage : job.crossing === 'skiff' ? skiff : job.goal
  return pathTo(job.start, goal, job.range)
}
