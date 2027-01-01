import * as T from 'three'
import { frontiers, marchAt, marches, marchFeatures, marchHeight, marchPlan, monumentX } from '../../world/marches.js'
import { practiceSite } from '../../world/practice-sites.js'
import { practiceInlay } from './practice-art.js'
import { waymarks } from './discoveries.js'
import { riverCutter } from '../../expeditions/eirn/eirn-vessels.js'
import { market, palettes, roofline } from './boroughs.js'
import { plants } from './wilds.js'
import { instanceCover, treeVisibility } from './tree-sightlines.js'
import { contactFooting } from './contact.js'
import { patina } from '../patina.js'
import { reflectSky } from './water-sky.js'
import { forkArt } from './fork-art.js'

const { sin, cos, min, max, sqrt, PI } = Math
const signs = [-1, 1]
const brass = 0xc49953
// A 150 m tile holds 30 exact cells. The 340 m halo fits six tiles in
// either direction, including the two partial tiles at a window's ends.
const span = 150, steps = span/5, pitch = steps+1, width = 6
const scale = 0.8, pixels = span*scale+2, layerSize = pixels*pixels
const indexFor = (i,j) => i%width + (j%width)*width

// One layer per recyclable slot. Paint just the loaded square, including a
// one-texel guard band so bilinear filtering agrees along shared tile edges.
function roadBed(b, plan, room, court) {
  const values = new Uint8Array(layerSize*width*width)
  const map = b.own(new T.DataArrayTexture(values,pixels,pixels,width*width))
  map.format = T.RedFormat
  map.magFilter = map.minFilter = T.LinearFilter
  const lines = []
  function line(a,b,r,opacity) {
    const dx = b.x-a.x, dz = b.z-a.z
    lines.push({x:a.x,z:a.z,dx,dz,inv:1/(dx*dx+dz*dz || 1),opacity,r:r+1.65,
      left:min(a.x,b.x)-r-3, right:max(a.x,b.x)+r+3,
      top:min(a.z,b.z)-r-3, bottom:max(a.z,b.z)+r+3})
  }
  for (const [j,road] of plan.roads.entries())
    for (let i=1;i<road.length;i++) line(road[i-1],road[i],j ? 2 : 3.5,j ? 160 : 255)
  for (const edge of frontiers(room)) if (edge.sea) {
    const x = edge.dx*room.halfWidth
    line({x:x-19*edge.dx,z:0},{x,z:0},4.1,255)
  }
  for (const p of [...plan.camps,...plan.hunts]) line(p,p,11,155)
  for (const p of plan.gates) line(p,p,16,255)
  for (const p of [...plan.villages,...plan.outposts]) line(p,p,24,255)

  // The court is a permanent extension of the road mask. This also
  // excludes grass when a tile is recycled on the return journey.
  line(court,court,court.radius+2,255)

  function draw(layer,x0,z0) {
    const base = layer*layerSize
    values.fill(0,base,base+layerSize)
    for (const l of lines) {
      if (l.right<x0 || l.bottom<z0 || l.left>x0+span || l.top>z0+span) continue
      const x1 = max(0,Math.floor((l.left-x0)*scale))
      const x2 = min(pixels-1,Math.ceil((l.right-x0)*scale)+1)
      const z1 = max(0,Math.floor((l.top-z0)*scale))
      const z2 = min(pixels-1,Math.ceil((l.bottom-z0)*scale)+1)
      for (let j=z1;j<=z2;j++) {
        const z = z0+(j-.5)/scale-l.z
        for (let i=x1;i<=x2;i++) {
          const x = x0+(i-.5)/scale-l.x
          const t = max(0,min(1,(x*l.dx+z*l.dz)*l.inv))
          const d2 = (x-t*l.dx)**2 + (z-t*l.dz)**2
          if (d2 >= l.r*l.r) continue
          const k = base+j*pixels+i
          values[k] = max(values[k],l.opacity*min(1,(l.r-sqrt(d2))/3.3))
        }
      }
    }
    map.addLayerUpdate(layer)
    map.needsUpdate = true
  }
  function at(x,z) {
    const u = x+room.halfWidth, v = z+room.halfDepth
    const layer = indexFor(Math.floor(u/span),Math.floor(v/span))
    return values[layer*layerSize+(1+Math.floor(v%span*scale))*pixels+1+Math.floor(u%span*scale)]
  }
  return { map, draw, at }
}

