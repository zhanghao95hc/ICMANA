// Exercise real old game exports in a disposable browser profile. Never read the player's profile.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import histories from './history.json' with {type:'json'}
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {fresh,KEY,serialize,parseLibrary,restoreLibrary,isGame,saveTurn} from '../../src/storage.ts'
import {nextWeek,playWeek,schedule} from '../../src/engine.ts'
import {propose} from '../../src/advisor.ts'
import {noteFor,pageAt} from '../../src/daybook.ts'
import {wallet} from '../../src/wardrobe.ts'
import {operatingIncome} from '../../src/operatingIncome.ts'
import {turn} from '../../src/venture.ts'
import {canContinue,runCompanyWeek} from '../../src/industry.ts'
import {read} from '../play.ts'

const mode=process.argv[2]
const target=browserTarget(process.argv[3])
const channel=process.env.BROWSER||'chrome'
const folder=process.argv[4]||'releases/复建资料/历史测试'
const expected={'3.9.0':15,'3.10.0':21,'3.11.0':5,quota:0}
assert.ok(Object.hasOwn(expected,mode),'Choose 3.9.0, 3.10.0, 3.11.0 or quota')
const files=histories.rows.filter(r=>r.release===mode)
assert.equal(files.length,expected[mode])
const rows=[]
for(const item of files){
  assert.match(item.file,/^[a-z0-9-]+\.json$/)
  const bytes=await readFile(join(folder,item.file))
  assert.equal(bytes.length,item.bytes)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256)
  rows.push([item.file.slice(item.file.indexOf('-')+1,-5),bytes.toString('utf8')])
}
const b=await chromium.launch({channel,headless:true})
const p=await b.newPage({offline:target.protocol==='file:',locale:'zh-CN',acceptDownloads:true,hasTouch:true,viewport:{width:1440,height:860}})
p.setDefaultTimeout(11000)
p.setDefaultNavigationTimeout(60000)
const {issues,requests}=observePage(p,target)
const button=(name,scope=p)=>scope.getByRole('button',{name,exact:true})
const tap=(name,scope)=>button(name,scope).tap()
const frame=()=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))})
async function adopt(raw){
  await p.goto(target.href)
  await tap('读取存档')
  const [f]=await Promise.all([p.waitForEvent('filechooser'),tap('导入')])
  await f.setFiles({name:'历史封存样本.json',mimeType:'application/json',buffer:Buffer.from(raw)})
  await tap('确认导入')
  // The inert title is already visible behind the save dialog. A visible
  // title button alone cannot establish that the import has been committed.
  await p.locator('.toast').filter({hasText:'备份已导入'}).waitFor()
  await p.getByRole('dialog',{name:'读取存档'}).waitFor({state:'detached'})
  const committed=restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
  assert.deepEqual(committed,restoreLibrary(raw))
  await p.reload()
  await button('读取存档').waitFor()
  const reopened=restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
  assert.deepEqual(reopened,restoreLibrary(raw))
}
async function backup(where){
  if(where==='play'){await tap('菜单');await tap('保存进度')}
  else if(where==='firm')await tap('存档',p.locator('.v-firm'))
  else if(where==='end')await tap('保存结局')
  else await tap('读取存档')
  const [dl]=await Promise.all([p.waitForEvent('download'),tap('导出备份')])
  const saved=parseLibrary(await readFile(await dl.path(),'utf8'))
  assert.ok(saved)
  await tap('关闭')
  if(where==='play')await tap('返回游戏')
  return saved
}
async function fast(){
  await frame()
  for(let i=0;i<60;i++){
    if(!await p.locator('.reading').count())return
    const opts=p.locator('.choices button')
    if(await opts.count())await opts.first().tap()
    else await tap('快进')
  }
  throw Error('Dialogue did not reach a decision')
}
async function checkChapter(id,raw){
  const lib=parseLibrary(raw)
  const g=lib.auto.game
  const where=g.growth?.after?'firm':g.phase==='end'?'end':'play'
  await adopt(raw)
  await tap('继续游戏')
  if(where==='play')await button('办公室全景').waitFor()
  const after=await backup(where)
  const best=new Map()
  for(const x of [lib.auto,...lib.manual].filter(Boolean).map(row=>row.game)){
    const k=x.daybook?.seed??x.route
    best.set(k,Math.max(best.get(k)??0,operatingIncome(x).total))
  }
  assert.equal(wallet(after).balance,[...best.values()].reduce((a,b)=>a+b,0))
  assert.deepEqual(after.auto.game,g)
  assert.deepEqual(after.auto.weekStart,lib.auto.weekStart)
  assert.deepEqual(after.settings,lib.settings)
  if(where==='firm'){
    await tap('推进第 '+turn(g)+' 周')
    await tap('结算并看反馈')
    await button('推进第 '+(turn(g)+1)+' 周').waitFor()
    const q=await backup('firm')
    assert.deepEqual(q.auto.game,runCompanyWeek(g))
    assert.ok(wallet(q).balance>=wallet(after).balance)
  }else if(where==='play'){
    if(id==='new'||id==='open'){
      let base=g
      for(const [action,label] of id==='new'?[['design','电路设计'],['layout','版图实现']]:[['layout','版图实现']]){
        await tap('研发中心')
        await tap(label)
        await button('办公室全景').waitFor()
        base=schedule(base,{id:action})
      }
      await tap('推进本周')
      await fast()
      await tap('进入第 2 周')
      await fast()
      await button('办公室全景').waitFor()
      assert.deepEqual((await backup('play')).auto.game,read(nextWeek(read(playWeek(base)))))
    }else if(mode==='3.10.0'){
      await p.keyboard.press('m')
      await p.locator('.post-nav').waitFor()
      await tap('关闭')
      await p.keyboard.press('v')
      await p.locator('.cell-console').waitFor()
      await tap('完成管理')
    }
    let last=g
    for(let i=g.week;i<=32;i++){
      assert.equal(last.week,i)
      assert.equal(last.phase,'plan')
      last=read(nextWeek(read(playWeek({...last,plan:propose(last).plan}))))
    }
    assert.ok(isGame(last)&&canContinue(last))
    assert.ok(parseLibrary(serialize({...fresh(),auto:saveTurn(last)})))
    for(const page of g.daybook?.pages??[])assert.deepEqual(pageAt(last,page.week),page)
    if(mode==='3.9.0'&&['w13','w23'].includes(id))assert.ok(last.daybook.pages.some(v=>v.week>g.week&&noteFor(v).serial))
  }
}
async function checkReceipt(id,raw){
  const old=JSON.parse(raw)
  assert.equal(old.closet,undefined)
  const balance={empty:0,report:86,report12:500,report22:1108,report32:2170}[id]
  await adopt(raw)
  await tap('继续游戏')
  const after=await backup('play')
  assert.equal(wallet(after).balance,balance)
  assert.deepEqual(after.manual,old.manual)
  assert.deepEqual(after.album,old.album)
  assert.deepEqual(JSON.parse(JSON.stringify(after.auto.game)),old.auto.game)
  await p.reload()
  await tap('继续游戏')
  if(id==='empty'){
    await button('办公室全景').waitFor()
    await p.keyboard.press('i')
  }else await tap('前往角色衣橱')
  assert.equal((await p.locator('.coin-balance b').innerText()).replaceAll(',',''),String(balance))
  await tap('衣橱金明细')
  await tap('返回衣橱')
  if(id!=='empty'){
    await tap('原版');await tap('雨落第一轨');await tap('购买立绘');await tap('确认购买')
    await p.locator('.newly-bought').waitFor()
    assert.equal((await p.locator('.coin-balance b').innerText()).replaceAll(',',''),String(balance-48))
    await tap('设为主视觉')
    const got=await backup('play')
    assert.deepEqual(got.auto.game,after.auto.game)
    assert.equal(wallet(got).balance,balance-48)
  }
}
async function checkQuota(){
  const data=fresh()
  Object.assign(data.settings,{edition:'original',reduce:true})
  data.closet={credited:{42:48},special:{},paid:[],favorites:[]}
  await adopt(serialize(data))
  await tap('角色衣橱');await tap('雨落第一轨');await tap('购买立绘')
  const len=await p.evaluate(()=>{
    let n=0
    for(let bit=1<<22;bit>0;bit>>=1){
      try{localStorage.setItem('isolated-quota-'+bit,'s'.repeat(bit));n+=bit}
      catch(e){if(e.name!=='QuotaExceededError')throw e}
    }
    let extra=0
    for(let bit=32;bit;bit>>=1){
      try{localStorage.setItem('q','s'.repeat(extra+bit));extra+=bit}
      catch(e){if(e.name!=='QuotaExceededError')throw e}
    }
    return n+extra
  })
  assert.ok(len>2000000)
  await tap('确认购买')
  await p.locator('.toast').filter({hasText:'未扣衣橱金'}).waitFor()
  assert.equal(await p.locator('.coin-balance b').innerText(),'48')
  assert.equal(await button('购买立绘').count(),1)
  assert.equal(await button('换上').count(),0)
  await tap('关闭')
  const check=await backup()
  assert.equal(wallet(check).balance,48)
  assert.equal(check.closet.paid.length,0)
  await p.reload();await tap('角色衣橱');await tap('雨落第一轨')
  assert.equal(await p.locator('.coin-balance b').innerText(),'48')
  await p.evaluate(()=>Object.keys(localStorage).filter(k=>k==='q'||k.startsWith('isolated-quota-')).forEach(k=>localStorage.removeItem(k)))
  await tap('购买立绘');await tap('确认购买');await tap('换上')
  await tap('关闭')
  await p.reload()
  const after=await backup()
  assert.equal(wallet(after).balance,0)
  assert.deepEqual(after.closet.paid,['shen-spring'])
  assert.equal(after.closet.special.shen,'spring')
  console.log(channel,len,'filled, failed safely, recovered, purchased exactly once')
}
try{
  if(mode==='quota')await checkQuota()
  for(const [id,raw] of rows){
    await (mode==='3.11.0'?checkReceipt:checkChapter)(id,raw)
    console.log(mode,id,'PASS')
  }
  assert.deepEqual(issues,[])
  if(target.protocol==='file:')assert.deepEqual([...requests],[target.href])
  console.log(channel,b.version(),target.protocol,mode,rows.length,'historical samples verified')
}finally{await b.close()}
