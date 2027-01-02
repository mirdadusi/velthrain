import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import {
  chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { exampleReport } from './fixtures/diagnostics.js'

const script = fileURLToPath(new URL('../src/server/diagnostic-review.js', import.meta.url))
const first = '0000111122223333', second = 'abcdef0123456789'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'velthrain-review-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  const directory = join(root, 'diagnostics')
  mkdirSync(directory, { mode: 0o700 })
  const path = id => join(directory, id + '.json')
  function store(id, report = exampleReport(), receivedAt = Date.now()) {
    const record = { id, receivedAt, report }
    writeFileSync(path(id), JSON.stringify(record), { mode: 0o600 })
    return record
  }
  const run = (...args) => spawnSync(process.execPath, [script, ...args], {
    env: { ...process.env, VELTHRAIN_DATA_DIR: root }, encoding: 'utf8', timeout: 5000,
  })
  function review(...args) {
    const result = run(...args)
    assert.equal(result.status, 0, result.stderr)
    return result.stdout
  }
  function refuses(...args) {
    const result = run(...args)
    assert.equal(result.status, 1)
    assert.equal(result.stdout, '')
    assert.doesNotMatch(result.stderr, /private-value/)
  }
  return { directory, path, store, review, refuses }
}

test('operator review groups identical settings and calculates FPS from the duration of the entire window', t => {
  const { review, store } = fixture(t)
  assert.match(review('--help'), /delete/)
  assert.match(review(), /No reports/)
  const report = exampleReport()
  report.timing = { startupMs: 890, rendererMs: 2011, longestGapMs: 478, gaps: 5 }
  const point = report.timeline[0]
  report.timeline = [{ ...point, frames: 15, ms: 1000 }, { ...point, frames: 2, ms: 250 }]
  const record = store(first, report)
  store(second, report)
  const list = review()
  assert.match(list, /2 reports/)
  for (const value of [first, second, report.shell, report.revision, report.mode, report.issue, '13.6 fps'])
    assert.ok(list.includes(value), list)
  assert.deepEqual(JSON.parse(review('json', first)), record)
  const detail = review('show', first)
  assert.match(detail, /15\.0 fps/)
  assert.match(detail, /8\.0 fps/)
  assert.match(detail, /p95/)
  assert.match(detail, /menu ready 890 ms.*renderer preparation 2011 ms/)
  assert.match(detail, /longest world update gap 478 ms.*5 update gaps ≥250 ms/)
  assert.doesNotMatch(detail, /menu frame|menu response/)
  report.timing.gapDetail = { over300: 3, framesKeptUp: 4, smallStep: 2 }
  report.session.menu = { stalls: 3, longestFrameMs: 530, responses: 7, slowResponses: 2, longestResponseMs: 500 }
  store(second, report)
  assert.match(review(), /longest menu frame 530 ms.*3 menu frames ≥250 ms/)
  assert.match(review('show', second), /3 gaps >300 ms.*4 with frame intervals ≤100 ms.*2 with world advance ≤100 ms/)
  assert.match(review('show', second), /longest estimated menu response 500 ms.*2\/7 menu responses ≥250 ms/)
  const timing = { startupMs: 890, rendererMs: 0, longestGapMs: 0, gaps: 0 }
  store(second, { ...report, mode: 'menu', session: null, timeline: [], timing })
  assert.match(review('show', second), /No frame samples/)
  assert.doesNotMatch(review(), /NaN|Infinity|2 reports/)
})

test('operator can compare the same long interval at the host and the game', t => {
  const { review, store } = fixture(t)
  const report = exampleReport()
  Object.assign(report.timing, { gaps: 1, longestGapMs: 1104, delivery: {
    samples: 8, gaps: 1, hostGaps: 0, burstGaps: 1, heldGaps: 1, maxDecodeMs: 5,
    peak: { gapMs: 1104, eventAgeMs: 987, spacingMs: 50, simulationMs: 2, preparationMs: 1, publicationMs: 0,
      queuedKiB: 0, skipped: false, decodeMs: 1, framesKeptUp: true, held: true, burst: true },
  } })
  store(first, report)
  const detail = review('show', first)
  assert.match(detail, /Browser event age at peak gap 987 ms/)
  assert.match(detail, /8 paired intervals.*1 paired gaps.*0 with late sends.*1 followed by a burst.*1 at the walking limit/)
  assert.match(detail, /Longest paired gap 1104 ms.*send interval 50 ms.*simulation 2 ms.*publication wait 0 ms.*burst true/)
})

test('operator sees distinct shader submission, readiness and preceding work on recent freezes', t => {
  const { review, store } = fixture(t)
  const report = exampleReport()
  report.session.rendering = {
    shaderCalls: 8, shaderMaxMs: 101, readyCalls: 4, readyMaxMs: 500, changes: 1, changeMaxMs: 40,
    freezes: [
      { ms: 251, loopMs: 241, renderMs: 174, shaderMs: 101, readyMs: null, from: 1, to: .75, changeMs: 40, changePhase: 'firstDraw' },
      { ms: 250, loopMs: null, renderMs: null, shaderMs: null, readyMs: 500, from: null, to: null, changeMs: null, changePhase: null },
    ],
  }
  store(first, report)
  const detail = review('show', first)
  assert.match(detail, /shader submissions 8.*101 ms.*ready 4.*500 ms.*quality changes 1.*40 ms/)
  assert.match(detail, /freeze 251 ms.*loop 241 ms.*render 174 ms.*shader 101 ms.*first draw.*1 → 0.75.*40 ms/)
  assert.match(detail, /freeze 250 ms.*ready 500 ms/)
  assert.doesNotMatch(detail, /undefined|null ms/)
})

test('expired or malformed reports stay out of listings and exports, and deletion names exactly one ID', t => {
  const { path, store, review, refuses } = fixture(t)
  store(first)
  const record = store(second, exampleReport(), Date.now() - 14 * 86400000)
  assert.doesNotMatch(review(), new RegExp(second))
  refuses('json', second)
  for (const bad of [
    { ...record, receivedAt: Date.now(), id: first },
    { ...record, receivedAt: Date.now(), note: 'private-value' },
    { ...record, receivedAt: Date.now(), report: { chat: 'private-value' } },
    { ...record, receivedAt: Date.now() + 3600000 },
  ]) {
    writeFileSync(path(second), JSON.stringify(bad))
    refuses('json', second)
  }
  writeFileSync(path(second), 'private-value')
  assert.doesNotMatch(review(), /private-value/)
  refuses('delete', second)
  refuses('delete')
  refuses('delete', first, second)
  refuses('delete', '../' + first)
  assert.ok(existsSync(path(first)))
  review('delete', first)
  assert.ok(!existsSync(path(first)))
  assert.ok(existsSync(path(second)))
})

test('a report cannot redirect the CLI to a linked file, unsafe directory or unrelated record', t => {
  const { directory, path, store, refuses } = fixture(t)
  store(first)
  const sibling = join(directory, '..', first + '.json')
  renameSync(path(first), sibling)
  symlinkSync(sibling, path(first))
  refuses('show', first)
  refuses('delete', first)
  assert.ok(existsSync(sibling))
  rmSync(path(first))
  linkSync(sibling, path(first))
  refuses('json', first)
  rmSync(sibling)
  chmodSync(path(first), 0o644)
  refuses('json', first)
  chmodSync(path(first), 0o600)
  const moved = directory + '-other'
  renameSync(directory, moved)
  symlinkSync(moved, directory)
  refuses('json', first)
  refuses('delete', first)
  assert.ok(existsSync(path(first)))
})
