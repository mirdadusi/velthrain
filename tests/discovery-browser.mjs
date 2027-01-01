// Use the existing web build, an ephemeral loopback port and disposable
// browser profiles. Only the approach is staged. The last walk is playable.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { createWorld, join, saveWorld } from '../src/core/sim.js'
import { marches } from '../src/world/marches.js'
import { discoveries } from '../src/world/discoveries.js'
import en from '../src/i18n/en/index.js'
import cs from '../src/i18n/cs/index.js'

const safari = process.env.WEBKIT_BIN
const host = await preview({ preview: { host:'127.0.0.1', port:0 }, logLevel:'error' })
const url = host.resolvedUrls.local[0]+'?menu=1'
let browser
try {
  browser = safari ? await webkit.launch({executablePath:safari}) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : {channel:'chrome'})
  for (const touch of [false,true]) {
    const profile = (safari?'webkit':'chromium')+(touch?'-cs-touch':'-en-desktop')
    const viewport = touch ? {width:844,height:390} : {width:1340,height:820}
    const page = await browser.newPage({locale:touch?'cs-CZ':'en-US',viewport,
      isMobile:touch,hasTouch:touch,serviceWorkers:'block'})
    page.setDefaultTimeout(25000)
    let words = (touch?cs:en).world
    const name = words['world.discovery.vale0.name']
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin ?
      route.continue() : route.abort())
    const press = selector=>touch?page.locator(selector).tap():page.locator(selector).click()
    async function enter(switchTo) {
      await page.reload()
      if (switchTo) {
        await press('[data-do="settings"]:visible')
        await page.selectOption('#language',switchTo)
        await page.locator('html[lang="'+switchTo+'"] #enter').waitFor()
        words = switchTo==='cs'?cs.world:en.world
      }
      await press('#enter')
      await page.locator('#loading').waitFor({state:'hidden'})
      await page.locator('#veil').waitFor({state:'hidden'})
      await page.waitForFunction(()=>document.querySelector('#heroName').textContent.length>0)
    }
    async function inspect(label) {
      await page.evaluate(()=>document.fonts.ready)
      assert.ok(await page.locator('#panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1),label)
      if (process.env.CAPTURE==='1') {
        await page.waitForTimeout(250)
        await page.screenshot({path:'test-results/discovery-'+profile+'-'+label+'.jpg',quality:90})
      }
    }
    async function journal(count) {
      if (touch) await press('#identity [data-do="quests"]')
      else await page.keyboard.press('j')
      await press('.discoveryBook > summary')
      const label = await page.locator('.discoveryBook > summary').innerText()
      assert.ok(label.includes(words['world.discoveryTitle']) && label.includes(count+'/32'))
      assert.equal(await page.locator('.discoveryBook .earned').count(),count)
      await page.locator('.discoveryBook details summary').first()[touch?'tap':'click']()
      const story = page.locator('[data-story="vale0"]')
      assert.equal(await story.count(),count)
      if (count) assert.equal(await story.locator('p').innerText(),words['world.discovery.vale0.story'])
    }
    const ids = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dd.discoveries')))
    try {
      await page.goto(url)
      await page.locator('#enter').waitFor()
      const w=createWorld(), room=marches[0], site=discoveries(room)[0]
      const p=Object.assign(join(w,'me','Moss',{kills:3}),{x:room.cx+site.x,z:room.cz+site.z+20})
      await page.evaluate(seed=>localStorage.setItem('dd.solo',JSON.stringify(seed)),saveWorld(w))
      await enter()
      await journal(0)
      await press('#panel .close')
      if (touch) await press('#radar')
      else await page.keyboard.press('m')
      await press('.discoveryRoutes summary')
      assert.equal(await page.locator('.discoveryRoutes button').count(),4)
      const target = '[data-do="guide:discovery0"]'
      assert.ok((await page.locator(target).innerText()).includes(name))
      assert.equal(await ids(),null)
      await inspect('routes')
      await press(target)
      await page.locator('#interact.walking').waitFor()
      await page.locator('#toast').filter({hasText:name}).waitFor()
      await page.locator('#interact.walking').waitFor({state:'hidden'})
      assert.deepEqual(await ids(),['vale0'])
      const saved = await page.evaluate(()=>{
        window.dispatchEvent(new Event('pagehide'))
        return JSON.parse(localStorage.getItem('dd.solo')).world.players.me
      })
      assert.ok(Math.hypot(saved.x-p.x,saved.z-(p.z-20))<=5.1)
      assert.deepEqual([saved.gold,saved.xp,saved.kills],[p.gold,p.xp,p.kills])
      await inspect('arrival')
      await journal(1)
      await inspect('story')
      if (touch) {
        await page.setViewportSize({width:390,height:844})
        await inspect('portrait')
        await page.setViewportSize(viewport)
      }
      await enter(touch?'en':'cs')
      assert.deepEqual(await ids(),['vale0'])
      assert.ok(!(await page.locator('#toast').textContent()).includes(words['world.discovery.vale0.name']))
      await journal(1)
      assert.deepEqual(errors,[])
      console.log(profile,'fresh journal, province guide, arrival, story, honour and language-switch reload passed')
    } catch (error) {
      console.error(errors.slice(0,3),(await page.locator('body').innerText()).slice(-800))
      throw error
    } finally { await page.close() }
  }
} finally {
  await browser?.close()
  await host.close()
}