function fieldMaterial(b, surface, grass, bed, room) {
  const material = b.own(new T.MeshStandardMaterial({
    color: grass, roughness: 0.94,
    map: surface?.('forest_ground_04') ?? null,
    normalMap: surface?.('forest_ground_04', true) ?? null,
    normalScale: new T.Vector2(0.82, 0.82),
  }))
  const pavers = surface?.('cobblestone_floor_08')
  if (!material.map || !pavers) return material
  material.customProgramCacheKey = () => 'march-ground'
  material.onBeforeCompile = shader => {
    shader.uniforms.marchBed = { value: bed.map }
    shader.uniforms.marchStone = { value: pavers }
    shader.uniforms.marchGrain = { value: patina() }
    shader.uniforms.marchOffset = { value: new T.Vector2((room.cx - marches[0].cx)/5, -room.cz/5) }
    shader.vertexShader = 'attribute vec4 climate; varying vec4 vClimate; attribute vec3 road; varying vec3 vRoad;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vClimate = climate; vRoad = road;')
    shader.fragmentShader =
      'uniform highp sampler2DArray marchBed; varying vec3 vRoad; uniform sampler2D marchStone,marchGrain; uniform vec2 marchOffset; varying vec4 vClimate;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 soil = texture2D(map,vMapUv).rgb;
        vec2 continentUv = vMapUv + marchOffset;
        vec3 moss = texture2D(marchGrain,continentUv*.094).rgb;
        vec3 stone = texture2D(marchStone,continentUv*1.14).rgb;
        float value = texture(marchBed,vec3(vRoad.xy/${pixels}.,vRoad.z)).r;
        float trail = value + .2*(moss.g-.5) + .43*(soil.r-.15);
        float outcrop = smoothstep(.024,.18,1.-dot(normalize(vNormal),viewMatrix[1].xyz));
        vec3 dirt = texture2D(map,mat2(.9,-.6,.6,.9)*continentUv*1.35).rgb;
        vec3 field = mix(soil,dirt,smoothstep(.35,.68,moss.r))*vClimate.rgb;
        field *= mix(vec3(2.42,5.63,2.14),vec3(6.52,6.41,4.87),smoothstep(.21,.76,moss.g));
        vec3 grit = mix(vec3(.71,.63,.54), vec3(.51,.68,.44), moss.g);
        vec3 track = mix((soil+.06)*grit, stone*vec3(.94,.82,.68),smoothstep(.59,.84,trail));
        vec3 drift = vec3(.36,.43,.48)*(.55+soil.r+.53*moss.g);
        field = mix(field,drift,vClimate.a);
        field = mix(field,stone*.89,outcrop);
        diffuseColor.rgb = mix(field,track,smoothstep(.22,.65,trail))*(.77+.47*moss.r);
      `)
  }
  return material
}

const climates = palettes.map((palette, index) => {
  const { r, g, b } = new T.Color(palette[3])
  const frost = index === 3 ? 1 : index === 6 ? 0.35 : 0
  return [r, g, b, frost].map(v => Math.round(v*255))
})

// Share the last 55 m of each biome across a border. At a junction all
// adjoining regions contribute, including the diagonally opposite one.
function neighbourhood(room) {
  const cells = {}
  for (let j=-1; j<=1; j++) for (let i=-1; i<=1; i++) {
    const x = room.cx + 2*room.halfWidth*i, z = room.cz + 2*room.halfDepth*j
    const next = marchAt(x,z)
    if (next?.cx === x && next.cz === z) cells[i+3*j] = next
  }
  const own = climates[room.index]
  function paint(out, offset, x, z) {
    const u = room.halfWidth - Math.abs(x), v = room.halfDepth - Math.abs(z)
    if (u >= 55 && v >= 55) {
      out.set(own,offset)
      return
    }
    const a = Math.sign(x), b = 3*Math.sign(z)
    const ew = climates[cells[a]?.index], ns = climates[cells[b]?.index]
    const diagonal = climates[cells[a+b]?.index]
    const tx = 1 - T.MathUtils.smoothstep(u,0,55)
    const tz = 1 - T.MathUtils.smoothstep(v,0,55)
    const wx = ew ? tx : 0, wz = ns ? tz : 0, wd = diagonal ? tx*tz : 0
    const total = 1 + wx + wz + wd
    for (let c=0; c<4; c++)
      out[offset+c] = Math.round((own[c] + (ew || own)[c]*wx +
        (ns || own)[c]*wz + (diagonal || own)[c]*wd)/total)
  }
  return { paint, west:cells[-1], east:cells[1], north:cells[-3], south:cells[3] }
}

// A single rolling bank owns its buffers for the life of the region.
// Positions are local metres, with a one-vertex halo sampled from the
// adjoining province. Surface orientation matches marchHeight's diagonal.
function* terrain(b, room, material, bed, origin) {
  const { paint, west, east, north, south } = neighbourhood(room)
  const { halfWidth:w, halfDepth:d } = room
  const stride = pitch+2, heights = new Float32Array(stride*stride)
  const indices = new Uint16Array(steps*steps*6)
  let k = 0
  for (let j=0; j<steps; j++) for (let i=0; i<steps; i++) {
    const a = j*pitch+i
    indices[k++] = a
    indices[k++] = a+pitch
    indices[k++] = a+1
    indices[k++] = a+1
    indices[k++] = a+pitch
    indices[k++] = a+pitch+1
  }
  const index = new T.BufferAttribute(indices,1), slots = []
  for (let layer=0; layer<width*width; layer++) {
    const g = b.own(new T.BufferGeometry())
    const count = pitch*pitch
    function attribute(name,Type,size,normalized=false) {
      const attr = new T.BufferAttribute(new Type(count*size),size,normalized)
      g.setAttribute(name,attr.setUsage(T.DynamicDrawUsage))
    }
    attribute('position',Float32Array,3)
    attribute('normal',Int16Array,3,true)
    attribute('uv',Float32Array,2)
    attribute('climate',Uint8Array,4,true)
    attribute('road',Uint8Array,3)
    g.setIndex(index)
    const mesh = new T.Mesh(g,material)
    mesh.name = 'march-ground'
    mesh.receiveShadow = true
    mesh.visible = false
    slots.push({mesh,layer,col:-1,row:-1})
    if (!(layer%6)) yield
  }
  function load(slot,col,row) {
    const x0 = col*span-w, z0 = row*span-d
    const nx = min(steps,(w-x0)/5), nz = min(steps,(d-z0)/5)
    for (let j=-1; j<=nz+1; j++) for (let i=-1; i<=nx+1; i++) {
      const x = x0+i*5, z = z0+j*5
      const next = x < -w ? west : x > w ? east : z < -d ? north : z > d ? south : null
      heights[(j+1)*stride+i+1] = next
        ? marchHeight(next,x+room.cx-next.cx,z+room.cz-next.cz)
        : marchHeight(room,max(-w,min(w,x)),max(-d,min(d,z)))
    }
    const g = slot.mesh.geometry
    const {position,normal,uv,climate,road} = g.attributes
    let v = 0
    // Collapse excess triangles on the last row/column onto the boundary.
    // These cells reuse the common index without crossing a province edge.
    for (let j=0; j<=steps; j++) for (let i=0; i<=steps; i++) {
      const u = min(i,nx), t = min(j,nz)
      const h = (t+1)*stride+u+1, x = x0+u*5, z = z0+t*5
      const dx = heights[h-1]-heights[h+1], dz = heights[h-stride]-heights[h+stride]
      const f = 32767/sqrt(dx*dx+dz*dz+100)
      position.setXYZ(v,x,heights[h],z)
      normal.array[v*3] = dx*f
      normal.array[v*3+1] = 10*f
      normal.array[v*3+2] = dz*f
      paint(climate.array,v*4,x,z)
      uv.setXY(v,x/5,-z/5)
      road.setXYZ(v,1+u*5*scale,1+t*5*scale,slot.layer)
      v++
    }
    for (const attr of Object.values(g.attributes)) attr.needsUpdate = true
    g.computeBoundingSphere()
    bed.draw(slot.layer,x0,z0)
    slot.col = col
    slot.row = row
    slot.mesh.visible = true
  }
  let left,right,top,bottom,pending
  function* refresh(hero, startup) {
    const x = max(0,min(2*w,hero.x-room.cx+w)), z = max(0,min(2*d,hero.z-room.cz+d))
    const col0 = max(0,Math.floor((x-340)/span)), row0 = max(0,Math.floor((z-340)/span))
    const col1 = min(Math.ceil(2*w/span)-1,Math.floor((x+340)/span))
    const row1 = min(Math.ceil(2*d/span)-1,Math.floor((z+340)/span))
    if (!pending && col0===left && col1===right && row0===top && row1===bottom) return
    left=col0; right=col1; top=row0; bottom=row1
    pending = false
    for (const {col,row,mesh} of slots)
      mesh.visible = col>=left && col<=right && row>=top && row<=bottom
    let budget = 1
    for (let row=top; row<=bottom; row++) for (let col=left; col<=right; col++) {
      const slot = slots[indexFor(col,row)]
      if (slot.col===col && slot.row===row) continue
      // During ordinary travel fill one new distant tile per frame. A
      // teleport still covers everything inside the camera's reach now.
      const distance = max(col*span-x,x-(col+1)*span,row*span-z,z-(row+1)*span)
      if (!startup && distance>265 && budget--<=0) {
        pending = true
        continue
      }
      load(slot,col,row)
      yield
    }
  }
  yield* refresh(origin ?? {x:room.cx,z:room.cz},true)
  function update(hero) {
    const work = refresh(hero,false)
    while (!work.next().done) { /* immediate view plus one fringe tile */ }
  }
  return { meshes:slots.map(s=>s.mesh), update }
}

// Shared borders have no wall. Closed edges continue into the mountains.
// Along a shipping lane the same edge drops below the waterline instead.
function* escarpment(b, room, stone) {
  for (const sign of signs) for (const side of [true, false]) {
    const edge = frontiers(room).find(e => (side ? e.dx : e.dz) === sign)
    if (edge && !edge.sea) continue
    const end = side ? room.halfDepth : room.halfWidth
    let prev, high, lastShelf
    for (let u = -end; u <= end; u += 5) {
      const x = side ? sign*room.halfWidth : u, z = side ? u : sign*room.halfDepth
      const foot = [x, marchHeight(room, x, z), z]
      const shore = edge && Math.abs(u) <= 235
      const phase = u*0.7 + room.index*1.1 + sign
      const reef = shore && Math.abs(u) > 10
      const shelf = reef ? [x + sign*(3.25 + 2.4*sin(phase) + 0.6*cos(u)),
        .12 + .93*cos(phase*.89) + .38*sin(phase), z] : foot
      const out = shore ? Math.abs(shelf[0]-x) + 4.5 + 2*cos(u*0.23) : 10 + 3*sin(u*0.32)
      const y = shore ? -4 : foot[1] + 8 + 4*cos(u*0.18) + 2*sin(7*u)
      const peak = [x + (side ? sign*out : 0), y, z + (side ? 0 : sign*out)]
      if (prev) {
        if (lastShelf !== prev) b.face('stone', stone, [prev, foot, lastShelf])
        if (shelf !== foot) b.face('stone', stone, [foot, shelf, lastShelf])
        b.face('stone', stone, [lastShelf, shelf, high])
        b.face('stone', stone, [shelf, peak, high])
      }
      lastShelf = shelf
      prev = foot
      high = peak
      if (!shore && u % 25 === 0)
        b.sphere('stone', stone, x + (side ? 37*sign : 0), 0, z + (side ? 0 : 37*sign),
          39, 43 + 22*cos(u*0.11) + 15*sin(u*0.32), 39)
      if (u % 200 === 0) yield
    }
  }
}

// An opaque, shallow-water surface. Two moving samples from the shared
// grain texture perturb its normals without a reflection pass or CPU waves.
function sound(b, side, edge, sky, seconds) {
  const shape = b.own(new T.PlaneGeometry(300,1080,48,128))
  shape.rotateX(-PI/2)
  const water = b.own(new T.MeshStandardMaterial({ color:0x155360, roughness:0.23 }))
  water.customProgramCacheKey = () => sky ? 'march-sea-sky' : 'march-sea'
  water.onBeforeCompile = shader => {
    if (sky) reflectSky(shader, sky)
    shader.uniforms.seconds = seconds
    shader.uniforms.grain = { value: patina() }
    shader.uniforms.shoreSide = { value: side }
    shader.vertexShader = 'uniform float seconds, shoreSide; varying vec3 swell;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec2 st = vec2(150. + shoreSide*position.x, position.z);
        float h = sin(dot(st,vec2(.26,.16))+seconds*1.25)
          + .55*sin(dot(st,vec2(-.18,.34))-seconds*1.68);
        transformed.y += .12*h;
        swell = vec3(st,h);
      `)
    shader.fragmentShader = 'uniform float seconds; uniform sampler2D grain; varying vec3 swell;\n' +
      shader.fragmentShader.replace('#include <normal_fragment_maps>', `
        vec2 chop = texture2D(grain, swell.xy*vec2(.12,.07) + seconds*vec2(.05,.01)).rg-.5;
        vec2 ripples = texture2D(grain, swell.xy*.3 + chop*.1 - seconds*.027).rg-.5;
        vec2 slope = .34*chop + .23*ripples + .04*swell.z;
        normal = normalize(mat3(viewMatrix)*vec3(slope.x,1.,slope.y));
      `).replace('#include <opaque_fragment>', `
        vec3 eye = normalize(vViewPosition);
        float fresnel = pow(1.-clamp(dot(eye,normal),0.,1.),4.);
        vec3 ray = inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        vec3 reflected = ${sky ? 'skyOnWater(ray)' : 'vec3(.12,.23,.31)'};
        outgoingLight = mix(outgoingLight,reflected,.14+.72*fresnel);
        float foam = 1.-smoothstep(1.7,4.1,swell.x + 3.*chop.y - swell.z);
        outgoingLight += vec3(.19,.28,.26)*foam*(.7+ripples.g);
        #include <opaque_fragment>
      `)
  }
  const sea = new T.Mesh(shape,water)
  sea.name = 'march-sea'
  sea.position.set(side*(edge+150),-1.47,0)
  sea.receiveShadow = true
  return sea
}

