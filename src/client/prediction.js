import { advanceWalking } from '../core/sim.js'
import { isFighter } from '../core/siege.js'
import { expeditionSpeed } from '../expeditions/expedition-state.js'
import { controlChannel } from '../net/control-channel.js'
import { walkable } from '../world/land.js'

// Public updates round both coordinates to millimetres. Allow two
// millimetres for the combined rounding of the two ends of a step.
const precision = .002
// A 1.2 s gap can contain 36 sharp turns at 30 Hz, plus outstanding input.
const historyLimit = 64
function straightSpeed(previous, current, input) {
  if (!previous || !input) return 0
  const dt = current.stamp - previous.stamp
  const x = current.x - previous.x, z = current.z - previous.z
  // Only consecutive ordinary walking steps qualify. Transfers, hard
  // corrections, stops and sideways movement retain the usual handling.
  if (dt <= 0 || dt > .100001 || x * input.x + z * input.z <= 0 ||
      Math.abs(x * input.z - z * input.x) > precision) return 0
  const speed = expeditionSpeed(previous, previous.stamp)
  return x * x + z * z <= (speed * dt + precision) ** 2 ? speed : 0
}

// A late packet can place the walker ahead of the new projection. Removing
// that lead in a fixed 85 ms can reverse the camera. Spend at most half the
// observed forward speed on the correction, within the prediction window.
function settleTime(previous, current, input, dx, dz) {
  const x = current.x - previous.x, z = current.z - previous.z
  const distance2 = x * x + z * z
  if (distance2 < 1e-8 || input.x * x + input.z * z <= 0) return 85
  const ahead = (dx * x + dz * z) / distance2
  const intervalMs = (current.stamp - previous.stamp) * 1000
  return Math.max(85, Math.min(300, 2 * intervalMs * ahead))
}

function blendPosition(pose, correction, elapsed) {
  const weight = 1 - elapsed / correction.duration
  if (weight <= 0) return
  const dx = correction.x * weight, dz = correction.z * weight
  if (!dx && !dz) return
  // Replay already respects contact. Limit the visual offset too, so the
  // camera never carries the displayed mage into a wall while settling.
  let scale = 1
  if (!walkable(pose.x + dx, pose.z + dz)) {
    let high = 1
    scale = 0
    for (let i = 0; i < 7; i++) {
      const mid = (scale + high) / 2
      if (walkable(pose.x + dx * mid, pose.z + dz * mid)) scale = mid
      else high = mid
    }
  }
  pose.x += dx * scale
  pose.z += dz * scale
}

