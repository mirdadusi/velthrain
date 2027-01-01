import artValues from '../visual-values.json' with { type: 'json' }
import { discoveries } from '../../world/discoveries.js'
import { marchHeight } from '../../world/marches.js'

const gilt = 0xffcc79, oak = 0x7d4a3b, lamp = 0xffc874
const sides = [-1,1]

// Sink the footings into the existing slope and leave the pin open.
function landmark(b,room,shape,stone) {
  const c = room.tint
  const masonry = (...args) => b.box('stone',stone,...args)
  const rod = (...args) => b.beam('metal',gilt,...args)
  const timber = (...args) => b.beam('wood',oak,...args)
  if (shape==='tower') {
    // Alternate high and broken piers around an open watch platform.
    for (const sign of sides) {
      const x = sign*1.6, h = sign<0 ? 8.5 : 6
      masonry(x,h/2-1,0,1.12,h+2,1.44)
      masonry(x,h,0,1.42,.4,1.74)
      b.box('cloth',c,x,h-1.6,.74,.72,2.5,.07)
      b.box('metal',gilt,x,h-1.7,.8,.42,.42,.08,0,Math.PI/4)
    }
    masonry(0,4.7,0,3.8,.52,1.3)
    masonry(-.6,5.25,0,1.3,.58,1.2)
    if (room.key==='vale') {
      rod(0,4.5,0,0,3.9,0,.13)
      b.drum('metal',gilt,0,3.35,0,.35,.72,1.1,8)
      b.sphere('glow',lamp,0,2.7,0,.18)
    }
    if (room.key==='selka' || room.key==='mireth') {
      for (let i=-3;i<=3;i++) {
        const x=i*.49
        timber(x,-.8,1,x*1.22,5+Math.cos(i*2),1.2,.12)
        b.sphere('cloth',c,x*1.22,5+Math.cos(i*2),1.2,.15,.65,.15)
      }
    } else {
      b.drum('metal',gilt,-1.6,9,0,.61,.8,.4,8)
      b.sphere('glow',lamp,-1.6,9.52,0,.38,.55,.38)
    }
  } else if (shape==='arch') {
    for (const s of sides) {
      masonry(s*2.35,1.6,0,.85,6.4,1.1)
      masonry(s*2.35,4.74,0,1.3,.5,1.42)
      b.beam('stone',stone,s*2.55,4.8,0,0,6.95,0,.76,1)
      rod(s*2.22,4.95,.58,0,6.8,.58,.12)
    }
    b.box('metal',gilt,0,6.85,0,.95,.95,1.25,0,Math.PI/4)
    b.box('cloth',c,0,5.57,0,.9,1.78,.09)
    b.box('glow',lamp,0,5.52,0,.4,.4,.15,0,Math.PI/4)
  } else if (shape==='well') {
    for (let i=0;i<10;i++) {
      const a=i*Math.PI/5
      masonry(1.7*Math.sin(a),-.25,1.7*Math.cos(a),1.12,2.35,.48,a)
    }
    b.drum('glow',0x82c9ca,0,.72,0,1.55,1.55,.09,10)
    for (const s of sides) {
      timber(s*2,-1,0,s*2,4.8,0,.3)
      rod(s*2,4.52,0,0,5.62,0,.19)
      b.box('cloth',c,s,5.15,0,2.55,.18,2.45,0,-s*.5)
    }
    timber(-2.44,3.67,0,2.44,3.67,0,.29)
    rod(0,3.67,0,0,1.92,0,.075)
    b.drum('wood',oak,0,1.67,0,.42,.29,.58,8)
  } else {
    b.drum('stone',stone,0,.2,0,1.44,2.16,3.3,8)
    b.drum('metal',gilt,0,2,0,1.6,1.6,.37,8)
    for (let i=0;i<4;i++) {
      const x=Math.sin(i*Math.PI/2), z=Math.cos(i*Math.PI/2)
      timber(x,2,z,x*1.75,6.1,z*1.75,.28)
      rod(x*1.75,6.1,z*1.75,0,7.16,0,.18)
    }
    b.drum('metal',gilt,0,4,0,1.16,.52,.65,8)
    b.sphere('glow',lamp,0,4.88,0,.68,1.25,.68)
    b.drum('cloth',c,0,6.56,0,.08,1.88,1.24,8)
  }
}

export function* waymarks(owner,make,room,stone) {
  const groups = []
  for (const {x,z,id,shape} of discoveries(room)) {
    // Keep the silhouette beside the arrival toast at the default pitch.
    // Trace the map star along the ground at the true guide destination.
    const b = make(x-6,z+1,true)
    owner.own({dispose:b.dispose})
    landmark(b,room,shape,stone)
    const base = marchHeight(room,x-6,z+1), rise = artValues.waymarkRise
    const star = []
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4, r=i%2 ? .52 : artValues.starRadius
      const dx=Math.cos(a)*r, dz=Math.sin(a)*r
      const y = marchHeight(room,x+dx,z+dz)
      star.push([6+dx,(y-base+.055)/rise,dz-1])
    }
    for (let i=0;i<8;i++) b.beam('glow',0xe8c5ff,...star[i],...star[(i+1)%8],artValues.starStroke)
    const {group} = b.finish()
    group.name = 'waymark-'+id
    group.position.y = base
    group.scale.y = rise
    group.visible = false
    groups.push(group)
    yield
  }
  let col,row
  function update(hero) {
    const x=hero.x-room.cx, z=hero.z-room.cz
    const i=Math.floor(x/20), j=Math.floor(z/20)
    if (i===col && j===row) return
    col=i
    row=j
    for (const g of groups)
      g.visible = (i*20+10-g.position.x)**2+(j*20+10-g.position.z)**2<=240**2
  }
  return {groups,update}
}
