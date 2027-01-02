// The low-water mark on a recommendation must survive opening, discarding,
// reopening, applying and reloading a four-week draft.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from './browser-target.mjs'
import {companyCase} from '../tests/companyCase.ts'
import {week} from '../tests/play.ts'
import {decide,recipeOf} from '../src/board.ts'
import {KEY,fresh,restoreLibrary,saveTurn,serialize} from '../src/storage.ts'
import {forecastCash} from '../src/rules.ts'

const root=companyCase('mint',4)
const signed=decide(root,{kind:'supply',id:'mint',deal:'local'})
const next=week(decide(signed,{kind:'tune',id:'mint',recipe:{...recipeOf(root.growth.projects[0]),pace:0}}))
const target=browserTarget(process.argv[2])
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const context=await browser.newContext({locale:'zh-CN',offline:target.protocol==='file:',hasTouch:true,viewport:{width:1366,height:768}})
const p=await context.newPage()
const {issues}=observePage(p,target)
p.setDefaultTimeout(11000)
p.setDefaultNavigationTimeout(60000)
const btn=(name,scope=p)=>scope.getByRole('button',{name,exact:true})
const tap=(name,scope)=>btn(name,scope).tap()
const nav=name=>tap(name,p.locator('.v-nav'))
const saved=async()=>restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
const frame=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
const out=process.env.PROOF_DIR
async function shot(name){
  if(!out)return
  await mkdir(out,{recursive:true})
  await p.screenshot({path:join(out,'cash-'+name+'.png'),animations:'disabled'})
}
async function read(){
  await p.locator('.four-cash').waitFor()
  return (await p.locator('.four-cash').innerText()).replaceAll(/\s/g,'')
}
async function open(){
  await tap('公司管理')
  await nav('市场反馈')
  await p.locator('.response-card').waitFor()
  const card=(await p.locator('.response-card').innerText()).replaceAll(/\s/g,'')
  for(const t of ['直供还欠7批','现行−50万57万','试算+29万136万','直供赔付14→0万'])assert.ok(card.includes(t),card)
  await shot('proposal')
  await tap('试算调整薄荷')
  assert.match(await read(),/最低周末余额57万→136万（第8周）直供赔付14→0万/)
}
try{
  const l=fresh()
  l.auto=saveTurn(next)
  l.settings.businessSize=1.15
  l.settings.reduce=true
  l.settings.muted=true
  await p.goto(target.href)
  await tap('读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'直供缺口.json',mimeType:'application/json',buffer:Buffer.from(serialize(l))})
  await tap('确认导入')
  await tap('继续游戏')
  await btn('办公室全景').waitFor()
  const original=await saved()
  await open()
  for(const [width,height] of [[1366,768],[1280,720],[390,844],[320,568],[844,390]]){
    await p.setViewportSize({width,height})
    const card=p.locator('.four-cash')
    await card.scrollIntoViewIfNeeded()
    await frame()
    assert.match(await read(),/57万→136万/)
    const overflow=await card.evaluate(el=>Math.max(el.scrollWidth-el.clientWidth,el.getBoundingClientRect().right-innerWidth,-el.getBoundingClientRect().left))
    assert.ok(overflow<2,String(overflow))
    await shot('draft-'+width)
  }
  await tap('重置',p.locator('.sim-actions'))
  assert.match(await read(),/57万→57万/)
  await tap('完成管理')
  assert.deepEqual(await saved(),original)
  await p.setViewportSize({width:1280,height:720})
  await open()
  await tap('应用推演方案')
  await tap('应用方案')
  await btn('应用方案').waitFor({state:'hidden'})
  assert.match(await read(),/136万→136万/)
  await tap('完成管理')
  await btn('办公室全景').waitFor()
  await p.reload()
  await tap('继续游戏')
  await btn('办公室全景').waitFor()
  const after=await saved()
  assert.equal(after.auto.game.cash,next.cash)
  assert.equal(after.auto.game.company.spent,next.company.spent)
  assert.equal(after.auto.game.growth.projects[0].policy,'demand')
  assert.equal(forecastCash(after.auto.game).amount,154)
  await tap('公司管理')
  await nav('四周推演')
  assert.match(await read(),/136万→136万/)
  assert.deepEqual(issues,[])
  console.log(browser.version(),target.protocol,'W5 试算最低余额 57→136，重置、确认、刷新一致，第一周 154，五种布局通过')
}catch(e){
  await shot('error')
  console.error((await p.locator('body').ariaSnapshot()).slice(-480))
  throw e
}finally{await browser.close()}