// Rebuild only the local walking pose from a confirmed server sample and
// the unacknowledged stick history. Times on this side are monotonic ms.
export function motionPrediction() {
  let seq = 0, ack = 0, lead = 0, confirmed, base, correction, disabled = false
  let held = false, delayed = false, recoverUntil = 0, saturated = false
  const queue = []
  const pose = {}
  function clear() {
    queue.length = 0
    base = correction = confirmed = undefined
    held = delayed = saturated = false
    recoverUntil = 0
    lead = 0
  }
  function sent(input, now) {
    const id = ++seq
    if (!disabled) {
      if (recoverUntil) {
        const last = queue.at(-1) ?? confirmed
        const x = input.x || 0, z = input.z || 0
        if (!last || last.x * x + last.z * z <= 0 || Math.abs(last.x * z - last.z * x) > precision) {
          if (correction?.recovery) correction = undefined
          recoverUntil = 0
        }
      }
      if (queue.length === historyLimit) {
        // Evicting a turn would rewrite the path from the same base. Keep
        // the bounded pose, but retain recent commands for the next ack.
        if (!saturated && base) {
          position(now)
          saturated = true
        }
        queue.shift()
      }
      queue.push({seq:id, x:input.x || 0, z:input.z || 0, at:now})
    }
    return id
  }
  function position(now) {
    held = delayed = false
    if (!base || disabled || (!confirmed && !queue.length)) return
    // Freeze the bounded projected position on a stalled link. Falling
    // back to the last received coordinates here would visibly rewind.
    const {x,z,yaw,stamp,received} = base
    const last = queue.at(-1) ?? confirmed
    if (saturated) {
      held = now - last.at <= 300 && !!(last.x || last.z) && (pose.x !== x || pose.z !== z)
      return pose
    }
    const age = Math.max(0, now - received)
    const first = Math.min(received - lead, queue[0]?.at ?? Infinity)
    const ease = base.speed > 0 && received - first <= 120
    const horizon = ease ? 1200 : 300
    // Slow only horizontal replay. Preserve jump timing and the original
    // 300 ms lease of each stick sample on the unmodified local clock.
    const elapsed = Math.min(300, age)
    Object.assign(pose, {x,z,yaw,time:stamp+(elapsed+lead)/1000})
    // Keep the original curve through 300 ms of replay. Its remaining
    // 200/3 ms of travel starts at 4/9 speed. Ramp down for 100 ms,
    // then spend the rest at a steady crawl without extending the lease.
    function clock(at) {
      if (!ease || at <= first + 150) return at
      const tail = at - first - 300
      if (tail <= 0) {
        const left = (300 - tail) / 450
        return first + 300 - 150 * left * left
      }
      const remaining = Math.max(0, received + horizon - at)
      const slow = (400 / 9) / (received + horizon - first - 350)
      const ramp = Math.max(0, 100 - tail)
      return first + 300 - slow * remaining - (4 / 9 - slow) * ramp * ramp / 200
    }
    // Once the last input expires, stop sliding the replay window. Moving
    // only its start would undo already displayed steps on a stalled link.
    const replayEnd = clock(Math.min(received + Math.min(age, horizon), last.at + 300))
    let cursor = Math.max(replayEnd - 300, first)
    const start = cursor
    function apply(input, until) {
      if (input && (input.x || input.z)) {
        const end = Math.min(clock(input.at + 300), until)
        // Same collision projection and 25 ms substeps used at 20 Hz.
        while (cursor < end) {
          const next = Math.min(cursor + 25, end)
          advanceWalking(pose, input, (next - cursor) / 1000, stamp + (next - start) / 1000)
          cursor = next
        }
      }
      cursor = Math.max(cursor, until)
    }
    let previous = confirmed
    for (const command of queue) {
      apply(previous, Math.min(clock(command.at), replayEnd))
      previous = command
    }
    apply(previous, replayEnd)
    const active = now - last.at <= 300 && !!(last.x || last.z) && (pose.x !== x || pose.z !== z)
    delayed = age >= 600 && active
    held = age >= horizon && active
    if (correction) blendPosition(pose, correction, elapsed)
    return pose
  }
  function snapshot(world, id, applied, now) {
    const p = world.players[id]
    const stamp = world.time
    if (!p || p.hp <= 0 || p.frozen > 0 || p.gust || world.won ||
        (p.duel?.starts > stamp) || (isFighter(world,p) && (world.war.prep || world.war.paused))) {
      clear()
      return
    }
    const {x,z,yaw} = p
    if (base && (base.id !== id || stamp < base.stamp || stamp - base.stamp > .3 ||
        (base.x - x) ** 2 + (base.z - z) ** 2 > 4)) clear()
    // Legacy hosts lack an acknowledgement. Fall back to interpolation.
    if (!applied && queue.length && now - queue[0].at > 300) {
      disabled = true
      clear()
    }
    const prior = position(now), oldX = prior?.x, oldZ = prior?.z
    saturated = false
    if (Number.isSafeInteger(applied) && applied > ack && applied <= seq) {
      disabled = false
      ack = applied
      while (queue.length && queue[0].seq <= ack) confirmed = queue.shift()
      if (confirmed?.seq === ack) {
        const estimate = Math.min(120, Math.max(0, now - confirmed.at - 50) / 2)
        lead += (estimate - lead) * .35
      }
    }
    const previous = base, burst = correction?.burst, catchingUp = correction?.recovery
    // A delayed projection and a run of acknowledged straight steps are
    // required. A fresh packet must never extend the recovery deadline.
    if (delayed && previous?.speed) recoverUntil = now + 250
    correction = undefined
    base = {id,x,z,yaw,stamp,received:now}
    base.speed = straightSpeed(previous, base, confirmed)
    if (recoverUntil && (now >= recoverUntil || !base.speed || p.combat > 0 || p.leap != null ||
        p.duel || isFighter(world, p))) recoverUntil = 0
    if (prior) {
      const next = position(now)
      if (!next) return
      const dx = oldX - next.x, dz = oldZ - next.z
      const input = queue.at(-1) ?? confirmed
      if (dx * dx + dz * dz < 1) {
        const duration = settleTime(previous, base, input, dx, dz)
        correction = { x: dx, z: dz, duration }
      } else if (base.speed && previous.speed && (burst || now - previous.received < 40) &&
          input.x * dx + input.z * dz < 0 && Math.abs(input.x * dz - input.z * dx) <= precision) {
        // The extra offset trails confirmed movement only. The forward
        // projection and input lease still stop at 300 ms of travel.
        const distance = Math.hypot(dx, dz)
        const recovery = recoverUntil > now && distance > base.speed * .3 &&
          (catchingUp || now - previous.received < 16)
        const scale = Math.min(1, base.speed * (recovery ? 1 : .3) / distance)
        correction = { x: dx * scale, z: dz * scale, duration: recovery ? recoverUntil - now : 200,
          burst: true, recovery }
      }
    }
    // Return to the ordinary track once stopped and settled.
    if (!queue.length && confirmed && !confirmed.x && !confirmed.z &&
        (!correction || Math.abs(correction.x)+Math.abs(correction.z)<.001)) confirmed = undefined
  }
  return { sent, snapshot, position, clear, get held() { return held } }
}

