import { t } from '../../i18n/index.js'
import { byRoad } from '../marches.js'
import { districts } from '../../world/boroughs.js'
import { lands, landFor, itinerary, marineItinerary } from './world-routes.js'
import { sheets, width, height, paintWorld, insetZoom } from './world-plate.js'
import { aim, bounded, magnify } from './map-window.js'

const lookup = key => lands.find(land => land.key === key)
const levels = ward => t('map.level') + ' ' + ward.minLevel + '–' + (ward.minLevel + 4)

export function highlight(from, to) {
  return new Set(marineItinerary(from,to).map(leg => leg.id))
}

// All displayed strings come from the regional catalogues or translations.
// Selecting a land is deliberately independent of the action dispatcher.
export function destination(p, key) {
  const land = lookup(key)
  if (!land) return ''
  const origin = landFor(p)
  const route = itinerary(origin,key)
  const { room, sites } = sheets[key]
  const journey = marineItinerary(origin,key).map(leg => '<li><span class="' +
    (leg.sea ? 'bySea' : 'byLand') + '">' + t(leg.sea ? 'map.ship' : 'map.foot') + '</span> · ' +
    leg.name + ' → <b>' + lookup(leg.to).name + '</b></li>').join('')
  const steps = route.map(leg => '<li>' + leg.name + ' → <b>' + lookup(leg.to).name +
    '</b> · ' + leg.arrival + '</li>').join('')
  const districtsList = land.wards.map(ward =>
    '<div class="folioWard"><strong>' + ward.settlement + '</strong><span>' + levels(ward) +
    '</span><br>' + ward.name + ' · ' + districts[ward.id+1].name + '</div>').join('')
  const group = kind => sites.filter(site => site.kind === kind)
  const button = (site,prefix = '') => '<button data-site="' + sites.indexOf(site) +
    '" aria-pressed="false" aria-label="' + site.place.name + '">' +
    (site.place.name.startsWith(prefix) ? site.place.name.slice(prefix.length) : site.place.name) + '</button>'
  const list = (places,prefix) => places.map(site => button(site,prefix)).join(' · ')
  const outposts = group('outposts'), hunts = group('hunts'), camps = group('camps')
  const frontier = outposts.length ? '<h4>' + t('map.outposts') + ' · ' + t('map.hunts') + '</h4>' +
    outposts.map((site,i) => {
      const local = hunts.filter(hunt => hunt.place.outpost === i)
      return '<div class="folioOutpost"><strong>' + button(site) + '</strong><span>' +
        levels(local[0].place) + '</span><br>' + list(local,site.place.name + ' ') + '</div>'
    }).join('') : ''
  const hunting = land.wards.map(ward => '<p><b>' + levels(ward) + '</b> · ' +
    list(camps.filter(site => site.place.minLevel === ward.minLevel)) + '</p>').join('')
  return '<h3 style="color:' + land.color + '">' + land.name + '</h3>' +
    (journey ? '<h4>' + t('map.roadsFrom',{name:lookup(origin).name}) + '</h4><ol>' + journey + '</ol>' : '') +
    (steps ? '<h4>' + t('map.expedition') + '</h4><ol>' + steps + '</ol>' : '') +
    '<h4>' + t('map.districts') + '</h4>' + districtsList +
    '<h4>' + room.name + '</h4><p><b>' + byRoad(room) + '</b> · ' + t('map.marchLength') + '<br>' + t('map.roadFrom') +
    '</p>' + frontier + '<h4>' + t('map.hamlets') + '</h4><p>' + list(group('villages')) +
    '</p><h4>' + t('map.fields') + '</h4>' + hunting
}

export function folio(p) {
  const origin = landFor(p)
  const tags = lands.map(land => {
    const [x,y] = sheets[land.key].label
    return '<button data-continent="' + land.key + '" aria-pressed="' + (land.key === origin) +
      '" style="left:' + (x*100/width) + '%;top:' + (y*100/height) + '%">' + land.name + '</button>'
  })
  return '<section class="folioLayout"><div class="folioSheet"><div class="folioMap" tabindex="0" aria-label="' +
    t('map.folio') + '"><div class="folioPaper"><canvas width="1800" height="1203" aria-hidden="true"></canvas>' +
    tags.join('') + '<i class="folioBeacon" hidden aria-hidden="true"></i></div>' +
    '<output class="folioLocation" hidden></output></div>' +
    '<div class="folioMeasures"><span>' + t('map.mainlandSize') + '</span><span>' +
    t('map.islandScale') + ' ×' + insetZoom + '</span></div><div class="folioTools"><span>◆ ' +
    t('map.youAreIn',{ name: lookup(origin).name }) + '</span>' +
    '<button data-magnify="out" aria-label="' + t('map.zoomOut') + '">−</button>' +
    '<button data-magnify="fit">' + t('map.fit') + '</button>' +
    '<button data-magnify="in" aria-label="' + t('map.zoomIn') + '">+</button></div></div>' +
    '<aside class="folioDetails" aria-live="polite">' + destination(p,origin) + '</aside></section>'
}

