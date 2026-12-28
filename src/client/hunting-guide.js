import { t, language } from '../i18n/index.js'
import { huntingGrounds } from '../world/hunting.js'
import { SCROLL_CAP } from '../core/rewards.js'
import { lootRate, spoilChance, spoilSkill, spoilTarget, lootTables } from '../core/grouped-loot.js'

const rateText = new Intl.NumberFormat(language, { maximumFractionDigits: 4 })

export function huntingTag(ground) {
  return t('world.huntingTag', { min: ground.minLevel, max: ground.maxLevel })
}

export function huntingRoute(p) {
  const g = huntingGrounds.find(s => p.level >= s.minLevel && p.level <= s.maxLevel)
  if (!g) return ''
  const lane = Math.floor((p.level - g.minLevel) / 5)
  const min = g.minLevel + lane * 5
  const side = [t('world.huntNorth'), t('world.huntEast'), t('world.huntSouth'), t('world.huntWest')][lane]
  const target = t('world.huntRoute', { name: g.name, side, min, max: min + 4 })
  return `<button class="huntRoute" data-do="map"><i data-icon="Skull"></i><span><small>${t('world.huntSuggested')}</small>
    <strong>${target}</strong></span><i data-icon="ScrollText"></i></button>
    <small>${t('world.huntTrail')}</small>`
}

export function huntingRules(w, p) {
  const rate = rateText.format(lootRate(w, p))
  const odds = lootTables.map(row => row.spoil.chance / 10000 + '%').join(' · ')
  return `<p>${t('world.huntRate', { rate })}</p>
    <small>${t('world.huntPenalty')}</small>
    <p>${t('world.huntDwarf')}</p>
    <small>${t('world.huntExtract', { odds })}</small>
    ${p.dwarf ? '<p>' + t('world.huntSkill', { skill: spoilSkill(p) }) + '</p>' : ''}`
}

// All input devices share the existing contextual action. The host resolves
// the nearest enemy again at execution and accepts no client odds or IDs.
export function dwarfPrompt(p, w, nearby) {
  if (!p.dwarf || p.hp <= 0 || p.frozen > 0 || p.gust || p.duel) return null
  if (w.publicRealm && p.level === 1 && !p.kills && p.x ** 2 + p.z ** 2 <= 36) return null
  const mark = p.spoil
  if (mark) {
    if (mark.x == null || mark.until <= w.time || Math.hypot(p.x - mark.x, p.z - mark.z) > 4) return null
    // Both dungeon exits open at the boss's feet. Collect first, then
    // restore the exit immediately, even if a full stack cannot be taken.
    if (nearby && !mark.items?.some(({ slot, tier }) => slot === 'gold' ||
      (slot === 'potion' ? p.potions < 5 : p.scrolls[tier] < SCROLL_CAP))) return null
    return ['sweep', t('world.huntSweep', { seconds: Math.ceil(mark.until - w.time) })]
  }
  if (nearby || w.won || p.spoilUntil > w.time) return null
  const e = spoilTarget(w, p)
  return e ? ['spoil', t('world.huntSpoil', { level: e.level, chance: spoilChance(p, e) / 10000 })] : null
}
