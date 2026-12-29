import { marches, marchPlan, frontiers } from '../../world/marches.js'
import { inkMark } from './ink-marks.js'

// The mainland uses one metre scale across all nine borders. Island
// insets magnify small ports without implying a walk across open water.
export const width = 1200, height = 802
const mainlandScale = 75/2048
export const insetZoom = 4
const vale = marches[0]
const islands = { eirn: [155,277], othrys: [1038,649] }
const labels = {
  norrveil: [426,96], lethra: [704,100], eirn: [143,136],
  vale: [446,291], avara: [718,305], mireth: [995,267],
  selka: [162,659], orsava: [437,664], dhoram: [714,663], othrys: [1040,747],
}

export const sheets = Object.fromEntries(marches.map(room => {
  const { key, cx, cz } = room
  const scale = room.island ? mainlandScale*insetZoom : mainlandScale
  const centre = islands[key] ?? [442.5 + (cx - vale.cx)*scale,380 + (cz - vale.cz)*scale]
  function project(p) { return [centre[0] + p.x * scale,centre[1] + p.z * scale] }
  // Keep the side list, marker positions and drawing order on one index.
  // Survey lazily, without touching collision data or the full forest.
  let sites
  return [key, { room, centre, label:labels[key], project,
    get sites() {
      if (!sites) {
        const plan = marchPlan(room)
        sites = ['gates','villages','camps','outposts','hunts'].flatMap(kind =>
          plan[kind].map(place => ({ kind, place, point:project(place) })))
      }
      return sites
    },
    get stops() { return this.sites.map(site => site.point) },
  }]
}))
// Join the actual highway and extensions on both sides. A ship follows
// the channel marked between the ports. Only sea bends live on paper.
function dock(from,to) {
  const { project, room } = sheets[from]
  return project(frontiers(room).find(edge => edge.sea && edge.to.key === to))
}
function sailing(from,to,bends) {
  let points = [dock(from,to), ...bends, dock(to,from)]
  // Cut corners twice, retaining the exact dock at either end.
  for (let pass=0; pass<2; pass++) {
    const curved = [points[0]]
    for (let i=1; i<points.length; i++) {
      const [x,y] = points[i-1], [u,v] = points[i]
      curved.push([(3*x+u)/4,(3*y+v)/4],[(x+3*u)/4,(y+3*v)/4])
    }
    points = [...curved,points.at(-1)]
  }
  return points.slice(1,-1)
}
const channels = {
  'vale-eirn': sailing('vale','eirn',[[298,372],[287,349],[281,327],[291,299],[288,282]]),
  'eirn-selka': sailing('eirn','selka',[[23,308],[29,356],[56,405],[38,458],[41,493],[57,529]]),
  'mireth-othrys': sailing('mireth','othrys',[[1106,345],[1159,402],[1134,494],[1026,493],[940,518],[860,566],[882,638]]),
}
function approach(room, edge) {
  const { roads:[highway], villages, extensions } = marchPlan(room)
  const road = extensions[frontiers(room).indexOf(edge)]
  const a = highway.indexOf(villages[1]), b = highway.indexOf(road[0])
  const link = a < b ? highway.slice(a,b) : highway.slice(b+1,a+1).reverse()
  return link.concat(road).map(sheets[room.key].project)
}

export const passages = {}
for (const room of marches) {
  for (const edge of frontiers(room)) {
    const { id, to } = edge
    if (Object.hasOwn(passages,id)) continue
    const reverse = frontiers(to).find(e => e.id === id)
    // Keep surveys lazy until a map is opened. Reuse the projected roads.
    let path
    Object.defineProperty(passages,id,{ enumerable:true, get() {
      return path ??= [...approach(room,edge), ...(channels[id] ?? []), ...approach(to,reverse).reverse()]
    } })
  }
}

// The coastal outlines and mountain strokes are original decorative ink.
// The actual traversable territory comes from the survey above.
function sequence(seed) {
  return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296)
}

function erode(points, seed) {
  const rand = sequence(seed), coast = []
  function inlet([x,y], [u,v]) {
    const dx = u-x, dy = v-y, length = Math.hypot(dx,dy)
    if (length <= 7) {
      coast.push([x,y])
      return
    }
    const offset = (rand()-0.5) * 0.48
    const mid = [(x+u)/2 - dy*offset,(y+v)/2 + dx*offset]
    inlet([x,y], mid)
    inlet(mid,[u,v])
  }
  points.forEach((point,i) => inlet(points.at(i-1),point))
  return coast
}