export function mountAtlas(panel, p) {
  const map = panel.querySelector('.folioMap')
  const paper = map.querySelector('.folioPaper')
  const details = panel.querySelector('.folioDetails')
  const beacon = paper.querySelector('.folioBeacon')
  const location = map.querySelector('.folioLocation')
  const origin = landFor(p)
  let key = origin, view, drag, pin
  function clearSite() {
    pin = undefined
    beacon.hidden = true
    location.hidden = true
    details.querySelector('[data-site][aria-pressed=true]')?.setAttribute('aria-pressed','false')
  }
  // Select a name to inspect its surveyed position. No action dispatcher,
  // walking guide, travel command or character mutation is involved.
  details.onclick = e => {
    const button = e.target.closest('[data-site]')
    if (!button) return
    clearSite()
    pin = sheets[key].sites[Number(button.dataset.site)].point
    button.setAttribute('aria-pressed','true')
    beacon.style.left = 100*pin[0]/width + '%'
    beacon.style.top = 100*pin[1]/height + '%'
    beacon.hidden = false
    location.textContent = button.getAttribute('aria-label')
    location.hidden = false
    focus(4)
    map.scrollIntoView({ block:'nearest' })
  }
  function move(next) {
    const redraw = !view || (view.zoom >= 1.65) !== (next.zoom >= 1.65)
    view = next
    if (view.zoom === 1 && pin) clearSite()
    map.dataset.zoom = String(view.zoom)
    paper.style.transform = 'translate(' + 100*view.x + '%, ' + 100*view.y + '%) scale(' + view.zoom + ')'
    paper.style.setProperty('--shrink', 1/view.zoom)
    if (redraw) draw()
  }
  function focus(zoom) {
    const [x,y] = pin ?? sheets[key].centre
    move(aim(zoom,x/width,y/height))
  }
  function draw() {
    paintWorld(paper.querySelector('canvas'),highlight(origin,key),view.zoom >= 1.65)
  }
  for (const button of paper.querySelectorAll('[data-continent]')) {
    button.onclick = () => {
      clearSite()
      key = button.dataset.continent
      paper.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false')
      button.setAttribute('aria-pressed','true')
      details.innerHTML = destination(p,key)
      details.scrollTop = 0
      draw()
      if (view.zoom > 1) focus(view.zoom)
    }
    button.onfocus = () => {
      if (view.zoom === 1 || !button.matches(':focus-visible')) return
      const [x,y] = sheets[button.dataset.continent].label
      move(aim(view.zoom,x/width,y/height))
    }
  }
  for (const button of panel.querySelectorAll('[data-magnify]')) {
    button.onclick = () => {
      const mode = button.dataset.magnify
      focus(mode === 'fit' ? 1 : view.zoom + (mode === 'in' ? 1 : -1))
    }
  }
  map.onwheel = e => {
    e.preventDefault()
    const rect = map.getBoundingClientRect()
    move(magnify(view,view.zoom * Math.exp(-e.deltaY*0.002),
      (e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height))
  }
  map.onkeydown = e => {
    const delta = {ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
    if (!delta) return
    e.preventDefault()
    e.stopPropagation()
    move(bounded(view.zoom,view.x+0.15*delta[0],view.y+0.15*delta[1]))
  }
  map.onpointerdown = e => {
    if (!e.isPrimary || view.zoom === 1 || e.target.closest('button')) return
    map.setPointerCapture(e.pointerId)
    drag = { view, id:e.pointerId, x:e.clientX, y:e.clientY }
  }
  map.onpointermove = e => {
    if (drag?.id !== e.pointerId) return
    move(bounded(drag.view.zoom,drag.view.x+(e.clientX-drag.x)/map.clientWidth,
      drag.view.y+(e.clientY-drag.y)/map.clientHeight))
  }
  map.onlostpointercapture = () => { drag = null }
  focus(1)
  map.dataset.ready = 'true'
}