function quay(b, make, side, edge, sky) {
  const oak = 0x785337
  // The mooring piles sit beyond the navigable edge. The deck leading
  // to the boarding point is only a few centimetres above the road.
  for (let k=0; k<40; k++)
    b.box('wood', k%3 ? oak : 0x926b4c, side*(edge-18.69+k*.625),0.03,0, .6,.22,5.1)
  for (const sign of signs) {
    const z = sign*2.35
    b.box('wood', oak, side*(edge+3),-.28,z, 6,.46,.4)
    b.box('wood', 0x9e7749, side*(edge-6.5),.15,z, 25,.085,.24)
    for (const x of [edge+.8,edge+3.2])
      b.beam('wood',0xb69b77,side*x,.59,z,side*(x+2.4),.59,z,.064)
    for (const x of [edge+.8,edge+3.2,edge+5.6]) {
      b.drum('wood', oak, side*x,-1.55,z, .22,.25,4.7,8)
      b.drum('metal', brass, side*x,.69,z, .24,.24,.14,8)
    }
    b.box('wood', oak, side*(edge+.8),1.66,z, .17,2.4,.17)
    b.drum('glow', 0xffb956, side*(edge+.8),2.65,z, .26,.22,.52,6)
    b.drum('metal', brass, side*(edge+.8),3,z, .05,.42,.3,6)
    b.light(side*(edge+.8),2.65,z,0xffb956,18,2)
  }
  const rig = make(0,0,true)
  b.own({ dispose:rig.dispose })
  riverCutter(rig)
  const ship = rig.finish().group
  ship.name = 'march-cutter'
  ship.position.set(side*(edge+8.3),-1.47,0)
  const seconds = { value:0 }
  const sea = sound(b,side,edge,sky,seconds)
  function update(t) {
    seconds.value = t
    ship.position.y = sea.position.y + 0.1*sin(t*1.25 + 2.16)
    ship.rotation.z = .045*sin(t*1.06)
    ship.rotation.x = .024*cos(t*1.33)
  }
  return { sea, ship, update }
}

