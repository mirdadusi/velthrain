import { t } from '../i18n/index.js'
import { practiceSite } from '../world/practice-sites.js'
import { frontiers, marches, marchAt, marchFeatures, marchHeight, marchPlan } from '../world/marches.js'
import { marchGates, roadSign, marchShop } from '../world/march-gates.js'
import { band, route } from './boroughs.js'
import { roadPatrols } from '../world/road-patrols.js'
import { regionalSite } from '../core/regional-hunts.js'
import { regionalWalk } from './regional-guide.js'
import { discoveryPoints, discoveryRoutes } from './discoveries.js'

const markers = new Map()
export function marchPoints(room) {
  if (!markers.has(room)) {
    const plan = marchPlan(room)
    const points = [
      ...[0,1].map(side => ({ ...marchGates[room.index * 2 + side][1], kind: 'door', accent: '#a4e2cb' })),
      ...plan.villages.map(v => ({ ...v, x: room.cx + v.x, z:room.cz + v.z, action: 'shop', kind: 'village', accent: '#ffd084' })),
      ...plan.camps.map(c => ({ ...c, x: room.cx + c.x, z:room.cz + c.z, kind: 'seal', accent: '#ff986c' })),
    ]
    markers.set(room, points.map(p => ({ ...p, range: 1.5, label: [0,-1.7], labelSize: 0.022 })))
  }
  return markers.get(room)
}

// Keep a named guide separate from the numbered gate, village and hunt routes.
// Radar, the two map scales and the walking worker share its world coordinates.
const arenas = new Map()
export function practicePoint(room) {
  if (!arenas.has(room)) {
    const site = practiceSite(room)
    arenas.set(room, {
      x: room.cx + site.x, z: room.cz + site.z, radius: site.radius, name: site.name,
      kind: 'practice', accent: site.color, range: 1.5, label: [0, 1.7], labelSize: 0.022,
    })
  }
  return arenas.get(room)
}

const frontier = new Map()
export function outerPoints(room) {
  if (!frontier.has(room)) {
    const {outposts,hunts} = marchPlan(room)
    frontier.set(room,[...outposts,...hunts].map(p=>({
      ...p, x:room.cx+p.x, z:room.cz+p.z, range:1.5, label:[0,-1.7], labelSize:0.022,
      ...(p.stock !== undefined ? {action:'shop',kind:'village',accent:'#ffd084'} :
        {kind:'seal',accent:'#ff986c',small:true}),
    })))
  }
  return frontier.get(room)
}

const crossings = new Map()
export function borderPoints(room) {
  if (!crossings.has(room)) {
    crossings.set(room, frontiers(room).map(edge => {
      const x = room.cx + edge.x, z = room.cz + edge.z
      // The map marks the boundary. The walking guide stops well beyond
      // it, while at sea the player has to choose to board at the pier.
      const distance = edge.sea ? 0 : 16
      const name = edge.to.land
      return { x, z, kind:'door', name, accent:edge.sea ? '#82dede' : '#f2ce85',
        label:[0,edge.dz > 0 ? 2 : -2], labelSize:0.022,
        goal:{ name, x:x+distance*edge.dx, z:z+distance*edge.dz, range:1.5, action:edge.action } }
    }))
  }
  return crossings.get(room)
}

export function marchGoal(p, id, w) {
  const room = marchAt(p.x, p.z)
  if (room && id === 'practice') return practicePoint(room)
  if (room && /^discovery[0-3]$/.test(id)) return discoveryPoints(room)[Number(id.at(-1))]
  if (room && id === 'regional') return regionalPoint(room, w)
  if (room && /^patrol\d+$/.test(id)) {
    const point = roadPatrols(room)[Number(id.slice(6))]
    if (point) return { ...point, range: 12 }
  }
  if (room && /^outer\d+$/.test(id)) return outerPoints(room)[Number(id.slice(5))]
  if (room && /^border\d+$/.test(id)) return borderPoints(room)[Number(id.slice(6))]?.goal
  if (room && /^march\d+$/.test(id)) return marchPoints(room)[Number(id.slice(5))]
}

export function byRoad(room) {
  const [road] = marchPlan(room).roads
  let distance = 0
  for (let i=1; i<road.length; i++)
    distance += Math.hypot(road[i].x - road[i-1].x, road[i].z - road[i-1].z)
  return t('map.byRoad', { distance: Math.round(distance) })
}

