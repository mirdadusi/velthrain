import assert from 'node:assert/strict'
import { Sprite } from 'three'
import { forkHint, forkPlace } from '../src/client/fork-guide.js'
import { marchArt } from '../src/render/world/marches.js'
import { masonryKit, stageMasonry } from '../src/render/world/masonry.js'
import { marches, marchPlan } from '../src/world/marches.js'
import { walkGuide, followGuide } from '../src/world/paths.js'

const vale = marches[0]
const leg = () => marchPlan(vale).circuit[3].map(p => ({ x: p.x + vale.cx, z: p.z + vale.cz }))
const position = point => ({ ...point, hp: 120, combat: 0 })

export const forkSteps = {
  'a trader walking from Briarwatch to Millcross'(ctx) {
    ctx.road = leg()
    ctx.p = position(ctx.road[0])
    ctx.guide = walkGuide(ctx.p, ctx.road.at(-1), 1.5, 'Millcross')
  },
  'the guide passes each of the three hunting forks'(ctx) {
    const { p, guide, road } = ctx
    // Visit actual guide waypoints. The controls shift passed steps in place.
    ctx.hints = road.slice(0, -1).map((point, i) => {
      Object.assign(p, point)
      assert.ok(followGuide(p, guide, i * 100))
      return forkHint(p, guide)
    })
  },
  'the trader sees the Barrows, patrol and Pasture turns in order with road distances'({ p, guide, hints }) {
    assert.deepEqual(hints, [
      'Hunting trail · Briarwatch Barrows · 498 m', 'Hunting trail · Briarwatch Barrows · 433 m',
      'Patrol turn · Briarwatch Thornwood · 628 m', 'Hunting trail · Briarwatch Pasture · 585 m', '', '',
    ])
    assert.equal(guide.name, 'Millcross')
    assert.equal(forkHint(p, null), '')
  },
  'a view of the road from Briarwatch to Millcross'(ctx) {
    const { region } = masonryKit(() => null, () => new Sprite())
    const work = stageMasonry(region, make => marchArt(make, vale))
    let pass = work.next()
    while (!pass.done) pass = work.next()
    ctx.view = pass.value
  },
  'the traveller visits the three forks without any living scouts'(ctx) {
    const { group, update, dispose } = ctx.view
    try {
      ctx.views = leg().slice(2).filter((_, i) => i !== 3).map(p => {
        update(0, p)
        const signs = []
        group.traverseVisible(node => {
          if (node.isMesh && node.name.startsWith('march-fork-')) signs.push(node.name)
        })
        return [forkPlace(p), ...signs]
      })
    } finally { dispose() }
  },
  'a broken cart, crossed blades and a cairn mark the three trails and disappear back in town'({ views }) {
    assert.deepEqual(views, [
      ['Briarwatch Barrows', 'march-fork-cart'], ['Briarwatch Thornwood', 'march-fork-patrol'],
      ['Briarwatch Pasture', 'march-fork-cairn'], [undefined],
    ])
  },
}
