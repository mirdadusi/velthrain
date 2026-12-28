import {
  Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Object3D,
  SphereGeometry, TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { people } from './people.js'

// A single draw per urgent arrival until its own suit and bones are ready.
// Build these seven small meshes once during loading. No per-actor material,
// textures, driver links, or procedural tailoring on the fallback path.
const shapes = new Map()
const cloth = { mage: 0x334762, archer: 0x63382a, knight: 0x712a21, wraith: 0x39263e,
  warden: 0x471925, resident: 0x385454, beast: 0x484657 }
const material = new MeshStandardMaterial({ vertexColors: true, roughness: .8 })
const steel = 0x7d8587, leather = 0x392621, brass = 0xbb8744

function shape(kind) {
  if (shapes.has(kind)) return shapes.get(kind)
  const parts = []
  function part(geometry, color, x, y, z, tilt = 0) {
    const tint = new Color(color)
    const colors = new Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b)
    geometry.setAttribute('color', colors)
    parts.push(geometry.rotateZ(tilt).translate(x, y, z))
  }
  const oval = (x, y, z) => new SphereGeometry(1, 8, 6).scale(x, y, z)
  const tube = (top, base, height) => new CylinderGeometry(top, base, height, 8)
  const tint = cloth[kind]
  if (kind === 'beast') {
    part(oval(.33,.4,.82), tint, 0,.93,0)
    part(oval(.31,.32,.4), steel, 0,1.19,.8)
    part(oval(.2,.14,.31), leather, 0,1.09,1.1)
    for (const side of [-1,1]) {
      part(tube(.01,.12,.33), tint, .18*side,1.51,.7,-.31*side)
      for (const z of [-.49,.49]) part(tube(.124,.07,.85), tint, .18*side,.43,z)
    }
  } else {
    const armored = kind === 'knight' || kind === 'warden'
    const hood = armored ? steel : tint
    part(tube(.3,.52,1.53).scale(1,1,.62), tint, 0,.91,-.14)
    part(tube(.33,.21,.6).scale(1,1,.72), hood, 0,1.37,0)
    part(tube(.26,.26,.085), leather, 0,1.08,0)
    part(oval(.19,.24,.21), hood, 0,1.92,0)
    part(oval(.135,.145,.09), armored || kind === 'wraith' ? 0x231821 : 0xae7658, 0,1.88,.14)
    for (const side of [-1,1]) {
      part(tube(.13,.092,1.03), leather, .15*side,.52,0)
      part(oval(.17,.14,.21), hood, .31*side,1.61,0)
      part(tube(.11,.076,.67), tint, .37*side,1.31,.1,.1*side)
      part(oval(.074,.096,.092), leather, .4*side,.99,.13)
      if (kind === 'warden') part(tube(.012,.14,.68), brass, .44*side,1.93,0,-.55*side)
    }
    if (armored) {
      part(oval(.33,.49,.09), steel, -.41,1.17,.23)
      part(tube(.01,.064,1.23), steel, .54,1.52,.23,-.21)
      part(tube(.025,.025,.32), brass, .43,1.07,.23,1.35)
    } else if (kind === 'archer') {
      part(new TorusGeometry(.78,.026,5,14,Math.PI).rotateZ(-Math.PI/2).scale(.35,1,1), brass, -.42,1.12,.25)
    } else if (kind === 'mage') {
      part(tube(.035,.024,2.1), leather, .42,1.06,.22)
      part(oval(.085,.14,.085), 0x7cb6c1, .42,2.11,.22)
    }
  }
  const geometry = mergeGeometries(parts)
  geometry.computeBoundingSphere()
  shapes.set(kind, geometry)
  return geometry
}

export function* figureSamples(samples) {
  for (const kind of Object.keys(cloth)) {
    samples.add(new Mesh(shape(kind), material))
    yield
  }
}

export function arrivalFigure(kind, { variant, dwarf } = {}) {
  const beast = variant === 'hound' || variant === 'hadrun'
  const name = beast ? 'beast' : Object.hasOwn(cloth, kind) ? kind : 'resident'
  const root = new Group(), tip = new Object3D()
  const body = new Mesh(shape(name), material)
  body.castShadow = body.receiveShadow = true
  body.scale.set(people[kind]?.width ?? 1, dwarf ? .78 : people[kind]?.height ?? 1, 1)
  if (kind === 'warden') body.scale.multiplyScalar(1.65)
  if (beast) tip.position.set(0, 1.12, 1.4)
  else tip.position.set(.42, kind === 'archer' ? 1.12 : 2.11, kind === 'archer' ? 1 : .22)
  body.add(tip)
  root.add(body)
  return {
    root, tip, pending: true,
    animate(t, dt, p = {}) {
      body.visible = !(p.fade >= 3)
      if (p.frozen && !p.dead) return
      body.position.y = p.moving ? Math.abs(Math.sin(t * 9)) * .044 : 0
      body.rotation.x = (p.cast || 0) * -.15 + (p.hit || 0) * .17
      if (p.dead) body.rotation.z = Math.min(1.5, body.rotation.z + dt * 5)
    },
    dispose() {},
  }
}

// Keep the presentation object, timestamps, world-space telegraph, projectile
// tracking and HUD identity. Move only the attachments onto the finished rig.
export function dressFigure(actor, ready) {
  const { root, tip } = actor
  ready.root.position.copy(root.position)
  ready.root.quaternion.copy(root.quaternion)
  ready.root.scale.copy(root.scale)
  ready.root.visible = root.visible
  for (const child of [...root.children]) if (child !== tip.parent) ready.root.add(child)
  for (const child of [...tip.children]) ready.tip.add(child)
  root.parent?.add(ready.root)
  root.removeFromParent()
  return Object.assign(actor, ready, { pending: false })
}
