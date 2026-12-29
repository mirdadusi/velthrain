import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { inflateSync } from 'node:zlib'
import { createWorld, join, loadWorld, saveWorld, step } from '../src/core/sim.js'
import { PUBLIC_CODE } from '../src/server/citizens.js'
import { PAGE_THRESHOLD } from '../src/server/drop-pages.js'
import { partyStore, enterParty, depart } from '../src/server/party-store.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { roadSign } from '../src/world/march-gates.js'
import { upgradeMap } from '../src/world/geography.js'

const oldCentre = i => 23100 + i * 1900
const road39 = (i, x = -680, z = 0) => ({ x:oldCentre(i) + x, z })
// Fixed save fixtures independent of the current terrain catalogue.
const centres40 = [
  [48000,0], [44000,0], [48000,1080], [48000,-1080], [46400,1080],
  [49600,1080], [49600,-1080], [49600,0], [51200,0], [53600,1080],
]
// 0.40 local coordinates in save order, three villages then eight hunts.
// Generate no legacy expectations from the replacement terrain.
const sites40 = [
  [[-348,-135],[-12,85],[342,140],[-549,-400],[-530,346],[-122,-442],[-257,333],[168,-325],[121,344],[425,-342],[531,392]],
  [[-346,110],[26,165],[356,-130],[-550,-416],[-453,365],[-114,-368],[-152,415],[228,-418],[242,379],[446,-325],[557,377]],
  [[-343,45],[10,-160],[316,90],[-549,-432],[-555,384],[-133,-424],[-73,366],[233,-381],[128,415],[440,-439],[554,362]],
  [[-341,-110],[-5,-155],[330,160],[-550,-318],[-479,404],[-208,-350],[-230,317],[88,-344],[223,321],[460,-422],[579,347]],
  [[-339,150],[-21,-105],[345,35],[-550,-333],[-582,423],[-228,-406],[-152,399],[121,-437],[138,356],[481,-406],[424,331]],
  [[-337,-170],[17,40],[359,-120],[-550,-349],[-506,442],[-221,-332],[-228,350],[180,-400],[78,392],[503,-390],[449,316]],
  [[-334,80],[1,-130],[319,-70],[-550,-365],[-429,331],[-59,-388],[-148,432],[242,-363],[201,427],[496,-373],[447,431]],
  [[-332,-70],[-15,165],[333,-40],[-550,-380],[-532,350],[-135,-444],[-126,383],[94,-326],[114,333],[517,-357],[471,416]],
  [[-330,160],[23,55],[347,-170],[-551,-396],[-456,369],[-128,-370],[-201,335],[154,-419],[235,369],[538,-340],[497,401]],
  [[-328,65],[7,-175],[362,140],[-551,-412],[-559,388],[-147,-426],[-123,416],[188,-382],[150,404],[559,-324],[521,386]],
]
const road40 = (i, x = -680, z = 0) => ({ x:centres40[i][0] + x, z:centres40[i][1] + z })
const saves = [['0.39', road39], ['0.40', road40]]
const currentPoint = (i, x = -680, z = 0) => ({ x:marches[i].cx + x, z:marches[i].cz + z })
const point = p => ({ x:p.x, z:p.z })
const drop = (owner, pos) => ({
  id:'bottle', slot:'potion', tier:0, name:'Healing Potion', owner, expiresAt:76, ...pos,
})
function temporaryStore(t) {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-roads-'))
  t.after(() => rmSync(dir, { recursive:true, force:true }))
  const file = pathJoin(dir, PUBLIC_CODE + '.dd-world.json')
  return { store:partyStore(dir), read:() => JSON.parse(readFileSync(file, 'utf8')) }
}

