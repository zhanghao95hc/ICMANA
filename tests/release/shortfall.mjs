// The 34th long-run stress opening cannot afford amber in week 6.
// Replay that opening using only game decisions. Exercise the cash guard,
// deferral, next-week purchase and reload in the actual production UI.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {version} from '../../src/release.ts'
import {start,advance,nextWeek,playWeek} from '../../src/engine.ts'
import {fresh,KEY,saveTurn,serialize,restoreLibrary} from '../../src/storage.ts'
import {boardQuote} from '../../src/board.ts'
import {propose} from '../../src/advisor.ts'
import {pageAt,pageKey,answerNote} from '../../src/daybook.ts'
import {keepDate,pinNight,replyTo} from '../../src/dates.ts'

const target=browserTarget(process.argv[2])
const offline=target.protocol==='file:'
const channel=process.env.BROWSER||'chrome'
const out=process.env.PROOF_DIR
const decision={kind:'start',id:'amber'}

function story(g){
  while(g.phase==='read')g=advance(g,g.script[0].options?0:undefined)
  return g
}
function opening(){
  const actions=[
    {kind:'start',id:'basalt',withTeam:true},
    {kind:'invest',share:15},
    {kind:'fit',tool:'sort',sku:'basalt',site:'bay'},
    {kind:'space',site:'bay',change:1},
    {kind:'crew',site:'bay',crew:{rd:3,qa:2,fab:4,sales:3}}
  ]
  let g=story(start(true,45536865))
  for(const action of actions){
    const command=boardQuote(g,action)
    assert.equal(command.reason,'')
    g=command.next
    if(g.week===5)g=boardQuote(g,{kind:'tune',id:'basalt',recipe:{
      price:8,pace:19,ads:0,priority:2,policy:'fixed'
    }}).next
    const page=pageAt(g)
    const n=g.week+33
    if(page)g=answerNote(g,pageKey(g,page),n%2)
    if(g.week>=3){
      const id=['shen','lin','xia'][g.week-3]
      g=keepDate(replyTo(g,id,0,n%2),id,0,(n+1)%2,n%4)
      if(n%3===0)g=pinNight(g,g.week)
    }
    const plan=propose(g).plan
    const closed=story(playWeek({...g,plan}))
    assert.equal(closed.phase,'report')
    g=story(nextWeek(closed))
  }
  assert.equal(g.week,6)
  assert.equal(g.cash,22)
  const before=JSON.stringify(g)
  const quote=boardQuote(g,decision)
  assert.equal(quote.cost,36)
  assert.equal(quote.reason,'资金不足，还差 14 万')
  assert.equal(quote.next,g)
  assert.equal(JSON.stringify(g),before)
  const lib=fresh()
  Object.assign(lib.settings,{reduce:true,muted:true,workspace:'full'})
  lib.auto=saveTurn(g)
  const sample=serialize(lib)
  assert.equal(restoreLibrary(sample).auto.game.cash,22)
  return sample
}
const sample=opening()
const browser=await chromium.launch({channel})
try{
  const p=await browser.newPage({offline,locale:'zh-CN',viewport:{width:1280,height:720}})
  const {issues,requests}=observePage(p,target)
  p.setDefaultNavigationTimeout(60000)
  p.setDefaultTimeout(12000)
  const btn=(name,node=p)=>node.getByRole('button',{name,exact:typeof name==='string'})
  const tap=(name,node)=>btn(name,node).click()
  const read=async()=>restoreLibrary(await p.evaluate(key=>localStorage.getItem(key),KEY))
  const current=async()=> (await read()).auto.game
  const waitPlan=async week=>p.waitForFunction(({key,week})=>{
    const g=JSON.parse(localStorage.getItem(key)).auto.game
    return g.week===week&&g.phase==='plan'
  },{key:KEY,week})
  async function closeDialogue(){
    for(let n=0;n<40&&await p.locator('.reading').count();n++){
      const choices=p.locator('.choices button')
      if(await choices.count())await choices.first().click()
      else await tap('快进')
    }
    assert.equal(await p.locator('.reading').count(),0)
  }
  async function select(){
    await tap('公司管理')
    await tap('自主项目',p.locator('.v-nav'))
    await tap(/琥珀/,p.locator('.v-library'))
    await btn('立项 · 琥珀').scrollIntoViewIfNeeded()
  }
  async function snap(tag){
    if(!out)return
    await mkdir(out,{recursive:true})
    await p.screenshot({path:join(out,tag+'.png'),animations:'disabled'})
  }
  await p.goto(target.href)
  await tap('读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'企业34.json',mimeType:'application/json',buffer:Buffer.from(sample)})
  await tap('确认导入')
  await p.locator('.toast').filter({hasText:'备份已导入'}).waitFor()
  await tap('继续游戏')
  await waitPlan(6)
  await select()
  const initial=await current()
  assert.equal(initial.cash,22)
  await p.getByText('资金不足，还差 14 万',{exact:true}).waitFor()
  assert.ok(await btn('立项 · 琥珀').isDisabled())
  await snap('W6')
  await tap('完成管理')
  assert.deepEqual(await current(),initial)
  await tap('经营简报')
  await tap('填入空闲日程')
  await tap('推进本周')
  if(await btn('仍然推进').count())await tap('仍然推进')
  await closeDialogue()
  await tap(/进入第.*周/)
  await closeDialogue()
  await waitPlan(7)
  await select()
  const base=await current()
  assert.equal(base.cash,130)
  const quote=boardQuote(base,decision)
  assert.equal(quote.reason,'')
  assert.equal(quote.cost,36)
  assert.ok(await btn('立项 · 琥珀').isEnabled())
  await tap('立项 · 琥珀')
  await tap('取消')
  assert.deepEqual(await current(),base)
  await tap('立项 · 琥珀')
  await tap('确认立项')
  await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).auto.game.growth.projects.some(r=>r.id==='amber'),KEY)
  const actual=await current()
  assert.equal(actual.cash,base.cash-36)
  assert.equal(actual.company.spent,base.company.spent+1)
  assert.equal(actual.growth.projects.filter(r=>r.id==='amber').length,1)
  assert.deepEqual(actual,JSON.parse(JSON.stringify(quote.next)))
  await snap('W7')
  await p.reload()
  await btn('继续游戏').waitFor()
  assert.deepEqual(await current(),actual)
  assert.equal(await p.locator('.edition-link small').textContent(),version)
  assert.deepEqual(issues,[])
  if(offline)assert.deepEqual([...requests],[target.href])
  const report={version,channel,browser:browser.version(),offline,week6:initial.cash,missing:14,
    week7:base.cash,after:actual.cash,spent:1,week6Blocked:true,cancelled:true,reloaded:true}
  if(out)await writeFile(join(out,'shortfall.json'),JSON.stringify(report,null,2)+'\n')
  console.log('PASS',JSON.stringify(report))
}finally{await browser.close()}
