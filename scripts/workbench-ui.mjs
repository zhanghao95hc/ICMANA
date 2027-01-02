import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from './browser-target.mjs'
import {advance,nextWeek,playWeek,start} from '../src/engine.ts'
import {continueCompany} from '../src/industry.ts'
import {suggest} from '../src/agenda.ts'
import {fresh,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {buildingWindow} from '../src/coastWindow.ts'
import {viewRoom} from '../src/management.ts'
import {build,post,read,week} from '../tests/play.ts'

const target=browserTarget(process.argv[2])
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const ctx=await browser.newContext({offline:target.protocol==='file:',hasTouch:true,locale:'zh-CN',viewport:{width:1366,height:768},reducedMotion:'reduce'})
const p=await ctx.newPage()
const {issues}=observePage(p,target)
p.setDefaultTimeout(10000)
p.setDefaultNavigationTimeout(60000)
const button=name=>p.getByRole('button',{name,exact:typeof name==='string'})
const tap=name=>button(name).tap()
const key=k=>p.keyboard.press(k)
const output=process.env.PROOF_DIR
async function settle(){
  await p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))})
}
async function resize(w,h){await p.setViewportSize({width:w,height:h});await settle()}
async function image(tag){
  if(!output)return
  await mkdir(output,{recursive:true})
  await settle()
  await p.screenshot({path:join(output,'wb-'+tag+'.png'),animations:'disabled'})
}
async function launch(game,large=true){
  await p.goto(target.href)
  const l=fresh()
  l.auto=saveTurn(game)
  Object.assign(l.settings,{reduce:true,size:1.15,businessSize:large?1.15:1})
  assert.ok(parseLibrary(serialize(l)))
  await tap('读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'试排.json',mimeType:'application/json',buffer:Buffer.from(serialize(l))})
  await tap('确认导入')
  await tap('继续游戏')
  await settle()
}
async function exportGame(){
  await tap('菜单')
  await tap('保存进度')
  const [file]=await Promise.all([p.waitForEvent('download'),tap('导出备份')])
  return parseLibrary(await readFile(await file.path(),'utf8')).auto.game
}
function at(g,stop){
  for(;g.week<stop&&g.phase==='plan';){
    let next=playWeek({...g,plan:suggest(g,'goal')})
    const first=x=>{while(x.phase==='read')x=advance(x,x.script[0].options?0:undefined);return x}
    g=first(nextWeek(first(next)))
    assert.equal(g.phase,stop===33&&g.week===32&&g.phase==='end'?'end':'plan')
  }
  return g
}
const sizes=[[320,568],[360,640],[390,844],[568,320],[844,390],[640,660],[768,1024],[1024,768],[1024,576],[1366,600],[1280,720],[1366,768],[1440,860]]
async function layout(g,large){
  await launch(g,large)
  await button('办公室全景').waitFor()
  for(const pair of sizes){
    await resize(...pair)
    const issues=await p.evaluate(()=>{
      const errors=[],rects=[]
      for(const q of ['.hud-top','.week-rail','.office-dock','.floor-tools','.location-ribbon','.slots','.hud-foot','.desk-tease','.coach-campus']){
        const el=document.querySelector(q)
        if(!el)continue
        const r=el.getBoundingClientRect()
        if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2)errors.push([q,'out'])
        for(const [key,s] of rects)if(Math.min(s.right,r.right)-Math.max(s.left,r.left)>2&&Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top)>2)errors.push([key,q])
        rects.push([q,r])
      }
      return errors
    })
    assert.deepEqual(issues,[],String(pair)+' '+JSON.stringify(issues))
    if(large&&[320,568,1366,390].includes(pair[0])&&pair[1]!==600)await image('w'+g.week+'-'+pair[0])
  }
}
try{
  const initial=read(start(false,61784355))
  const branch=week(week(viewRoom(post(build(week(week(read(start(false,11)))),'branch'),'su','river'),'branch')))
  await layout(branch,false)
  await layout(branch,true)
  await layout(initial,true)
  await resize(320,568)
  await tap('镜头工具')
  await tap('放大办公室')
  await tap('重置视角')
  await tap('镜头工具')
  await tap('全部功能')
  await tap('设置')
  await button('加大').waitFor()
  assert.equal(await button('加大').getAttribute('aria-pressed'),'true')
  await tap('默认')
  await tap('精简')
  await key('Escape')
  await button('全部功能').waitFor()
  await p.reload()
  await tap('继续游戏')
  await button('全部功能').waitFor()
  assert.equal(await p.locator('[data-large]').count(),0)
  console.log('39 组工作台布局、镜头、布局偏好、字号与刷新通过')
  await resize(1280,720)
  const w8=at(initial,8),w9=at(w8,9)
  await launch(w8)
  await key('p')
  const cost=await p.locator('.tape-estimate').innerText()
  assert.match(cost,/余 243 万/)
  assert.match(cost,/余 211 万/)
  await p.locator('.tape-estimate').scrollIntoViewIfNeeded()
  await image('sign')
  await key('Escape')
  const production={...w9,plan:[{id:'produce'},{id:'trim'}]}
  await launch(production)
  await tap('周计划')
  const lots=p.locator('.chip-trace')
  assert.match(await lots.innerText(),/48 批合格/)
  await tap('交换前后半周')
  assert.match(await lots.innerText(),/57 批合格/)
  await lots.scrollIntoViewIfNeeded()
  await image('reverse')
  await key('Escape')
  assert.deepEqual(await exportGame(),production)
  console.log('试排签字、交换修调与取消前后备份一致')
  const w23=at(w9,23)
  await launch(w23)
  await tap('周计划')
  const box=p.locator('.listening-window:not(.rescue)')
  assert.match(await box.innerText(),/晚一周少录 2 段/)
  await box.scrollIntoViewIfNeeded()
  await image('agenda')
  await key('Escape')
  await tap('群岛海图')
  const quote=buildingWindow(w23)
  assert.match(await box.innerText(),/晚一周少录 2 段/)
  await box.locator('summary').click()
  assert.match(await box.innerText(),new RegExp('共录 '+quote.now.tuned+' 段'))
  await box.scrollIntoViewIfNeeded()
  await image('coast')
  for(const pair of [[390,844],[568,320],[1280,720]]){
    await resize(...pair)
    await button('在燕尾港建站').scrollIntoViewIfNeeded()
    await image('coast-'+pair[0])
    assert.ok(await box.evaluate(e=>e.scrollWidth<=e.clientWidth+2))
  }
  await tap('在燕尾港建站')
  await p.locator('.rescue summary').click()
  await tap(/调谐燕尾港/)
  await button(/拾音调谐/).waitFor()
  await image('recovery')
  await key('Escape')
  const after=await exportGame()
  assert.equal(after.cash,w23.cash-quote.cash)
  assert.equal(after.stock,w23.stock-quote.parts)
  assert.equal(after.company.spent,w23.company.spent+1)
  assert.equal(after.isles.stations.length,1)
  assert.equal(after.isles.stations[0].tuned,false)
  const monday=continueCompany(at(w23,33))
  assert.ok(monday.growth?.after)
  await launch(monday)
  const bar=p.locator('.v-firm .panel-top')
  await bar.waitFor()
  for(const pair of [[320,568],[390,844],[568,320],[844,390],[1280,720],[1366,768]]){
    await resize(...pair)
    await image('firm-'+pair[0])
    assert.ok(await bar.evaluate(b=>b.scrollWidth<=b.clientWidth+2),String(pair))
    for(const name of ['关闭','存档']){
      const b=button(name)
      const r=await b.boundingBox()
      assert.ok(r.width>=39&&r.height>=39&&r.x>=0&&r.x+r.width<=pair[0]+1,name+' '+JSON.stringify(r))
    }
  }
  await tap('存档')
  await button('位置 01 空').waitFor()
  await key('Escape')
  await bar.waitFor()
  assert.deepEqual(issues,[])
  console.log('海图条件、延期、单次建站、调谐定位与账面一致',browser.version())
}catch(e){
  console.error((await p.locator('main').ariaSnapshot()).slice(-750))
  await image('issue')
  throw e
}finally{await browser.close()}