for (const [version, oldPoint] of saves) test(version + ' saves follow each land once with spells, loot and Sweep', () => {
  for (const { index } of marches) {
    const w = createWorld()
    const p = join(w, 'me', 'Moss', { dwarf:true })
    Object.assign(p, oldPoint(index, -680.25, 1.375), { gold:315, combat:2 })
    p.spoil = { ...oldPoint(index, 680, 3), id:'rival', until:25, items:[{slot:'potion', tier:0}] }
    w.bolts.push({ id:'b1', ...oldPoint(index, -679.75, 2), owner:'me', vx:6, vz:-3, life:0.28, power:13 })
    w.drops.push(drop('me',oldPoint(index)))
    const saved = saveWorld(w)
    const before = structuredClone(saved)
    const game = loadWorld(saved)
    assert.deepEqual(saved, before)
    assert.ok(game.players.me.x > 54400, 'the retired position must move')
    for (const restored of [game, loadWorld(saveWorld(game))]) {
      const mage = restored.players.me
      assert.deepEqual(point(mage),currentPoint(index,-680.25,1.375))
      assert.deepEqual([mage.gold,mage.combat],[315,2])
      assert.deepEqual(mage.spoil,{ ...p.spoil, ...currentPoint(index,680,3) })
      assert.deepEqual(restored.bolts,[{ ...w.bolts[0], ...currentPoint(index,-679.75,2) }])
      assert.deepEqual(restored.drops,[drop('me',currentPoint(index))])
    }
  }
})

for (const [version, oldPoint] of saves) test(version + ' hunting homes and targets move before slot validation, preserving HP and cooldowns', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Moss')
  const room = marches[3], camp = marchPlan(room).camps[0]
  Object.assign(p,currentPoint(room.index,camp.x,camp.z+16))
  step(w,{},0.3)
  const e = w.enemies.find(v => v.hunting === 2121)
  assert.ok(e)
  e.hp -= 1
  e.tx = p.x
  e.tz = p.z
  const saved = saveWorld(w)
  const back = target => Object.assign(target,oldPoint(room.index,target.x-room.cx,target.z-room.cz))
  back(saved.world.players.me)
  for (const enemy of saved.world.enemies.filter(v => v.hunting)) {
    back(enemy)
    back(enemy.home)
    if (enemy.tx === p.x && enemy.tz === p.z) {
      enemy.tx = saved.world.players.me.x
      enemy.tz = saved.world.players.me.z
    }
  }
  saved.world.hordeReturns = { 2126:32 }
  const game = loadWorld(saved)
  assert.ok(game)
  const resumed = game.enemies.find(v => v.hunting === e.hunting)
  assert.deepEqual(resumed.home,e.home)
  assert.deepEqual([resumed.x,resumed.z,resumed.hp,resumed.tx,resumed.tz],[e.x,e.z,e.hp,e.tx,e.tz])
  assert.deepEqual(game.hordeReturns,{ 2126:32 })
  saved.world.enemies.find(v => v.hunting === 2121).home.x++
  assert.equal(loadWorld(saved),null)
})

test('0.40 villages, camps and border positions keep local offsets without scaling or a second migration', () => {
  const w = createWorld()
  const expected = []
  for (const room of marches) {
    const { villages, camps } = marchPlan(room)
    const anchors = [...villages.slice(0,3), ...camps.slice(0,8)]
    assert.deepEqual(anchors.map(p => [p.x,p.z]), sites40[room.index], room.name)
    for (const [x, z] of [...sites40[room.index], [-800,-540], [799.75,539.75]]) {
      w.drops.push(road40(room.index, x, z))
      expected.push(currentPoint(room.index, x, z))
    }
  }
  const upgraded = upgradeMap(w)
  assert.notEqual(upgraded, w)
  assert.deepEqual(upgraded.drops, expected)
  assert.equal(upgradeMap(upgraded), upgraded)
})