// Stop on the approach. Standing on a home can prevent the encounter
// appearing for everyone, including players who arrived before opening.
export function regionalPoint(room, w) {
  const site = regionalSite(room, w)
  if (site) return { ...site, range: 16, kind: 'boss', name: t('world.regionalHunt'),
    regionalGuide: room.index, regionalFork: w?.regionalFork === room.index ? room.index : null,
    accent: '#99deed', label: [0, -1.7] }
}

function patrolRoutes(p, room, province) {
  const routes = roadPatrols(room).map((mark, i) => {
    if (mark.outer !== province) return ''
    const distance = Math.round(Math.hypot(p.x - mark.x, p.z - mark.z))
    const levels = t('map.level') + ' ' + mark.minLevel + '–' + (mark.minLevel + 1)
    return route({ ...mark, accent: '#ff95b8' }, 'patrol' + i, null, levels + ' · ' + distance + ' m', p.combat > 0)
  })
  return '<details class="patrolRoutes"><summary>' + t('world.roadPatrols') + '</summary>' +
    '<small>' + t('world.patrolRule') + '</small>' + routes.join('') + '</details>'
}

export function marchRoutes(p, room, province = false, w) {
  const gate = roadSign(p)
  const arena = practicePoint(room)
  const metres = Math.hypot(p.x - arena.x, p.z - arena.z)
  const inside = metres <= arena.radius
  const practice = route(arena, 'practice', inside && 'arena',
    inside ? t('map.practiceMenu') : t('map.practiceArena', { distance: Math.round(metres) }), !inside && p.combat > 0)
  const site = regionalPoint(room, w)
  const encounters = (site && w ? regionalWalk(w, p, room, site) : '') + patrolRoutes(p, room, province)
  const list = marchPoints(room).map((mark, i) => {
    const distance = Math.hypot(p.x - mark.x, p.z - mark.z)
    const shop = mark.kind === 'village' && distance <= 5 && marchShop(p) >= 0
    const here = shop || (gate && gate.action === mark.action)
    const caption = here ? t(shop ? 'world.villageMarket' : 'world.enter') :
      (mark.minLevel ? band(mark) + ' · ' : '') + Math.round(distance) + ' m'
    const title = ({0:'roadTitle', 2:'hamlets', 5:'fields'})[i]
    return (title ? '<h3>' + t('map.' + title) + '</h3>' : '') +
      route(mark, 'march' + i, here && mark.action, caption, p.combat > 0)
  })
  const borders = borderPoints(room).map((mark,i) => {
    const edge = frontiers(room)[i]
    const here = edge.sea && gate?.action === edge.action
    const distance = Math.round(Math.hypot(p.x-mark.x,p.z-mark.z))
    const caption = here ? t('map.board') : t(edge.sea ? 'map.ship' : 'map.foot') + ' · ' + distance + ' m'
    return route({...mark,name:mark.name+' · '+edge.name},'border'+i,here && edge.action,caption,p.combat > 0)
  })
  list.splice(2,0,'<h3>' + t('map.frontiers') + '</h3>',...borders)
  const core = '<p>' + byRoad(room) + '<br><small>' + t('map.straight') + ' · ' + t('map.marchLength') + '</small></p>' + list.join('')
  if (room.island) return practice + encounters + core
  const points = outerPoints(room)
  const distance = mark => Math.hypot(p.x-mark.x,p.z-mark.z)
  const heading = '<h3>' + t('map.outposts') + '</h3>'
  const nearby = marchPlan(room).outposts.map((_,i)=>i).sort((a,b)=>distance(points[a])-distance(points[b]))
  const outer = nearby.map(i=>{
    const v = points[i]
    const shop = distance(v)<=5 && marchShop(p)>=0
    const caption = shop ? t('world.villageMarket') : Math.round(distance(v)) + ' m'
    const fields = points.map((c,j) => c.outpost===i ?
      route(c,'outer'+j,null,band(c)+' · '+Math.round(distance(c))+' m',p.combat>0) : '').join('')
    return route(v,'outer'+i,shop && 'shop',caption,p.combat>0) +
      '<details class="huntGroup" name="hunts" data-post="'+i+'"><summary>'+t('map.nearbyHunts',{name:v.name})+'</summary>'+fields+'</details>'
  }).join('')
  const region = '<p>'+t('map.regionSize')+'</p>'+heading+outer
  return practice + encounters + discoveryRoutes(p,room) + (province ? region+core : core+region)
}

