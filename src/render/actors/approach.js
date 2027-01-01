// One partial costume per lane. A cold background job must not consume
// the allowance for a newly attacking monster, or vice versa.
function lane(milliseconds, now, maxSteps = 12) {
  let pending, seen, deadline, started, steps
  function clear() {
    pending?.work.return()
    pending = null
  }
  return {
    owns: id => pending?.id === id,
    begin() {
      seen = false
      started = steps = 0
    },
    prepare(id, build) {
      if (pending && pending.id !== id) return
      // Bound both iterator calls and completed actors, even on a coarse
      // clock. The deadline includes time between requests in this frame.
      if (started >= 4 || steps >= maxSteps) return
      if (!started) deadline = now() + milliseconds
      else if (now() >= deadline) return
      started++
      pending ??= { id, work: build() }
      seen = true
      do {
        steps++
        const step = pending.work.next()
        if (step.done) {
          pending = null
          return step.value
        }
      } while (steps < maxSteps && now() < deadline)
    },
    end() {
      if (!seen) clear()
    },
    clear,
  }
}

export function approachingActor(milliseconds = 1, now = () => performance.now()) {
  const close = lane(milliseconds, now), far = lane(milliseconds, now)
  return {
    begin() { close.begin(); far.begin() },
    prepare(id, build, urgent) {
      // A change of distance or threat never restarts the same iterator.
      const owner = close.owns(id) ? close : far.owns(id) ? far : urgent ? close : far
      return owner.prepare(id, build)
    },
    end() { close.end(); far.end() },
    clear() { close.clear(); far.clear() },
  }
}

// Live refits share one partial recipe per view, independent of arrivals.
// The key identifies geometry, so another mage can finish the same job.
export function outfitChanges(milliseconds = 3, now = () => performance.now()) {
  return lane(milliseconds, now, 64)
}