test('Only travellers at a 0.40 pier follow the quay, bringing nearby drops and preserving their offsets', () => {
  for (const [index, dir, destination] of [[0,-1,1],[1,1,0],[1,-1,4],[4,-1,1],[8,1,9],[9,-1,8]]) {
    const w = createWorld()
    const mage = join(w, 'me', 'Moss')
    const old = dir * 798
    const quay = dir * (marches[index].halfWidth - 2)
    Object.assign(mage, road40(index, old - dir, 2))
    w.drops.push(drop('me', road40(index, old)))
    const next = loadWorld(saveWorld(w))
    assert.deepEqual(point(next.players.me), currentPoint(index, quay - dir, 2))
    assert.equal(roadSign(next.players.me)?.action, 'ferry:' + index + ':' + destination)
    assert.deepEqual(next.drops, [drop('me', currentPoint(index, quay))])
    assert.equal(upgradeMap(next), next)
  }
  const w = createWorld()
  w.drops.push(road40(0,-794), road40(0,-794,0.5), road40(3,-798), road39(0,-798))
  const migrated = upgradeMap(w)
  assert.deepEqual(migrated.drops, [currentPoint(0,-3244), currentPoint(0,-794,0.5), currentPoint(3,-798), currentPoint(0,-798)])
})

test('An isolated 0.40 target uses both coordinates, including when its caster is elsewhere', () => {
  const w = createWorld()
  const e = w.enemies[0]
  Object.assign(e, { tx:48000.75, tz:-540.25 })
  const updated = upgradeMap(w).enemies[0]
  assert.deepEqual({ x:updated.tx, z:updated.tz }, currentPoint(3,0.75,539.75))
  assert.deepEqual(point(updated), point(e))
  assert.deepEqual([e.tx,e.tz], [48000.75,-540.25])
})