export const coastlines = {
  mainland: erode([
    dock('vale','eirn'),[311,350],[320,318],[303,283],[320,271],[301,230],[306,199],
    [287,172],[305,146],[285,116],[325,97],[316,58],[349,74],[377,48],[392,113],
    [415,75],[451,88],[467,34],[488,74],[513,55],[542,115],[551,84],[599,105],
    [612,62],[653,96],[694,45],[750,64],[754,97],[812,126],[800,153],[846,171],
    [805,190],[822,229],[806,258],[836,290],[860,257],[909,270],[946,242],
    [981,282],[1026,267],[1033,294],[1086,323],[1048,346],dock('mireth','othrys'),[1070,409],
    [1049,447],[1091,471],[1047,482],[1001,461],[973,479],[943,459],[917,488],
    [904,456],[865,481],[875,517],[838,493],[821,522],[813,557],[840,595],
    [802,628],[806,674],[758,718],[684,682],[651,700],[639,649],[583,635],
    [568,667],[529,668],[516,712],[478,697],[451,745],[435,703],[392,717],
    [348,676],[304,631],[285,672],[254,659],[230,688],[185,652],[163,683],
    [136,632],[89,658],[100,602],[53,581],dock('selka','eirn'),[88,520],[84,480],[118,461],
    [158,467],[188,430],[217,461],[239,438],[256,462],[302,434],[321,408],
  ], 83),
  eirn: erode([
    dock('eirn','selka'),[56,243],[42,210],[88,186],[118,134],[132,165],[145,145],[152,185],
    [216,177],[239,198],[269,233],dock('eirn','vale'),[285,308],[251,321],[250,366],
    [218,351],[165,385],[144,363],[119,392],[106,356],[76,354],[49,317],
  ], 333),
  othrys: erode([
    dock('othrys','mireth'),[911,621],[944,606],[940,574],[984,554],[1004,515],[1046,540],
    [1088,529],[1111,556],[1141,563],[1178,619],[1166,655],[1170,693],[1140,730],
    [1121,759],[1067,740],[1015,758],[974,730],[945,748],[932,682],[892,670],
  ], 288),
}

function line(c, points, close = false) {
  c.beginPath()
  for (const [x,y] of points) c.lineTo(x,y)
  if (close) c.closePath()
}
function outline(c, color, size) {
  c.strokeStyle = color
  c.lineWidth = size
  c.stroke()
}
function wash(c, color, x,y,rx,ry) {
  c.save()
  c.translate(x,y)
  c.scale(rx,ry)
  const gradient = c.createRadialGradient(0,0,0.12,0,0,1)
  gradient.addColorStop(0,color)
  gradient.addColorStop(1,color.slice(0,7) + '00')
  c.fillStyle = gradient
  c.fillRect(-1,-1,2,2)
  c.restore()
}
const basemap = new WeakMap()

