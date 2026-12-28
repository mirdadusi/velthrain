import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectObservation, journalLimit, readObservation } from './realm-observation.mjs'
import { siegeReport } from './realm-endurance.mjs'

function lines(file) {
  if (statSync(file).size > journalLimit) throw Error('Oversized observation file')
  const text = readFileSync(file, 'utf8')
  if (!text.endsWith('\n')) throw Error('Truncated observation file')
  return text.slice(0, -1).split('\n').map(line => JSON.parse(line))
}

export function dayReport(watch, play, kind) {
  const rows = lines(play)
  if (rows.length !== 2) throw Error('Expected one measurement and one restore row')
  const [row, restart] = rows
  const seconds = kind === '--require-day' ? 86400 : kind === '--require-two-hours' ? 7200 :
    kind === '--rehearsal' && row.seconds <= 600 ? row.seconds : null
  if (!seconds) throw Error('Choose --require-day, --require-two-hours or --rehearsal (at most ten minutes)')
  const result = readObservation(lines(watch), row, restart, seconds)
  return {
    ...result, runId: row.runId, startedAt: row.startedAt, restored: restart.matchingProgress, clockPercent: row.clockPercent,
    sieges: siegeReport(row).seen.length, registrationRetries: row.registrationRetries,
    worstP95Ms: row.delivery.worstClientP95Ms, worstP99Ms: row.delivery.worstClientP99Ms,
    worstGapMs: row.delivery.worstGapMs, peakMiB: row.peakMiB,
    memoryColumns: 'Server RSS, server heap, generator RSS, generator heap in MiB',
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  if (args.length === 2 && args[1] === '--inspect')
    console.log(JSON.stringify(inspectObservation(lines(args[0])), null, 2))
  else if (args.length === 3) console.log(JSON.stringify(dayReport(...args), null, 2))
  else throw Error('Usage: node tools/day-report.mjs JOURNAL (--inspect | MEASUREMENT DURATION_FLAG)')
}
