import { runSlices } from './slices.js'

// The rig only needs the selected appearance. Keep its GPU preparation
// behind the ground barrier, and release a completed rig if the ground fails.
export async function stageFirstActor(ground, work) {
  let actor, cancelled = false
  const built = runSlices(work, 2, () => !cancelled).then(value => {
    if (cancelled) value?.dispose()
    else actor = value
  })
  try {
    await Promise.all([ground, built])
    return actor
  } catch (error) {
    cancelled = true
    actor?.dispose()
    throw error
  }
}

// Nested setTimeouts can add several milliseconds to every queued map.
// Keep a task boundary for input and paint without waiting on that timer.
export function yieldTurn(clock = globalThis) {
  if (clock.scheduler?.yield) return clock.scheduler.yield()
  return new Promise(resolve => {
    const { port1, port2 } = new clock.MessageChannel()
    port1.onmessage = () => {
      port1.close()
      port2.close()
      resolve()
    }
    port2.postMessage(null)
  })
}

// A resumed audio device can consume the whole submit frame. Let the
// loading cover paint before context creation, even on a cached entry.
export function entryFrame(clock = globalThis, limit = 50) {
  return new Promise(resolve => {
    const frame = clock.requestAnimationFrame(() => {
      clearTimeout(timer)
      resolve(yieldTurn())
    })
    const timer = setTimeout(() => {
      clock.cancelAnimationFrame(frame)
      resolve()
    }, limit)
  })
}

// A loader can become idle multiple times while the scene is assembled.
// Capture the last batch after all constructors have submitted their jobs.
export function watchAssets(manager) {
  let idle = Promise.resolve(),
    complete
  const onStart = manager.onStart,
    onLoad = manager.onLoad
  manager.onStart = (...args) => {
    idle = new Promise((resolve) => {
      complete = resolve
    })
    onStart?.(...args)
  }
  manager.onLoad = (...args) => {
    complete?.()
    onLoad?.(...args)
  }
  return {
    settled: () => idle,
    release() {
      manager.onStart = onStart
      manager.onLoad = onLoad
    },
  }
}

// Only shrink the tiling ground and masonry maps before their first GPU
// upload. Keep face atlases, normal orientation and the HTTP cache intact.
async function shrinkTile(texture, image) {
  if (!texture.userData?.landscapeTile || image.width !== 1024 || image.height !== 1024 ||
      typeof createImageBitmap !== 'function') return
  let bitmap
  try {
    bitmap = await createImageBitmap(image, {
      resizeWidth: 512, resizeHeight: 512, resizeQuality: 'medium',
      imageOrientation: texture.flipY ? 'flipY' : 'none',
      colorSpaceConversion: 'none',
    })
  } catch {
    // Older WebViews may not support bitmap resizing.
    return
  }
  if (texture.image !== image || bitmap.width !== 512 || bitmap.height !== 512) {
    bitmap.close()
    return
  }
  texture.image = bitmap
  texture.flipY = false
  texture.anisotropy = 1
  texture.needsUpdate = true
}