export function paintWorld(canvas, lit, detail = false) {
  let paper = basemap.get(canvas)
  if (!paper) {
    paper = document.createElement('canvas')
    paper.width = width
    paper.height = height
    const base = paper.getContext('2d')
    base.lineJoin = base.lineCap = 'round'
    geography(base)
    roads(base)
    basemap.set(canvas,paper)
  }
  const c = canvas.getContext('2d')
  c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
  c.lineJoin = c.lineCap = 'round'
  c.drawImage(paper,0,0)
  routes(c, lit, detail)
  ruler(c)
  c.strokeStyle = '#dfc28299'
  c.lineWidth = 1.5
  c.strokeRect(7,7,width-14,height-14)
  c.strokeRect(11,11,width-22,height-22)
}
function ruler(c) {
  c.save()
  c.translate(33,754)
  const km = 1000*mainlandScale
  c.font = 'bold 16px Georgia,serif'
  c.fillStyle = '#f9dda9'
  c.fillText('0',-3,-8)
  c.fillText('5 km',5*km-20,-8)
  c.fillRect(0,0,5*km,6)
  c.fillStyle = '#172831'
  for (const i of [1,3]) c.fillRect(i*km,1,km,4)
  c.restore()
}
const sea = '#183c49'
const ridges = [
  // The ridges share the same daylight from the upper left.
  [[323,157],[365,127],[401,154],[451,121],[494,149],[526,116]],
  [[541,80],[590,154],[651,127],[713,155],[755,122],[807,179]],
  [[513,146],[534,218],[510,261],[533,286]],
  [[345,291],[382,312],[410,284],[461,290]],
  [[840,336],[822,273],[798,274],[756,319],[715,294]],
  [[293,520],[308,474],[358,434],[397,452],[470,451],[498,494]],
  [[538,586],[542,507],[589,464],[650,476],[702,465],[727,439],[783,461]],
  [[802,573],[786,598],[744,652],[648,622],[627,652]],
  [[64,256],[116,187],[165,203]],
  [[926,647],[972,622],[1007,565],[1073,594],[1124,579],[1155,618]],
  [[966,735],[1018,685],[1095,720],[1134,691]],
]
const rivers = [
  // Headwaters, confluences and broad mouths, drawn under roads.
  'M463 136 C389 171 486 204 445 243 S509 252 462 310 Q418 364 381 338 T305 344',
  'M376 224 Q354 240 404 237 T453 258',
  'M414 285 Q434 322 406 341',
  'M685 125 Q712 188 689 224 C655 274 734 266 761 308 S788 347 823 349 S858 270 931 288 S971 287 992 264',
  'M631 279 Q635 309 675 287 T731 280',
  'M791 398 Q773 363 832 347',
  'M994 308 Q965 369 993 404 T972 494',
  'M936 326 Q893 365 960 388 T996 434',
  'M775 584 Q723 583 717 545 T659 504 Q567 466 598 404 T551 364 Q516 385 478 413 T443 465 Q443 495 391 517 Q327 524 286 507 T222 529 Q214 549 179 560 T83 625',
  'M219 534 Q192 520 161 540 T72 511',
  'M214 542 Q213 583 165 594 T143 652',
  'M197 557 Q209 588 218 589 T223 703',
  'M141 545 Q107 564 87 543',
  'M110 222 Q158 238 162 288 T120 393',
  'M1081 597 Q1054 618 1080 642 T1111 715 Q1094 759 1100 767',
]

// Vary the mountain profiles and hatching along each chain. Scatter several
// small foothills round a tall peak without obscuring connecting roads.
function peak(c, x,y,size, snow, rand) {
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  const tip = (rand()-0.5)*0.45
  line(c,[[-1,0],[-0.52,-0.5],[-0.32,-0.54],[tip,-1],[0.46,-0.47],[0.57,-0.41],[1,0]])
  c.fillStyle = snow ? '#c1caca' : '#b4a57b'
  c.fill()
  outline(c,'#373630',0.065)
  line(c,[[tip,-1],[0.46,-0.47],[0.57,-0.41],[1,0],[0.65,-0.12],[0.73,0],
    [0.25,-0.24],[0.36,-0.01],[0,-0.23],[tip+0.12,-0.56]])
  c.fillStyle = snow ? '#53636a' : '#524932'
  c.fill()
  line(c,[[-0.32,-0.54],[tip,-1],[0.39,-0.56],[0.16,-0.66],[0.21,-0.48],[tip,-0.73],[-0.24,-0.47]])
  c.fillStyle = snow ? '#fcf2d9' : '#dcc185'
  c.fill()
  c.beginPath()
  for (let j=0;j<4;j++) {
    c.moveTo(-0.15-j*0.1,-0.56+j*0.13)
    c.lineTo(-0.24-j*0.16,-0.29+j*0.095)
  }
  outline(c,'#3f351caa',0.032)
  c.restore()
}

function mountains(c, rand) {
  const crests = []
  for (const spine of ridges) {
    line(c,spine)
    outline(c,'#392b232e',39)
    for (let i=1;i<spine.length;i++) {
      const [x,y] = spine[i-1], [u,v] = spine[i]
      const count = Math.ceil(Math.hypot(u-x,v-y)/16)
      for (let j=0;j<count;j++) {
        const a = x+(u-x)*j/count, b = y+(v-y)*j/count
        crests.push([a,b+15*rand(),17+15*rand()])
        crests.push([a+16*rand()-8,b+22*rand()+6,7+11*rand()])
      }
    }
  }
  crests.sort((a,b) => a[1]-b[1])
  for (const [x,y,size] of crests) peak(c,x,y,size,y<270 || size>29,rand)
}