test('A cold host restores a frontier hunt, its fallen slot and the returning mage’s timed loot', t => {
  const region = marches[8]
  const { hunts } = marchPlan(region)
  const camp = hunts.at(-1)
  assert.ok(camp, 'Mireth must have a frontier pack')
  const first = 3001 + region.index * 120 + 5 * (hunts.length - 1)
  const pack = world => world.enemies.filter(e => e.hunting >= first && e.hunting < first + 5)
  const { store } = temporaryStore(t)
  const room = store.create()
  const { world } = room
  const { id, hash, token } = enterParty(room, { name:'Seeker' })
  const mage = world.players[id]
  Object.assign(mage, currentPoint(region.index, camp.x, camp.z + 16))
  step(world, {}, 0.3)
  const group = pack(world)
  assert.deepEqual(group.map(e => e.level), [0,1,2,3,4].map(i => camp.minLevel + i))
  // Finish the nearest wounded monster through the ordinary spell path.
  const distance = e => Math.hypot(mage.x - e.x, mage.z - e.z)
  const foe = group.sort((a,b) => distance(a) - distance(b))[0]
  foe.hp = 1
  for (let i=0; i<10 && !mage.kills; i++) step(world, { [id]:{ cast:0, auto:true } }, 0.1)
  assert.equal(mage.kills, 1)
  const due = world.hordeReturns[foe.hunting]
  assert.ok(due > world.time)
  const survivors = pack(world)
  assert.equal(survivors.length, 4)
  survivors[0].hp--
  // Loot rolls are independent. Include a known uncollected potion even
  // when this particular kill yielded nothing.
  const potion = drop(id, point(mage))
  world.drops.push(potion)
  depart(room, id, hash)
  store.save(room)
  // Start without any in-memory pack index. A warm process could mask an
  // invalid reverse lookup for the new range of persistent hunting IDs.
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { partyStore } from ${JSON.stringify(new URL('../src/server/party-store.js', import.meta.url))}
    const room = partyStore(process.argv[1]).read(process.argv[2])
    if (!room) throw new Error('Missing frontier checkpoint')
  `, store.directory, room.code])
  const resumed = store.read(room.code)
  assert.equal(enterParty(resumed, { token }).id, id)
  assert.deepEqual(point(resumed.world.players[id]), point(mage))
  assert.deepEqual(resumed.world.drops.find(d => d.id === potion.id), potion)
  // A north-facing yaw can be -0 in memory. JSON represents both zeros as 0.
  assert.deepEqual(pack(resumed.world), JSON.parse(JSON.stringify(survivors)))
  assert.equal(resumed.world.hordeReturns[foe.hunting], due)
  step(resumed.world, {}, 0.3)
  assert.equal(pack(resumed.world).length, 4)
})

test('Isolated old targets migrate while the final crypt and unaffected 0.38 campaigns stay in place', () => {
  const w = createWorld()
  assert.equal(upgradeMap(w),w)
  const e = w.enemies[0]
  Object.assign(e,{ x:22218,z:-77,tx:oldCentre(3)+5,tz:10 })
  const migrated = upgradeMap(w)
  assert.deepEqual(point(migrated.enemies[0]),point(e))
  assert.deepEqual([migrated.enemies[0].tx,migrated.enemies[0].tz],[marches[3].cx+5,marches[3].cz+10])
  assert.equal(upgradeMap(migrated),migrated)
})

for (const [version, oldPoint] of saves) test(version + ' invitation keys resume their mage and timed loot at a relocated road gate', t => {
  const { store } = temporaryStore(t)
  const room = store.create()
  const { id, hash, token } = enterParty(room,{name:'Sunbeam'})
  Object.assign(room.world.players[id],oldPoint(2))
  room.world.drops.push(drop(id,oldPoint(2)))
  depart(room,id,hash)
  store.save(room)
  const next = store.read(room.code)
  assert.equal(enterParty(next,{token}).id,id)
  assert.deepEqual(point(next.world.players[id]),currentPoint(2))
  assert.deepEqual(next.world.drops,[drop(id,currentPoint(2))])
})

for (const [version, oldPoint] of saves) for (const count of [1,PAGE_THRESHOLD]) test(version + ' public slots and drops migrate with ' + count + ' accounts', t => {
  const { store,read } = temporaryStore(t)
  const room = store.realm()
  const profile = { version:1, salt:'a'.repeat(32), verifier:'b'.repeat(64), friends:[], requests:[], blocked:[] }
  const starter = join(room.world, 'p0000000000000000', 'Sable')
  delete room.world.players[starter.id]
  const key = i => String(i).padStart(64,'0')
  for (let i=0; i<count; i++) {
    const hero = { ...starter, id:'p'+String(i).padStart(16,'0'), name:'Vesper'+i, ...oldPoint(1) }
    const drops = [drop(hero.id,oldPoint(1))]
    room.accounts.set(key(i), {hero, profile, drops, cycle:0})
  }
  const first = room.accounts.get(key(0))
  const bench = [1,2,3].map(slot => ({
    slot,cycle:0,hero:{ ...first.hero, name:'Briar'+slot, ...oldPoint(slot+2) },
    drops:[drop(first.hero.id,oldPoint(slot+2))],
  }))
  Object.assign(first,{slot:0,bench})
  store.save(room)
  const restored = store.realm()
  store.saveProgress(restored)
  // Look inside the next checkpoint. Another restore would silently fix up
  // stale compressed bytes and conceal reuse of a pre-migration page.
  const row = read().roster[0]
  if (count === PAGE_THRESHOLD) {
    const unpack = data => JSON.parse(inflateSync(Buffer.from(data,'base64')).toString())
    assert.deepEqual(unpack(row.stored),[drop(first.hero.id,currentPoint(1))])
    for (const slot of row.bench)
      assert.deepEqual(unpack(slot.drops),[drop(first.hero.id,currentPoint(slot.slot+2))])
  }
  for (const generation of [restored,store.realm()]) {
    const entry = generation.accounts.get(key(0))
    assert.deepEqual(point(entry.hero),currentPoint(1))
    assert.deepEqual(entry.profile,profile)
    assert.deepEqual(entry.drops,[drop(entry.hero.id,currentPoint(1))])
    for (const other of entry.bench) {
      assert.deepEqual(point(other.hero),currentPoint(other.slot+2))
      assert.deepEqual(other.drops,[drop(entry.hero.id,currentPoint(other.slot+2))])
    }
  }
})