// Reuse two canvases across all ten regions. A 128 m detail tile has 4 px
// per metre, so the radar never has to enlarge a crop from the full chart.
let plate, detail
function paint(room, big, x, z, canvas = document.createElement('canvas'), province = false) {
  const w = province ? room.halfWidth*2 : big ? 1600 : 128
  const h = province ? room.halfDepth*2 : big ? 1080 : 128
  const factor = province ? 0.16 : big ? 0.6 : 4
  const spacing = province ? 40 : big ? 10 : 4
  const left = x - w/2, top = z - h/2
  canvas.width = w * factor
  canvas.height = h * factor
  const c = canvas.getContext('2d')
  c.scale(factor,factor)
  c.translate(-left,-top)
  for (const other of big ? [room] : marches) {
    const dx = other.cx - room.cx, dz = other.cz - room.cz
    if (Math.abs(dx-x) >= other.halfWidth+w/2 || Math.abs(dz-z) >= other.halfDepth+h/2) continue
    c.save()
    c.translate(dx,dz)
    paintRegion(c,other,big,left-dx,top-dz,w,h,spacing)
    c.restore()
  }
  return { room, canvas, x, z, left, top, w, h, province }
}

function paintRegion(c, room, big, left, top, w, h, spacing) {
  const plan = marchPlan(room)
  const x = left+w/2, z = top+h/2
  const province = w>1600
  const nearby = province ? plan : marchFeatures(room,x,z,w/2+12)
  const relief = document.createElement('canvas')
  relief.width = w/spacing + 1
  relief.height = h/spacing + 1
  const r = relief.getContext('2d')
  const pixels = r.createImageData(relief.width, relief.height)
  const slope = new Float32Array(relief.width)
  let n = 0
  for (let j = 0; j < relief.height; j++) {
    let last = 0
    for (let i = 0; i < relief.width; i++) {
      const y = marchHeight(room, i*spacing+left, j*spacing+top)
      const lit = ((i ? y - last : 0) + (j ? y - slope[i] : 0))*50/spacing
      const color = 59 + y * 1.25 + lit
      pixels.data[n++] = color + y
      pixels.data[n++] = color + 12
      pixels.data[n++] = color + 5
      pixels.data[n++] = 255
      slope[i] = last = y
    }
  }
  r.putImageData(pixels,0,0)
  c.beginPath()
  c.rect(-room.halfWidth,-room.halfDepth,room.halfWidth*2,room.halfDepth*2)
  c.clip()
  c.drawImage(relief,left,top,w,h)
  c.fillStyle = room.color + '21'
  c.fillRect(left,top,w,h)
  c.lineJoin = c.lineCap = 'round'
  for (const [i, road] of plan.roads.entries()) {
    c.beginPath()
    for (const p of road) c.lineTo(p.x,p.z)
    c.lineWidth = province ? 22 : i ? 6 : 13
    c.strokeStyle = '#352e2488'
    c.stroke()
    c.lineWidth = province ? 11 : i ? 3 : 8
    c.strokeStyle = i ? '#c1ab84' : '#f1ca85'
    c.stroke()
  }
  for (const p of nearby.trees) {
    if (!big && (Math.abs(p.x-x) > 68 || Math.abs(p.z-z) > 68)) continue
    c.fillStyle = '#18372c'
    c.beginPath()
    c.arc(p.x,p.z,province ? 10 : big ? 4 : p.r*2.7,0,Math.PI*2)
    c.fill()
  }
  c.fillStyle = '#273032'
  for (const p of nearby.rocks) c.fillRect(p.x-p.r,p.z-p.r,2*p.r,2*p.r)
  for (const p of nearby.buildings) {
    c.fillStyle = '#352627'
    c.fillRect(p.x-p.width/2,p.z-p.depth/2,p.width,p.depth)
    c.fillStyle = '#e2ab6a'
    c.fillRect(p.x-p.width/2,p.z-p.depth/2,p.width,p.depth/2)
  }
  if (!big) {
    c.fillStyle = room.color
    for (const p of [...plan.villages,...plan.outposts]) c.fillRect(p.x+(p.stallX??0)-3,p.z-8.5,6,3)
  }
}
export function marchChart(ctx, room, mid, unit, big, x, z, province = false) {
  if (big) {
    if (plate?.room !== room || plate.province !== province) plate = paint(room,true,0,0,plate?.canvas,province)
  } else if (detail?.room !== room || Math.abs(x-detail.x) > 31 || Math.abs(z-detail.z) > 31) {
    detail = paint(room,false,Math.round(x),Math.round(z),detail?.canvas)
  }
  const tile = big ? plate : detail
  ctx.drawImage(tile.canvas,mid+(tile.left-x)*unit,mid+(tile.top-z)*unit,tile.w*unit,tile.h*unit)
}
