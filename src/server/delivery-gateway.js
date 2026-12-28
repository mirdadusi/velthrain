import { WebSocket } from 'ws'
import { withAck } from './realm-input.js'

export const MAX_BUFFER = 256 * 1024
const RESUME_BUFFER = 64 * 1024
const MAX_ENVELOPE = 1024 * 1024
const DRAIN_MS = 5000
const uncompressed = { compress: false }

// Drop references to the prior scene, including the owner's comparison data.
// Input sequence and authoritative game state survive a missed delivery.
function forgetView(peer) {
  peer.synced = false
  peer.rows = null
  peer.cold = null
  peer.lastLoot = undefined
  peer.region = peer.regionJSON = null
  peer.riding = false
}

// One monotonic timestamp per broadcast for the admission check.
// Hysteresis prevents a train of large reset packets on a congested link.
export function canDeliver(peer, now, ops) {
  const { ws } = peer
  const bytes = ws.bufferedAmount
  if (ws.readyState === WebSocket.OPEN) {
    if (peer.blockedSince === undefined) {
      if (bytes < MAX_BUFFER) return true
      peer.blockedSince = now
      peer.skippedState = true
      forgetView(peer)
    } else if (bytes <= RESUME_BUFFER) {
      peer.blockedSince = undefined
      return true
    } else if (now - peer.blockedSince >= DRAIN_MS) {
      // A close handshake can itself wait on a non-reader. The ordinary
      // abnormal-close handler owns departure, persistence and return tickets.
      ws.terminate()
    }
  } else forgetView(peer)
  ops?.delivery(bytes, true)
  return false
}

// UTF-8 needs at most three bytes per UTF-16 code unit. Only exceptionally
// large frames need an exact byte count in addition to the transport's own.
function sendEnvelope(peer, text, options, ops, queued) {
  const { ws } = peer
  const oversized = text.length * 3 > MAX_ENVELOPE && Buffer.byteLength(text) > MAX_ENVELOPE
  ops?.delivery(queued, oversized)
  if (oversized) {
    forgetView(peer)
    ws.close(1009, 'State exceeds delivery limit')
    return false
  }
  ws.send(text, options)
  return true
}

const millis = n => Math.min(60000, Math.max(0, Math.round(n)))

// Only durations leave the host. Include time spent preparing earlier peers,
// never their private queues. The interval ends just before this send.
function stateTiming(peer, now, queued) {
  const room = peer.room
  const spacing = millis(now - (peer.lastStateAt ?? now))
  const simulation = millis(room.simulationMs ?? 0)
  const publication = millis(room.publicationMs ?? 0)
  const preparation = millis(now - room.lastBroadcastAt)
  return '"dt":[' + spacing + ',' + simulation + ',' + publication + ',' + preparation + ',' +
    Math.min(60000, Math.ceil(queued / 1024)) + ',' + (peer.skippedState ? 1 : 0) + '],'
}

// Call synchronously after admission. The gateway holds no retry queue.
export function sendState(peer, packet, ops, now = performance.now()) {
  const queued = peer.ws.bufferedAmount
  const modern = peer.stream === 2 || peer.partyStream === 3
  // Keep the 1 MiB boundary for the payload itself. The 64-byte reserve
  // covers both the optional header and the largest safe acknowledgement.
  const timing = modern && peer.room?.lastBroadcastAt != null && packet.length * 3 + 64 <= MAX_ENVELOPE
    ? stateTiming(peer, now, queued) : ''
  const sent = sendEnvelope(peer, withAck(peer, packet, timing), peer.stream === 2 ? uncompressed : undefined, ops, queued)
  if (sent && modern) {
    peer.lastStateAt = now
    peer.skippedState = false
  }
  return sent
}

// A welcome carries the client's identity. No subsequent state can replace it.
export function sendWelcome(peer, packet) {
  const { ws } = peer
  if (ws.readyState !== WebSocket.OPEN) return false
  if (ws.bufferedAmount >= MAX_BUFFER) {
    ws.terminate()
    return false
  }
  return sendEnvelope(peer, packet, uncompressed)
}
