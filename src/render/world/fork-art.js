import artValues from '../visual-values.json' with { type: 'json' }
import { forkAt } from '../../world/road-forks.js'

// Local +Z points into the branch. All pieces share the masonry kit's
// vertex-coloured dark material, including both faces of the sign.
const oak = 0x855437, iron = 0x342e32, gold = 0xffcc75, rose = 0xe34365
function pointer(b, patrol) {
  const paint = patrol ? rose : 0xe18534
  b.box('dark', oak, 3.2, 1.65, 8, artValues.postThickness, 3.5, .25)
  b.box('dark', iron, 3.2, .28, 8, .38, .56, .38)
  b.box('dark', gold, 3.2, 3.25, 8, .31, .12, .31)
  b.box('dark', iron, 3.2, 2.67, 8.18, .32, .55, 2.24)
  for (const side of [-1, 1]) {
    const x = 3.2 + side*.17
    b.face('dark', paint, [[x, 2.06, 9.18], [x, 2.67, 10.1], [x, 3.28, 9.18]])
    for (const z of [7.6, 8.3, 9]) {
      b.face('dark', gold, [[x, 2.45, z-.32], [x, 2.67, z+.12], [x, 2.89, z-.32]])
    }
  }
  // The pointer can be edge-on from the road. Face a split pennant
  // towards the junction, with paired slashes for the two scouts.
  b.box('dark', oak, 3.2, 2.14, 7.75, 1.94, .13, .26)
  for (const s of [-1, 1]) {
    const edge = 3.2 + s*artValues.pennantWidth
    const tone = patrol ? (s < 0 ? 0x9b163e : rose) : (s < 0 ? 0xbc4926 : paint)
    b.face('dark', tone, [[edge, 2.12, 7.6], [3.2, 2.12, 7.6], [3.2, 1.04, 7.6]])
    b.face('dark', tone, [[edge, 2.12, 7.6], [3.2, 1.04, 7.6], [edge, .58, 7.48]])
    if (patrol) {
      const x = 3.2 + s*.21
      b.face('dark', 0xffeac3, [[x-.2, 1.2, 7.52], [x, 1.95, 7.52], [x+.2, 1.95, 7.52]])
    } else {
      b.face('dark', gold, [[3.2, 1.16, 7.52], [3.2+s*.39, 1.61, 7.52], [3.2, 2.02, 7.52]])
    }
  }
  // One boot trail leaves the paving. Flat impressions need no sides.
  for (let i = 0; i < 8; i++) {
    const s = i%2 ? 1 : -1
    const x = .18*s + .28*Math.sin(i*.48), z = 4.1 + i*.72
    const p = (u, v) => [x + u + .19*s*v, .13, z + v]
    b.face('dark', 0x473326, [p(-.1,-.12), p(.1,-.12), p(.13,.1),
      p(.07,.18), p(-.07,.18), p(-.13,.1)])
    b.face('dark', iron, [p(-.08,-.28), p(.08,-.28), p(.08,-.17), p(-.08,-.17)])
  }
}

function cart(b) {
  // A snapped shaft, slumped bed and a single spoked wheel.
  for (let i = 0; i < 4; i++)
    b.box('dark', i%2 ? oak : 0xac7948, 2.75+i*.32, .71-i*.14, 11, .33, .14, 2.15, 0, -.41)
  b.box('dark', oak, 2.63, 1.02, 11, .13, .52, 2.2)
  b.beam('dark', oak, 2.9, .74, 11.84, 2.46, .06, 13.95, .15)
  b.beam('dark', oak, 3.76, .2, 11.84, 3.88, .43, 12.56, .15)
  b.box('dark', iron, 2.57, .7, 11, .73, .22, .22)
  let a = .63, h = 0
  for (let i = 1; i <= 8; i++) {
    const u = .63*Math.cos(i*Math.PI/4), v = .63*Math.sin(i*Math.PI/4)
    b.beam('dark', iron, 2.35, .7+h, 11+a, 2.35, .7+v, 11+u, .12)
    if (i <= 4) b.beam('dark', gold, 2.35, .7-v, 11-u, 2.35, .7+v, 11+u, .062)
    a = u
    h = v
  }
}

function patrol(b) {
  for (const s of [-1, 1]) {
    const x = 3.2 + s*.26
    b.beam('dark', 0xd8e7e4, x, 1.72, 8-.65*s, x, 3.93, 8+1.14*s, .18)
    b.beam('dark', gold, x, 1.98, 8-.94*s, x, 1.46, 8-.36*s, .12)
    b.beam('dark', rose, x, 1.72, 8-.65*s, x, 1.31, 8-.99*s, .15)
  }
}

function cairn(b) {
  for (let i = 0; i < 4; i++)
    b.sphere('dark', i%2 ? 0xaca294 : 0x675e58, 3.15, .29+i*.42, 10.85, 1-i*.17, .38, 1.2-i*.23)
  b.beam('dark', oak, 3.15, 1.54, 10.85, 3.25, 3.14, 11.26, .09)
  b.face('dark', rose, [[3.25, 3.14, 11.26], [3.23, 2.5, 11.09], [3.6, 2.73, 12.76]])
}

export function forkArt(owner, make, room) {
  const signs = {}
  for (const [kind, detail] of Object.entries(room.island ? { patrol } : { cart, patrol, cairn })) {
    const b = make(0, 0, true)
    owner.own({ dispose: b.dispose })
    pointer(b, kind === 'patrol')
    detail(b)
    const mesh = signs[kind] = b.finish().group.children[0]
    mesh.name = 'march-fork-' + kind
    mesh.visible = mesh.castShadow = false
  }
  let previous
  function update(p) {
    const next = forkAt(room, p, 64)
    if (next === previous) return
    if (previous) signs[previous.kind].visible = false
    previous = next
    if (!next) return
    const mesh = signs[next.kind]
    mesh.position.set(next.x - room.cx, 0, next.z - room.cz)
    mesh.rotation.y = next.yaw
    mesh.scale.x = next.side
    mesh.visible = true
  }
  return { meshes: Object.values(signs), update }
}
