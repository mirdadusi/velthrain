import { t } from '../i18n/index.js'
import { marchAt, marches } from '../world/marches.js'
import { discoveries } from '../world/discoveries.js'
import { route } from './boroughs.js'

const key = 'dd.discoveries'
const lands = marches.filter(r=>!r.island)
const ids = new Set(lands.flatMap(discoveries).map(site=>site.id))
const title = site => t('world.discovery.'+site.id+'.name')
const story = site => t('world.discovery.'+site.id+'.story')
const achievements = ['world.discoveryFirst','world.discoveryEight','world.discoveryAll']

// Only cosmetic IDs cross reloads. A blocked or full browser store must
// leave the map, the guide and the rest of the session working normally.
export function discoveryBook(storage) {
  const found = new Set()
  let temporary = !storage
  function merge() {
    if (temporary) return
    let raw
    try { raw = storage.getItem(key) } catch { temporary = true; return }
    if (!raw || raw.length>1024) return
    try {
      const saved = JSON.parse(raw)
      if (Array.isArray(saved)) for (const id of saved) if (ids.has(id)) found.add(id)
    } catch { /* A damaged list is replaced on the next visit. */ }
  }
  merge()
  function visit(p) {
    if (!(p.hp>0) || found.size===ids.size) return
    const room = marchAt(p.x,p.z)
    if (!room || room.island) return
    const x = p.x-room.cx, z = p.z-room.cz
    for (const site of discoveries(room)) {
      if ((x-site.x)**2+(z-site.z)**2>64 || found.has(site.id)) continue
      merge()
      if (found.has(site.id)) return
      found.add(site.id)
      if (!temporary) {
        try { storage.setItem(key,JSON.stringify([...found])) } catch { temporary = true }
      }
      return site
    }
  }
  function honours() {
    return [found.size>0,lands.every(room=>discoveries(room).some(p=>found.has(p.id))),found.size===ids.size]
  }
  return { found,visit,honours,get temporary() { return temporary } }
}

let local
function book() {
  if (!local) {
    let storage
    try { storage = globalThis.window?.localStorage } catch { /* blocked */ }
    local = discoveryBook(storage)
  }
  return local
}

export function discoverNearby(p,toast,record=book()) {
  const site = record.visit(p)
  if (site) toast(title(site),record.found.size+'/32 · '+t('world.discoveryOpen'),4400)
}

const marks = new Map()
export function discoveryPoints(room) {
  if (!marks.has(room)) marks.set(room,discoveries(room).map(site=>({
    id:site.id, x:room.cx+site.x, z:room.cz+site.z, name:title(site), kind:'discovery',
    range:5, label:[0,-1.7], labelSize:0.022, accent:'#e9beff',
  })))
  const points = marks.get(room)
  for (const point of points) point.done = book().found.has(point.id)
  return points
}

export function discoveryRoutes(p,room) {
  const points = discoveryPoints(room)
  if (!points.length) return ''
  const routes = points.map((point,i)=>{
    const distance = Math.round(Math.hypot(p.x-point.x,p.z-point.z))
    const caption = distance+' m · '+t(point.done ? 'world.discoveryFound' : 'world.discoveryMissing')
    return route({...point,accent:point.done?'#81eac9':point.accent},'discovery'+i,null,caption,p.combat>0)
  })
  return '<details class="discoveryRoutes"><summary>✧ '+t('world.discoveryTitle')+' · '+
    points.filter(point=>point.done).length+'/4</summary><small>'+t('world.discoveryMap')+
    '</small>'+routes.join('')+'</details>'
}

export function discoveryJournal(record=book()) {
  const honours = record.honours().map((won,i)=>
    '<li class="'+(won?'earned':'')+'">'+(won?'✦ ':'◇ ')+t(achievements[i])+'</li>')
  const pages = lands.map(room=>{
    const sites = discoveries(room)
    const count = sites.filter(s=>record.found.has(s.id)).length
    const entries = sites.map(s=>record.found.has(s.id)
      ? '<li data-story="'+s.id+'"><b>✦ '+title(s)+'</b><p>'+story(s)+'</p></li>'
      : '<li>◇ '+title(s)+'</li>')
    return '<details><summary>'+room.land+' · '+count+'/4'+(count===4?' ✦':'')+
      '</summary><ol>'+entries.join('')+'</ol></details>'
  })
  return '<details class="discoveryBook"><summary>✧ '+t('world.discoveryTitle')+' · '+record.found.size+
    '/32</summary><p>'+t('world.discoveryHint')+'</p><small>'+
    t(record.temporary?'world.discoverySession':'world.discoveryDevice')+
    '</small><ul>'+honours.join('')+'</ul><div>'+pages.join('')+'</div></details>'
}
