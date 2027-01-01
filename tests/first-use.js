// Optional frame-profile probe. Observe existing calls only. Source text,
// shaders and programs must not be copied out of the browser.
import assert from 'node:assert/strict'

export async function firstUse(page) {
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const labels = new WeakMap(), programs = new WeakMap()
    const records = window.firstUse = []
    const loading = () => document.getElementById('loading')?.hidden === false
    const source = gl.shaderSource, attach = gl.attachShader
    gl.shaderSource = function (shader, text) {
      if (this.canvas.id === 'realm') {
        if (text.includes('uniform sampler2D pelt;'))
          labels.set(shader, /^#define OPAQUE$/m.test(text) ? 'coat' : 'fade')
        else if (/^#define USE_INSTANCING_COLOR$/m.test(text) && /^#define DOUBLE_SIDED$/m.test(text)
          && /^#define SHADER_TYPE MeshStandardMaterial$/m.test(text) && !/^#define USE_MAP$/m.test(text))
          labels.set(shader, 'debris')
      }
      return source.apply(this, arguments)
    }
    gl.attachShader = function (program, shader) {
      const kind = labels.get(shader)
      if (kind) programs.set(program, { kind })
      return attach.apply(this, arguments)
    }
    const link = gl.linkProgram, query = gl.getProgramParameter, use = gl.useProgram
    gl.linkProgram = function (program) {
      const row = programs.get(program)
      if (row) {
        row.linkInLoad = loading()
        records.push(row)
      }
      return link.apply(this, arguments)
    }
    gl.getProgramParameter = function (program, key) {
      const row = programs.get(program)
      if (!row || key !== this.ACTIVE_UNIFORMS || row.uniformMs != null) return query.apply(this, arguments)
      row.uniformsInLoad = loading()
      const start = performance.now()
      const result = query.apply(this, arguments)
      row.uniformMs = +(performance.now() - start).toFixed(2)
      return result
    }
    // Three can select a program for an empty batch without issuing a draw.
    const active = new WeakMap()
    gl.useProgram = function (program) {
      active.set(this, programs.get(program))
      return use.apply(this, arguments)
    }
    for (const name of ['drawElements', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const draw = gl[name]
      gl[name] = function () {
        const row = active.get(this)
        if (row && !row.usedInPlay && !loading()) {
          const count = name === 'drawElements' ? arguments[1] : arguments[arguments.length - 1]
          if (count > 0) row.usedInPlay = true
        }
        return draw.apply(this, arguments)
      }
    }
  })

  // Replay one visual event after arrival in this isolated receiver only.
  let armed = false, delivered = false
  await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:/, socket => {
    const server = socket.connectToServer()
    server.onMessage(data => {
      if (armed && !delivered && typeof data === 'string') {
        const msg = JSON.parse(data)
        if (msg.type === 'state') {
          msg.events.push({ type: 'shatter', kind: 'crate', slot: 0, x: 3.2, z: -3.2, yaw: .2, mana: 0 })
          delivered = true
          return socket.send(JSON.stringify(msg))
        }
      }
      socket.send(data)
    })
  })
  return {
    impact() { armed = true },
    async check() {
      const records = await page.evaluate(() => window.firstUse)
      console.log(JSON.stringify({ programs: records }))
      assert.ok(delivered && records.some(r => r.kind === 'debris' && r.usedInPlay), 'missing first impact')
      assert.deepEqual(records.map(r => r.kind).sort(), ['coat', 'debris', 'fade'])
      assert.ok(records.every(r => r.linkInLoad && r.uniformsInLoad), 'first link or uniform discovery during play')
    },
  }
}