// Only the opening gesture is speculative. Hold it before release until
// the server confirms the matching spell or rejects the sampled input.
export function castPreview() {
  let pending
  return {
    press(spell, now) { pending = {spell, start:now} },
    sent(spell, seq) {
      if (pending?.spell === spell && pending.seq == null) pending.seq = seq
    },
    receive(ack, events, id) {
      if (!pending) return
      const cast = events.find(e => e.id === id && e.type === 'cast' && e.spell === pending.spell)
      if (cast && pending.seq != null && (ack == null || ack >= pending.seq)) {
        cast.anticipatedAt = pending.start
        pending = undefined
      } else if (pending.seq != null && pending.seq <= ack) pending = undefined
    },
    read(now) {
      if (pending && now - pending.start > 350) pending = undefined
      return pending
    },
    cancelUnsent() { if (pending?.seq == null) pending = undefined },
    clear() { pending = undefined },
  }
}

// One instance per connection. Only the server knows whether it discarded
// input while saving. Delayed packets alone still use normal prediction.
export function onlineInput() {
  const motion = motionPrediction(), preview = castPreview()
  let transmit = controlChannel(), paused = false, displayed
  return {
    get paused() { return paused },
    get held() { return !paused && motion.held },
    notice(message) {
      if (message.savePaused !== true) return false
      paused = true
      motion.clear() // Keep the connection's sequence and acknowledgement counters.
      preview.clear()
      return true
    },
    snapshot(world, id, ack, events, now) {
      displayed = undefined
      motion.snapshot(world, id, ack, now)
      preview.receive(ack, events, id)
      if (!paused) return false
      // Re-sample held movement immediately, even when the last update was
      // recent enough that the ordinary direction filter would suppress it.
      transmit = controlChannel()
      paused = false
      return true
    },
    packet(input, now) {
      if (paused || !transmit(input, now)) return
      const seq = motion.sent(input, now)
      if (input.cast >= 0) preview.sent(input.cast, seq)
      return { type: 'input', ...input, seq }
    },
    press(spell, now) { if (!paused) preview.press(spell, now) },
    position(now) {
      // Hold the last visible pose during a pause. Falling straight back
      // to the old packet would pull the camera backwards before recovery.
      if (!paused) displayed = motion.position(now)
      return displayed
    },
    gesture: preview.read,
    clearCast: preview.clear,
    cancelUnsent: preview.cancelUnsent,
  }
}