function groves(c, rand) {
  const trees = []
  for (const { room, project } of Object.values(sheets)) {
    const dry = ['dhoram','orsava','othrys'].includes(room.key)
    const groves = marchPlan(room).groves
    const stride = Math.max(1,Math.ceil(groves.length/180))
    for (let i=0; i<groves.length; i+=stride) {
      const p = groves[i]
      const [x,y] = project(p)
      trees.push([x,y,(room.island ? 8 : 5) + 4*rand(),dry])
    }
  }
  trees.sort((a,b) => a[1]-b[1])
  for (const [x,y,h,dry] of trees) {
    if (dry) {
      line(c,[[x-h*0.3,y-h*0.33],[x,y-1],[x+h*0.3,y-h*0.46],[x,y-1],[x-1,y-h*0.7]])
      outline(c,'#53472aab',1.2)
      continue
    }
    const r = h*0.39
    line(c,[[x-r,y],[x,y-h],[x+r,y],[x+0.8,y-0.8],[x,y+1.3],[x-0.8,y-0.8]],true)
    c.fillStyle = y<260 ? '#34545a' : '#324831'
    c.fill()
    outline(c,'#243023ad',0.75)
    line(c,[[x,y-h+0.7],[x-r+0.9,y-1.6],[x,y-2.8]])
    c.fillStyle = y<260 ? '#b5c5b7' : '#83924f'
    c.fill()
  }
}

function rose(c) {
  c.save()
  c.translate(1047,133)
  const turn = Math.PI/16
  c.beginPath()
  for (let i=0;i<32;i++) {
    c.moveTo(0,0)
    c.lineTo(1300*Math.cos(i*turn),1300*Math.sin(i*turn))
  }
  outline(c,'#d7c1872d',0.8)
  const gold = '#dfc083'
  function ring(radius, color, size) {
    c.beginPath()
    c.arc(0,0,radius,0,Math.PI*2)
    outline(c,color,size)
  }
  ring(57,sea,10)
  ring(67,gold,1)
  ring(64,gold,1.8)
  ring(55,gold,1.8)
  ring(38,gold,1)
  c.beginPath()
  for (let i=0;i<96;i++) {
    c.moveTo(0,64)
    c.lineTo(0,i%3 ? 61 : 55)
    c.rotate(turn/3)
  }
  outline(c,gold,1)
  for (let i=0;i<16;i++) {
    const r = i%2 ? 40 : i%4 ? 61 : 89
    const base = i%2 ? 5 : 10
    line(c,[[-base,-11],[0,-r],[base,-11],[0,0]],true)
    c.fillStyle = '#0c2532'
    c.fill()
    outline(c,gold,1.6)
    line(c,[[0,0],[0,-r],[-base,-11]])
    c.fillStyle = gold
    c.fill()
    c.rotate(2*turn)
  }
  ring(12,'#0c2532',7)
  ring(10,gold,3)
  ring(4,gold,7)
  c.font = 'bold 18px Georgia,serif'
  c.textAlign = 'center'
  c.fillStyle = '#fcdea0'
  c.fillText('N',0,-96)
  c.restore()
}
function seaFloor(c, rand) {
  c.fillStyle = '#10242f'
  c.fillRect(0,0,width,height)
  wash(c,'#376d71',522,387,756,487)
  for (let i=0;i<80;i++)
    wash(c,i%2 ? '#0d20324d' : '#58a8992d',rand()*width,rand()*height,40+rand()*200,12+rand()*95)
  c.beginPath()
  for (let i=0;i<2800;i++) {
    const x = rand()*width, y = rand()*height
    c.moveTo(x,y)
    c.quadraticCurveTo(x+4,y-1.6,x+6+rand()*8,y)
  }
  outline(c,'#bfd8aa42',0.7)
  rose(c)
  // Repeated tide lines around the shoals.
  for (const shore of Object.values(coastlines)) {
    line(c,shore,true)
    for (const r of [78,50,24]) outline(c,'#74bfa033',r)
    for (const r of [18,13,9]) outline(c,'#c1d5983c',r)
    outline(c,'#f3d9a1',5.3)
    outline(c,'#182c29',2.4)
  }
}

