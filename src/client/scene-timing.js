// One reusable set of frame hooks. Read Three's existing counters, never ask
// the driver to finish work. The optional local profiler owns its GPU timer.
const bounded = (n, max = 60000) => Math.min(max, Math.max(0, Math.round(n) || 0))
export function sceneTiming(clock = () => performance.now()) {
  let local, start, actor, effect, transform, draw, end, shadow, drawing, ready
  let draws, triangles, textures, geometries, programs, prevTextures, prevGeometries, prevPrograms
  function next(active) {
    if (!active || !ready) textures = geometries = programs = undefined
    ready = drawing = false
    local = undefined
  }
  function watchShadows(map) {
    // Limit instrumentation to this world renderer. Shadow calls happen
    // inside the film pass, even when a cached map needs no further work.
    const render = map.render
    map.render = function () {
      if (!drawing) return render.apply(this, arguments)
      const before = clock()
      try {
        return render.apply(this, arguments)
      } finally {
        shadow += clock() - before
      }
    }
  }
  const hooks = {
    scene() {
      local?.scene()
      start = clock()
      actor = effect = transform = undefined
    },
    actors() { actor = clock(); local?.actors() },
    effects() { effect = clock(); local?.effects() },
    transforms() { transform = clock(); local?.transforms() },
    beginDraw(gl) {
      local?.beginDraw(gl)
      shadow = 0
      drawing = true
      draw = clock()
    },
    endDraw(info) {
      end = clock()
      drawing = false
      local?.endDraw(info)
      if (!(start <= actor && actor <= effect && effect <= transform && transform <= draw && draw <= end)) return
      draws = info.render.calls
      triangles = info.render.triangles
      prevTextures = textures
      prevGeometries = geometries
      prevPrograms = programs
      textures = info.memory.textures
      geometries = info.memory.geometries
      programs = info.programs?.length ?? 0
      ready = true
    },
    finish(now) { local?.finish(now) },
  }
  function capture(profile) {
    local = profile
    return hooks
  }
  function snapshot() {
    if (!ready) return
    const row = {
      worldMs: bounded(actor - start), actorsMs: bounded(effect - actor), effectsMs: bounded(transform - effect),
      transformsMs: bounded(draw - transform), drawMs: bounded(end - draw), shadowMs: bounded(Math.min(shadow, end - draw)),
      draws: bounded(draws, 1e6), triangles: bounded(triangles, 1e9), textures: bounded(textures, 1e6),
      geometries: bounded(geometries, 1e6), programs: bounded(programs, 1e6),
    }
    if (prevTextures !== undefined) {
      row.textureDelta = row.textures - bounded(prevTextures, 1e6)
      row.geometryDelta = row.geometries - bounded(prevGeometries, 1e6)
      row.programDelta = row.programs - bounded(prevPrograms, 1e6)
    }
    return row
  }
  return { next, watchShadows, capture, snapshot }
}