function gateMonument(b, arrival, stone, tint) {
  const x = monumentX(arrival)
  b.drum('cobble', stone, arrival, 0.06, 0, 9.5, 9.5, 0.16, 24)
  for (const s of signs) {
    const z = s*14
    b.box('stone', stone, x, 6, z, 1.4, 12, 1)
    for (let i = 0; i <= 5; i++)
      b.box('metal', brass, x, 2.2*i+0.52, z, 1.5, 0.19, 1.12)
    b.box('stone', stone, x, 12.35, z, 2.6, 1.1, 2.3)
    b.drum('metal', brass, x, 13.2, z, 1.21, 0.61, 0.9, 8)
    b.drum('glow', tint, x, 14.37, z, 0.03, 1, 1.89, 8)
    b.light(x - Math.sign(x), 13.9, z, tint, 26, 4)
    b.beam('stone', stone, x, 7, z, x, 11.6, s*9, 1.48, 1.24)
    b.box('stone', stone, x, 11.86, s*10.4, 1.5, 1.28, 7.5)
    b.box('cloth', tint, x, 9.54, s*7.9, 0.08, 3.93, 1.77)
    b.box('metal', brass, x, 9.72, s*7.9, 0.12, 1.04, 1.04, 0, 0, PI/4)
  }
  for (let j = 0; j < 8; j++) {
    const a = j*PI/4
    b.box('metal', brass, arrival + sin(a)*7, 0.16, cos(a)*7, 0.16, 0.05, j%2 ? 2 : 4, a)
  }
  b.beam('metal', brass, x, 12.3, -8, x, 10.77, 0, 0.135)
  b.beam('metal', brass, x, 12.3, 8, x, 10.77, 0, 0.135)
  b.box('glow', tint, x, 10.21, 0, 0.24, 1.32, 1.32, 0, 0, PI/4)
}