function geography(c) {
  const rand = sequence(4793)
  seaFloor(c,rand)
  c.save()
  const land = new Path2D()
  for (const shore of Object.values(coastlines)) {
    land.moveTo(...shore[0])
    for (const point of shore) land.lineTo(...point)
    land.closePath()
  }
  c.clip(land)
  c.fillStyle = '#b7a56c'
  c.fillRect(0,0,width,height)
  const paints = {
    vale:'#788849', norrveil:'#bec9c5', lethra:'#809e9d', avara:'#bca252',
    eirn:'#839d6e', mireth:'#4b7660', orsava:'#d28c48', selka:'#7b9859',
    dhoram:'#95613d', othrys:'#935144',
  }
  for (const [key,color] of Object.entries(paints)) wash(c,color,...sheets[key].centre,220,181)
  wash(c,'#dde3cd',513,112,268,129)
  for (let i=0;i<220;i++) {
    const tone = ['#55381c41','#ffe4a935','#3562473a','#fff3bd39'][i%4]
    wash(c,tone,rand()*width,rand()*height,10+rand()*75,8+rand()*64)
  }
  c.strokeStyle = '#ffe49a69'
  c.lineWidth = 19
  c.stroke(land)
  c.strokeStyle = '#41341f69'
  c.lineWidth = 5
  c.stroke(land)
  mountains(c,rand)
  groves(c,rand)
  for (const d of rivers) {
    const river = new Path2D(d)
    for (const [color,size] of [['#ddcd8fbb',6],['#2a504e',4],['#548888',2.8]]) {
      c.strokeStyle = color
      c.lineWidth = size
      c.stroke(river)
    }
  }
  c.restore()

  // Small repeated pigment grains break up washes at several resolutions.
  const tile = document.createElement('canvas')
  tile.width = tile.height = 192
  const g = tile.getContext('2d')
  const pic = g.createImageData(192,192)
  for (let i=0;i<pic.data.length;i+=4) {
    const n = Math.round(rand()*255)
    pic.data[i] = pic.data[i+1] = pic.data[i+2] = n
    pic.data[i+3] = 255
  }
  g.putImageData(pic,0,0)
  c.fillStyle = c.createPattern(tile,'repeat')
  c.save()
  c.globalCompositeOperation = 'overlay'
  for (const [size,alpha] of [[11,0.12],[3,0.13],[1,0.21]]) {
    c.setTransform(size,0,0,size,0,0)
    c.globalAlpha = alpha
    c.fillRect(0,0,width/size,height/size)
  }
  c.restore()
}

function roads(c) {
  for (const { room, project } of Object.values(sheets)) {
    const {roads,extensions} = marchPlan(room)
    for (const road of roads) {
      const main = road === roads[0] || extensions.includes(road)
      line(c,road.map(project))
      outline(c,'#4c3522b5',main ? 4.2 : 2.4)
      outline(c,main ? '#f6d290' : '#ead097',main ? 2.2 : 1.2)
    }
  }
}

function routes(c, lit, detail) {
  for (const [id,path] of Object.entries(passages)) {
    const active = lit.has(id)
    if (active) {
      line(c,path)
      outline(c,'#622818cf',8)
      outline(c,'#f99632',5.6)
      outline(c,'#fff6b8',2.5)
    } else if (channels[id]) {
      const i = path.indexOf(channels[id][0])
      line(c,path.slice(i-1,i+channels[id].length+1))
      c.setLineDash([6,5])
      outline(c,'#f0efd5',2.8)
      c.setLineDash([])
    }
  }
  for (const channel of Object.values(channels)) inkMark(c,'ship',...channel[Math.floor(channel.length/2)],40)
  for (const { room, sites } of Object.values(sheets)) {
    // At overview the two gates of a mainland settlement are only 50 units
    // apart. Reserve that span for its silhouette and reveal side trails on zoom.
    const compact = !room.island && !detail
    for (const [i, { kind, point:[x,y] }] of sites.entries()) {
      if (compact && (kind === 'villages' || kind === 'camps')) continue
      if (kind === 'gates') {
        const towers = ['lethra','orsava','mireth'].includes(room.key) || room.key === 'vale' && i === 1
        const r = room.island ? 11 : compact ? 10 : 6
        inkMark(c,towers ? 'spire' : 'keep',x,y,r*3)
        inkMark(c,'tomb',x+(i ? 1 : -1)*r,y+r,r*1.8)
      } else if (kind === 'villages' || kind === 'outposts') {
        inkMark(c,'town',x,y,room.island ? 27 : kind === 'outposts' ? 22 : 12)
      } else {
        const r = room.island ? 6 : kind === 'hunts' ? 4.5 : 3
        line(c,[[x,y-r],[x+r*0.8,y],[x,y+r],[x-r*0.8,y]],true)
        outline(c,'#43251b',r*0.5)
        c.fillStyle = '#cc6526'
        c.fill()
        c.fillStyle = '#ffe0a6'
        c.fillRect(x-r*0.2,y-r*0.35,r*0.4,r*0.7)
      }
    }
  }
}
