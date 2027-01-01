// Production data only. Decode once per module, outside pose and region loops.
// The authoring JSON and Node study builders keep their original row format.
function decode(text, Type = Float32Array) {
  const raw = atob(text)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i)
  // Streams on disk are little-endian, including when built on another host.
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) {
    const n = Type.BYTES_PER_ELEMENT
    for (let i = 0; i < bytes.length; i += n) bytes.subarray(i, i + n).reverse()
  }
  return new Type(bytes.buffer)
}

function map(input, convert) {
  const result = {}
  for (const [k, item] of Object.entries(input)) result[k] = convert(item)
  return result
}

function samples(text) {
  const raw = atob(text)
  const out = new Float32Array(raw.length / 3)
  let value = 0
  for (let i = 0, j = 0; i < raw.length; i += 3) {
    // Sign-extend the high byte before accumulating in integer millionths.
    value += raw.charCodeAt(i) | raw.charCodeAt(i + 1) << 8 | (raw.charCodeAt(i + 2) << 24) >> 8
    out[j++] = value / 1e6
  }
  return out
}

export const unpackTables = groups => map(groups, samples)
export const unpackTimelines = groups => map(groups, unpackTables)
export const unpackActions = groups => map(groups, slots => map(slots, tracks =>
  tracks.map(([name, axis, table]) => [name, axis, samples(table)])))

function rows(text, stride) {
  const data = decode(text)
  return {
    length: data.length / stride,
    *[Symbol.iterator]() {
      for (let i = 0; i < data.length; i += stride) yield data.subarray(i, i + stride)
    },
  }
}

export const unpackFaces = groups => map(groups, face => ({ keys: map(face.keys, text => rows(text, 4)) }))

export function unpackGear(groups) {
  return map(groups, item => {
    const points = decode(item.points)
    return { ...item, points: Array.from({ length: points.length / 3 }, (_, i) => points.subarray(i * 3, i * 3 + 3)),
      indices: decode(item.indices, Uint16Array), low: decode(item.low, Uint16Array) }
  })
}

export function unpackShapes(groups) {
  return map(groups, text => {
    const a = decode(text)
    // Only materialise the current correction during geometry construction.
    return { rows: { *[Symbol.iterator]() {
      for (let i = 0; i < a.length;) {
        const id = a[i++], flags = a[i++]
        const position = flags & 4 ? a.subarray(i, i + 3) : null
        if (position) i += 3
        const n = flags & 3, weights = n ? [] : null
        for (let j = 0; j < n; j++) weights.push([a[i++], a[i++]])
        yield [id, position, weights]
      }
    } } }
  })
}
