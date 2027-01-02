// Take each real route to the confession and let the browser make the choice.
// Continue that exact save in the rules engine, then play through the ending
// on screen. The game retains the decision through the last delivery in both editions.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {browserTarget,observePage} from './browser-target.mjs'
import {advance,nextWeek,schedule,start,playWeek} from '../src/engine.ts'
import {leads,profiles} from '../src/model.ts'
import {keepDate,nextLetter,replyTo,setEvening} from '../src/dates.ts'
import {envelope,postscript} from '../src/postscript.ts'
import {withHer} from '../src/dateTime.ts'
import {read,week,meet,reportWeek,build,desk,post} from '../tests/play.ts'
import {KEY,fresh,restoreLibrary,serialize,saveTurn} from '../src/storage.ts'

const target=browserTarget(process.argv[2])
const channel=process.env.BROWSER||'chrome'
const browser=await chromium.launch({channel})
const context=await browser.newContext({offline:target.protocol==='file:',acceptDownloads:true,reducedMotion:'reduce',locale:'zh-CN',viewport:{width:1280,height:720}})
const p=await context.newPage()
p.setDefaultTimeout(12500)
p.setDefaultNavigationTimeout(90000)
const {issues}=observePage(p,target)
const button=name=>p.getByRole('button',{name,exact:typeof name==='string'})
const tap=name=>button(name).click()
const dir=process.env.PROOF_DIR
if(dir)await mkdir(dir,{recursive:true})
async function snapshot(tag){
  if(dir)await p.screenshot({path:join(dir,'route-'+tag+'.png'),animations:'disabled'})
}
function date(g,id,friend){
  const part=[2,5,9,16,23].indexOf(g.week)
  if(part<0)return g
  const row=nextLetter(g,id)
  assert.equal(row.part,part)
  assert.equal(row.locked,'')
  return keepDate(setEvening(replyTo(g,id,part,friend?0:1),id,part,g.week),id,part,friend?1:0,part%4)
}
function beforeChoice(id,friend){
  let g=build(read(start(false,8)),'studio')
  const later=id==='chi'||id==='tao'
  if(later)g=post(g,id)
  g=week(g,'consult',meet(id))
  if(later)g=desk(g,{kind:'note',id})
  g=desk(g,{kind:'media',id:'release',face:id})
  while(g.week<8){
    if(g.week===5)g=desk(g,{kind:'holiday',id})
    g=week(date(g,id,friend),'consult',g.week===4?meet(id):'outing',{friend})
  }
  const monday=g
  g=playWeek(schedule(schedule(g,{id:'consult'}),meet(id)))
  for(let n=0;g.phase==='read'&&n<200;n++){
    const opts=g.script[0].options
    if(opts?.some(o=>o.effect?.partner===id))return saveTurn(g,saveTurn(monday))
    g=advance(g,opts?0:undefined)
  }
  throw Error('No decision for '+id)
}
function finalReport(g,id,friend){
  assert.equal(g.week,8)
  assert.equal(g.phase,'report')
  g=read(nextWeek(g))
  while(g.week<32){
    const tonight=date(g,id,friend)
    g=week(tonight,'consult',g.week===9&&!friend?meet(id):'rest',{friend})
  }
  assert.equal(g.partner,friend?null:id)
  assert.equal(withHer(g,id).length,5)
  return saveTurn(reportWeek(g,'consult','rest'),saveTurn(g))
}
async function load(data){
  const raw=serialize(data)
  assert.ok(restoreLibrary(raw))
  await tap('读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'实际路线.json',mimeType:'application/json',buffer:Buffer.from(raw)})
  await tap('确认导入')
  await tap('继续游戏')
}
async function finish(){
  for(let i=0;i<55;i++){
    if(!await p.locator('.reading').count())return
    const choices=p.locator('.choices button')
    if(await choices.count())await choices.first().click()
    else await tap('快进')
  }
  throw Error('stuck reading')
}
const saved=async()=>restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
const unique=new Set()
try{
  await p.goto(target.href)
  for(const [n,id] of leads.entries())for(const friend of [true,false]){
    const lib=fresh()
    lib.settings.edition=(n+Number(friend)+Number(channel==='chrome'))%2?'family':'original'
    lib.settings.reduce=true
    lib.settings.speed=0
    lib.settings.muted=true
    lib.auto=beforeChoice(id,friend)
    const choice=lib.auto.game.script[0].options[friend?1:0]
    await load(lib)
    const btn=p.locator('.choices button').filter({hasText:choice.label})
    await btn.waitFor()
    assert.equal(await p.locator('main').getAttribute('data-edition'),lib.settings.edition)
    if(id==='chi')await snapshot(id+'-decision-'+lib.settings.edition)
    await btn.click()
    await finish()
    await button(/进入第 9 周/).waitFor()
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).auto.game.phase==='report',KEY)
    const after=await saved()
    assert.equal(after.auto.game.partner,friend?null:id)
    assert.equal(after.auto.game.meetings[id],3)
    await tap('菜单')
    await tap('回到主菜单')
    const final=finalReport(after.auto.game,id,friend)
    await load({...after,auto:final,manual:[after.auto,...after.manual.slice(1)]})
    await tap('查看结局')
    await finish()
    const caption=await p.locator('.ending-person').innerText()
    assert.ok(caption.includes(friend?'明天见':profiles[id].name),caption)
    if(id==='xu')await snapshot(id+'-end-'+lib.settings.edition)
    await tap('主菜单')
    await tap('读取存档')
    const [file]=await Promise.all([p.waitForEvent('download'),tap('导出备份')])
    const exported=restoreLibrary(await readFile(await file.path(),'utf8'))
    const g=exported.auto.game
    assert.equal(g.phase,'end')
    assert.equal(g.partner,friend?null:id)
    assert.equal(exported.manual[0].game.partner,g.partner)
    assert.deepEqual(exported.manual[0],after.auto)
    const lines=postscript(g)
    assert.equal(lines.length,2)
    assert.deepEqual(g.history.filter(v=>v.place===envelope(id)),lines)
    unique.add(lines[0].text)
    assert.equal(withHer(g,id).length,5)
    await tap('关闭')
    assert.deepEqual(issues,[])
    console.log(profiles[id].name,friend?'友情':'恋爱',lib.settings.edition,'8→32 周，手动档、五晚短讯与尾信核对通过')
  }
  assert.equal(unique.size,12)
  console.log(channel,browser.version(),target.protocol,'12 distinct epilogues and 60 dates')
}catch(e){
  console.log((await p.locator('body').ariaSnapshot()).slice(-650))
  await snapshot('failure')
  throw e
}finally{await browser.close()}