export function textureJobs(renderer, reduced = false, clock = globalThis) {
  const submitted = new WeakSet()
  let queue = Promise.resolve(), failures = [], linking
  const enqueue = (texture, batch = failures) => {
    if (
      !texture?.isTexture ||
      texture.isRenderTargetTexture ||
      texture.isDepthTexture ||
      texture.isVideoTexture ||
      submitted.has(texture)
    )
      return
    const image = texture.image
    if (!image?.width || !image.height || image.complete === false) return
    submitted.add(texture)
    const compact = reduced
    // Decode as soon as possible. Submit uploads serially between tasks.
    const decoded = Promise.resolve().then(() => image.decode?.()).catch(() => {})
    queue = queue.then(async () => {
      await decoded
      await yieldTurn(clock)
      if (compact) await shrinkTile(texture, image)
      // Limit the burst behind a scene link. The next upload can otherwise
      // block in the driver even though its own image is already decoded.
      if (linking && texture.userData?.landscapeTile && texture.image?.width === 1024 &&
          texture.image.height === 1024 && ++linking.tiles > 2) {
        await linking.ready
        await yieldTurn(clock)
      }
      return renderer.initTexture(texture)
    }).catch(error => {
      // Keep the shared tail usable. Only the drain owning this submission
      // reports its failure, and the next request can retry the same map.
      submitted.delete(texture)
      batch.push({ texture, error })
    })
  }

  async function drain({ retry = false } = {}) {
    // No source replacements once the game can draw from a live texture.
    reduced = false
    let batch = failures
    failures = []
    await queue
    if (retry && batch.length) {
      const second = []
      for (const { texture } of batch) enqueue(texture, second)
      await queue
      batch = second
    }
    if (batch.length) throw batch[0].error
  }
  return {
    pace(prepared) {
      // Only entry uses this window. The caller still awaits link failures.
      const batch = { tiles: 0 }
      const release = () => { if (linking === batch) linking = undefined }
      batch.ready = prepared.then(release, release)
      linking = batch
    },
    initTexture: (texture) => enqueue(texture),
    stage(root) {
      // Hundreds of parts can use one material. Keep this pass local
      // so a late image or replaced map is still picked up next time.
      const visited = new Set()
      function scan(m) {
        if (!m || visited.has(m)) return
        visited.add(m)
        enqueue(m.map)
        enqueue(m.normalMap)
        enqueue(m.alphaMap)
        enqueue(m.emissiveMap)
        enqueue(m.roughnessMap)
        enqueue(m.metalnessMap)
        enqueue(m.aoMap)
        enqueue(m.uniforms?.cloudNoise?.value)
        enqueue(m.uniforms?.flashMap?.value)
      }
      root.traverseVisible((node) => {
        if (Array.isArray(node.material)) node.material.forEach(scan)
        else scan(node.material)
      })
    },
    drain,
  }
}

// Three can defer uniform and attribute discovery until the first draw.
// Warm the driver's bindings in slices when this renderer exposes them.
// A pending or retired program must never be forced through the driver.
export function* stagePrograms(renderer, programs = [...(renderer.info?.programs ?? [])]) {
  for (const entry of programs) {
    if (entry.program && entry.isReady?.()) entry.getUniforms?.()
    yield
  }
}

// The mandatory pass on arrival still covers new or pending programs.
export function primeBindings(renderer, current, linked, uploads) {
  const prepared = Promise.resolve(linked).then(() => {
    if (!current()) return
    return runSlices(stagePrograms(renderer), 2, current, 4).catch(error => {
      if (current()) console.warn('Entry bindings', error)
    })
  })
  // Nearby buildings can still be linking when the world link resolves.
  // Reuse the covered binding pass without waiting on optional previews.
  uploads?.pace(prepared)
  return prepared
}

// Three submits links synchronously inside compileAsync, then polls the
// driver. Capture just that submission before another room can add links.
// The first getUniforms also caches attributes. Do this between frames.
export function previewPrograms(renderer, compile, warn = error => console.warn('Scene preview', error), report) {
  return async (root, current = () => true) => {
    try {
      await yieldTurn()
      if (!current()) return
      const known = new Set(renderer.info?.programs)
      const started = performance.now()
      const ready = compile(root)
      report?.shader(performance.now() - started)
      const fresh = renderer.info?.programs?.filter(program => !known.has(program))
      await ready
      if (report && current()) report.shaderReady(performance.now() - started)
      if (fresh?.length && current()) await runSlices(stagePrograms(renderer, fresh), 1, current, 2)
    } catch (error) {
      // Optional preparation must never reject a live game action. Three
      // will prepare the material normally when the object comes into view.
      if (current()) warn(error)
    }
  }
}

// Each batch has up to two passes. The optional helper owns driver
// polling and errors, so a slow link cannot delay the following batch.
export async function previewChamber(samples, prepare, current, frame = requestAnimationFrame) {
  for (const sample of samples) {
    await new Promise(frame)
    if (!current()) return
    prepare(sample, current)
  }
}

export async function finishUploads(gl, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return
  try {
    gl.flush()
    const until = performance.now() + 800
    while (!gl.isContextLost() && performance.now() < until) {
      if (gl.clientWaitSync(fence, 0, 0) !== gl.TIMEOUT_EXPIRED) break
      await wait(4)
    }
  } finally {
    gl.deleteSync(fence)
  }
}