// Every spruce uses the same sprays of needles from the existing wilds atlas.
// This keeps the silhouette detailed without duplicating the branch mesh.
function pineCrown(b, pine, frost, capacity) {
  const pos = [], uv = [], index = [], colors = []
  for (let j = 0; j < 38; j++) {
    const a = j*2.39996, t = j/38, h = 2.7 + 6.4*t
    const radius = 2.88*(1.16-t)*(0.91+0.11*cos(j))
    const dx = cos(a), dz = sin(a)
    for (const s of [-1, 1]) {
      const start = pos.length/3, width = s*radius*0.49
      const shade = 0.53 + 0.56*t + frost*0.54
      pos.push(0,h,0, dx*radius,h-radius*0.26,dz*radius,
        dx*radius - dz*width,h-radius*0.51,dz*radius+dx*width, -dz*width,h-radius*0.31,dx*width)
      uv.push(0.516,0.25, 0.984,0.25, 0.984,0.25+s*0.235, 0.516,0.25+s*0.235)
      index.push(start,start+1,start+2,start,start+2,start+3)
      for (let k=0; k<4; k++) colors.push(shade,shade,shade)
    }
  }
  const geo = b.own(new T.BufferGeometry())
  geo.setAttribute('position', new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const map = typeof document === 'undefined' ? null : plants()
  const mat = b.own(new T.MeshLambertMaterial({
    map, side:T.DoubleSide, vertexColors:true, alphaTest:0.31,
    color:new T.Color(pine).lerp(new T.Color(0xffffff), map ? 0.38 + frost*0.6 : 0),
  }))
  const mesh = b.own(new T.InstancedMesh(geo, mat, capacity))
  mesh.frustumCulled = false
  mesh.name = 'march-firs'
  mesh.receiveShadow = true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

// Root short grass in deterministic 20 m cells. A crossing rebuilds just
// the entering row or column of this small rolling bank of instances.
function verge(b, room, bed, frost) {
  const shape = b.own(new T.PlaneGeometry(1,1))
  const uv = shape.attributes.uv
  for (let i=0; i<uv.count; i++) uv.setXY(i, 0.016 + uv.getX(i)*0.468, 0.516 + uv.getY(i)*0.468)
  const map = typeof document === 'undefined' ? null : plants()
  const mat = b.own(new T.MeshLambertMaterial({
    map, side:T.DoubleSide, alphaTest:0.31, color: frost ? 0xbfcbd0 : 0xe9d694,
  }))
  const width = 5, perCell = 72
  const mesh = b.own(new T.InstancedMesh(shape, mat, width*width*perCell))
  mesh.frustumCulled = false
  mesh.name = 'march-grass'
  mesh.receiveShadow = true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const loaded = new Map(), basis = new T.Matrix4(), scale = new T.Vector3()
  let previousX, previousZ
  function update(hero) {
    const x = hero.x-room.cx, z = hero.z-room.cz
    mesh.visible = Math.abs(x) < room.halfWidth+60 && Math.abs(z) < room.halfDepth+60
    if (!mesh.visible) return
    const col = Math.floor(x/20), row = Math.floor(z/20)
    if (col === previousX && row === previousZ) return
    previousX = col
    previousZ = row
    for (let i=col-2; i<=col+2; i++) for (let j=row-2; j<=row+2; j++) {
      const slot = ((i+250)%width + width*((j+250)%width))*perCell
      const key = i*257+j
      if (loaded.get(slot) === key) continue
      loaded.set(slot,key)
      let seed = key*1759 + room.index
      const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
      let used = 0
      for (let n=0; n<12; n++) {
        const a = i*20+rand()*20, c = j*20+rand()*20
        for (let t=0; t<3; t++) {
          const x = a+rand()*2.2, z = c+rand()*2.2
          if (Math.abs(x)>=room.halfWidth || Math.abs(z)>=room.halfDepth) continue
          const worn = bed.at(x,z)
          if (worn > 100) continue
          const h = (0.25+rand()*0.54)*(1-0.65*frost)
          const y = marchHeight(room,x,z)+h*0.34
          scale.set(h*2.6,h,1)
          for (let q=0; q<2; q++) {
            basis.makeRotationY(n*1.31+q*PI/2).scale(scale).setPosition(x,y,z)
            mesh.setMatrixAt(slot+used++,basis)
          }
        }
      }
      // Hide last cell's surplus without changing the order of its neighbours.
      mesh.instanceMatrix.array.fill(0,16*(slot+used),16*(slot+perCell))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, update }
}

// Keep only a local working set of foliage and rock transforms. The 300 m
// square radius covers the far plane, the camera boom and one 20 m step.
function scatter(b, room, surface, palette, frost) {
  const capacity = 256
  const [,stone,,,ridge,pine] = palette
  const firs = pineCrown(b, pine, frost, capacity)
  const stem = b.own(new T.CylinderGeometry(0.12,1.04,1,7))
  const bark = b.own(new T.MeshLambertMaterial({color:0x5b3827}))
  const trunks = b.own(new T.InstancedMesh(stem,bark,capacity))
  trunks.name = 'march-trunks'
  const rock = b.own(new T.IcosahedronGeometry(1,0))
  const granite = b.own(new T.MeshStandardMaterial({
    roughness:0.9, map:surface?.('rock_wall_08') ?? null, normalMap:surface?.('rock_wall_08',true) ?? null,
  }))
  // Reuse the wilds' whole-rock visibility and ground-contact cue.
  // Instance transforms live in the room, lighting uniforms in the world.
  const focus = new T.Vector3(), eye = new T.Vector3(), chest = new T.Vector3()
  const hunt = new T.Vector4(0,0,0,0)
  granite.onBeforeCompile = shader => {
    shader.uniforms.contactFocus = { value:focus }
    shader.vertexShader = 'attribute float instanceCover; varying float keepRock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        keepRock = instanceCover;
        if (keepRock <= 0.) { gl_Position = vec4(0.,0.,2.,1.); return; }
      `)
    shader.fragmentShader = 'varying float keepRock; uniform vec3 contactFocus;\n' + contactFooting +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        #ifndef OPAQUE
          vec3 fromChest = cameraPosition - contactFocus - vViewPosition * mat3(viewMatrix);
          diffuseColor.a = footing(keepRock,fromChest);
        #endif
        #include <opaque_fragment>
      `)
  }
  const rocks = b.own(new T.InstancedMesh(rock,granite,capacity))
  rocks.setColorAt(0,new T.Color(ridge))
  rocks.name = 'march-rocks'
  for (const mesh of [rocks,trunks]) {
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  const cover = instanceCover(rocks,undefined,[],true)
  const fade = b.own(rocks.children[0])
  b.own(fade.geometry)
  b.own(fade.material).color.setHex(ridge)
  const roots = new Map(), stems = [], live = []
  const matrix = new T.Matrix4(), color = new T.Color()
  let previousX, previousZ, nearby = []
  function refresh(col,row) {
    previousX = col
    previousZ = row
    const features = marchFeatures(room,col*20+10,row*20+10,300)
    const keep = new Set(features.trees)
    for (const tree of roots.keys()) if (!keep.has(tree)) roots.delete(tree)
    nearby = features.trees.map(tree => {
      if (roots.has(tree)) return roots.get(tree)
      const {x,z,r} = tree
      const y = marchHeight(room,x,z), size = 2.5*r
      const root = {x:room.cx+x, y, z:room.cz+z, size,
        trunk:new T.Matrix4().makeScale(r,9.35*size,r).setPosition(x,y+4*size,z),
        stump:new T.Matrix4().makeScale(r,0.84,r).setPosition(x,y+0.15,z),
        matrix:new T.Matrix4().makeRotationY(x+z).scale(new T.Vector3(size,size,size)).setPosition(x,y,z)}
      roots.set(tree,root)
      return root
    })
    let n=0
    for (const {x,z,r} of features.rocks) {
      const y = marchHeight(room,x,z)
      rocks.setMatrixAt(n,matrix.makeScale(r*1.16,r*(1.13+.45*sin(x)),r*1.08).setPosition(x,y+.13*r,z))
      rocks.setColorAt(n++,color.setHex(ridge))
      rocks.setMatrixAt(n,matrix.makeScale(r*.69,r*.6,r*.76).setPosition(x+.55*r,y,z))
      rocks.setColorAt(n++,color.setHex(stone))
    }
    rocks.count = n
    rocks.instanceMatrix.needsUpdate = true
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true
  }
  function update(hero,camera) {
    const col = Math.floor((hero.x-room.cx)/20), row = Math.floor((hero.z-room.cz)/20)
    if (col!==previousX || row!==previousZ) refresh(col,row)
    const ground = marchAt(hero.x,hero.z) ?? room
    focus.set(hero.x,marchHeight(ground,hero.x-ground.cx,hero.z-ground.cz)+1.08,hero.z)
    if (camera) {
      eye.set(camera.position.x-room.cx,camera.position.y,camera.position.z-room.cz)
      chest.set(focus.x-room.cx,focus.y,focus.z-room.cz)
      cover(eye,chest,hunt)
    }
    const limit = ((camera?.far ?? 235)+28)**2
    let n=0, count=0, changed=false, moved=false
    for (const root of nearby) {
      const {x,y,z,size} = root
      if ((focus.x-x)**2+(focus.z-z)**2>limit) continue
      const clear = !camera || treeVisibility(camera.position,focus,x,y,z,size,true)>=0.5
      const trunk = clear ? root.trunk : root.stump
      if (stems[count]!==trunk) {
        trunks.setMatrixAt(count,trunk)
        stems[count]=trunk
        moved=true
      }
      count++
      if (!clear) continue
      if (live[n]!==root) {
        firs.setMatrixAt(n,root.matrix)
        live[n]=root
        changed=true
      }
      n++
    }
    trunks.count = count
    if (moved) trunks.instanceMatrix.needsUpdate=true
    firs.count = n
    if (changed) firs.instanceMatrix.needsUpdate=true
  }
  return { meshes:[firs,trunks,rocks], update }
}

// Dress only the four end walls seen along each village approach. The
// lancets and heraldry use the existing batches and share triangle templates.
function approachWall(b, lot, sign, tint, stone, crest) {
  const { x, z, width, depth, storeys, style } = lot
  const tower = style === 'tower', h = storeys * (tower ? 4.3 : 3.08) + 0.62
  const oak = 0x633f32, ink = 0x271e27
  const at = offset => x + sign * (width / 2 + offset)
  // Convex outlines on the wall, measured across and up from its centre.
  function panel(type, color, offset, points) {
    const corners = points.map(([u, y]) => [at(offset), y, z + u])
    for (let i = 2; i < corners.length; i++)
      b.face(type, color, [corners[0], corners[i-1], corners[i]])
  }
  const top = tower ? 9.4 : h - 0.37
  const length = tower ? 6.7 : storeys === 2 ? 3.7 : 2.32
  const y = top - length * 0.45
  b.box('metal', brass, at(0.32), top, z, 0.16, 0.13, 2.14)
  panel('cloth', tint, 0.29, [[-0.8,top], [0.8,top], [0.8,top-length+0.58],
    [0,top-length], [-0.8,top-length+0.58]])
  panel('cloth', ink, 0.31, [[0,y+0.81], [0.59,y], [0,y-0.81], [-0.59,y]])
  // One, two or three gilt lozenges identify the stop from either end.
  for (let i = 0; i <= crest; i++) {
    const v = y + (i - crest/2) * 0.38, r = 0.4 / (crest+1)
    panel('metal', 0xffdb94, 0.33, [[0,v+r], [r,v], [0,v-r], [-r,v]])
  }
  if (!tower) {
    b.box('wood', oak, at(0.19), h+0.86, z, 0.19, 1.94, 0.23)
    if (storeys > 1) b.box('wood', oak, at(0.17), 3.44, z, 0.21, 0.24, depth)
  }
  for (const s of signs) {
    const u = depth * s * 0.26
    if (tower) {
      b.box('stone', stone, at(0.12), h/2, z+s*(depth/2-0.45), 0.43, h-1.6, 0.68)
    } else {
      b.beam('wood', oak, at(0.18), h, z+s*depth*0.26, at(0.18), h+1.79, z, 0.18)
      b.box('wood', oak, at(0.16), h/2, z+s*1.23, 0.21, h, 0.22)
    }
    for (let i = 0; i < storeys; i++) {
      const base = tower ? 1.7 + i*4.08 : 1.37 + i*3.08
      const r = tower ? 0.29 : 0.5, rise = tower ? 2.03 : 1.39
      function arch(offset, inset, type, color) {
        const w = r - inset, sill = base + inset, archY = base + rise - inset
        panel(type, color, offset, [[u-w,sill], [u+w,sill], [u+w,archY],
          [u,archY+0.46], [u-w,archY]])
      }
      arch(0.19, 0, 'dark', ink)
      arch(0.216, 0.12, 'glow', tower ? 0xe58941 : 0xffb95b)
      b.box('stone', stone, at(0.21), base, z+u, 0.36, 0.16, 2*r+0.37)
      if (!tower) panel('metal', ink, 0.239, [[u-0.05,base],[u+0.05,base],
        [u+0.05,base+rise+0.42],[u-0.05,base+rise+0.42]])
    }
  }
}

export function* marchArt(make, room, surface, sky, origin) {
  const b = make(room.cx, room.cz, true)
  const plan = marchPlan(room)
  const palette = palettes[room.index]
  const [, stone,, grass, ridge] = palette
  const frost = climates[room.index][3]/255
  const court = practiceSite(room)
  const bed = roadBed(b, plan, room, court)
  const ground = fieldMaterial(b, surface, grass, bed, room)
  const tiles = yield* terrain(b, room, ground, bed, origin)
  yield* escarpment(b, room, ridge)
  const docks = []
  for (const edge of frontiers(room)) if (edge.sea) {
    docks.push(quay(b,make,edge.dx,room.halfWidth,sky))
    yield
  }
  for (const gate of plan.gates) {
    gateMonument(b, gate.x, stone, room.tint)
    yield
  }
  practiceInlay(b, court)
  yield
  for (const [j, lot] of plan.buildings.entries()) {
    roofline(b, lot, palette, room.tint, j)
    const stop = plan.villages.findIndex(v => Math.abs(v.x - lot.x) === 34 && Math.abs(v.z - lot.z) < 64)
    if (stop >= 0)
      approachWall(b, lot, Math.sign(lot.x - plan.villages[stop].x), room.tint, stone, stop)
    if (!(j%2)) yield
  }
  for (const v of [...plan.villages,...plan.outposts]) {
    market(b,v.x+(v.stallX ?? 0),room.tint,v.z-7)
    yield
  }
  for (const {x,z} of [...plan.camps,...plan.hunts]) {
    for (let j = 0; j < 16; j++) {
      const a = j*PI/8
      b.box('stone', stone, x + 10*sin(a), 0.11, z + 10*cos(a), 3.65, 0.12, 0.64, a)
      if (!(j%4)) b.box('metal', brass, x + 9.4*sin(a), 0.137, z + 9.4*cos(a), 0.7, 0.11, 0.7, PI/4)
    }
  }
  yield
  const marks = yield* waymarks(b,make,room,stone)
  const scenery = scatter(b, room, surface, palette, frost)
  const turf = verge(b, room, bed, frost)
  const first = origin ?? {x:room.cx,z:room.cz}
  marks.update(first)
  scenery.update(first)
  yield
  turf.update(first)
  yield
  const forks = forkArt(b, make, room)
  forks.update(first)
  yield
  const data = b.finish()
  data.group.add(...forks.meshes)
  data.group.add(...tiles.meshes,...scenery.meshes,turf.mesh)
  if (marks.groups.length) data.group.add(...marks.groups)
  for (const dock of docks) data.group.add(dock.sea, dock.ship)
  function update(t, hero, camera) {
    if (!hero) return
    tiles.update(hero)
    forks.update(hero)
    marks.update(hero)
    scenery.update(hero, camera)
    turf.update(hero)
    for (const dock of docks) dock.update(t)
  }
  return { ...data, update, dispose:b.dispose }
}
