// Inspect live geometry and switch panels with native keys and taps. No
// scrolling by test code between the action under test and the assertions.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {version} from '../../src/release.ts'
import {companyCase} from '../companyCase.ts'
import {week} from '../play.ts'
import {continueCompany} from '../../src/industry.ts'
import {sail,sailLock} from '../../src/voyage.ts'
import {KEY,fresh,restoreLibrary,saveTurn,serialize} from '../../src/storage.ts'
import {cast,leads} from '../../src/model.ts'
import {stationCost} from '../../src/coast.ts'
import {visitFee} from '../../src/rules.ts'

const channel=process.env.BROWSER||'chrome'
const target=browserTarget(process.argv[2])
const out=process.env.PROOF_DIR
const offline=target.protocol==='file:'
const desktop=[[1920,1080],[1600,900],[1536,864],[1440,810],[1366,768],[1280,800],[1280,720],[1152,648],[1024,768],[1024,600],[1024,576],[960,540]]
const small=[[768,1024],[844,390],[568,320],[390,844],[360,640],[320,568]]
const desk=[[1366,768],[1280,720],[1024,576],[844,390],[568,320],[390,844],[320,568]]
const samples={islands:[],quotes:[],ledger:[],invite:[]}
const browser=await chromium.launch({channel})
if(out)await mkdir(out,{recursive:true})
const first=companyCase('plain',1)
const company=continueCompany(companyCase('mint'))
const coast=companyCase('plain',23)
const built=sail(coast,{kind:'erect',id:'pier'})
const short=week(sail(built,{kind:'erect',id:'reed'}))
assert.ok(company.growth.after.week===33&&company.growth.history.at(-1).lines[0].stock===32)
assert.equal(short.week,24)
assert.match(sailLock(short,{kind:'erect',id:'tower'}),/批库存/)

async function sample(input,large,run){
  const data=fresh()
  data.auto=saveTurn(input)
  Object.assign(data.settings,{businessSize:large?1.15:1,size:large?1.15:1,muted:true,reduce:true})
  const value=serialize(data)
  const ctx=await browser.newContext({offline,locale:'zh-CN',hasTouch:true,reducedMotion:'reduce',viewport:{width:1366,height:768}})
  const p=await ctx.newPage()
  const {issues,requests}=observePage(p,target)
  p.setDefaultTimeout(11000)
  const b=(name,parent=p)=>parent.getByRole('button',{name,exact:typeof name==='string'})
  const frame=()=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))})
  const resize=async(width,height)=>{await p.setViewportSize({width,height});await frame()}
  const read=async()=>restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY)).auto.game
  const shot=async tag=>{
    if(!out)return
    await frame()
    await p.screenshot({animations:'disabled',path:join(out,tag+'-'+(large?'large':'normal')+'.png')})
  }
  const hit=async(loc,min=0)=>{
    const r=await loc.evaluate(el=>{
      const {left,top,width,height,bottom,right}=el.getBoundingClientRect()
      const x=left+width/2,y=top+height/2
      return {x,y,width,height,bottom,right,button:el.getAttribute('aria-label')??el.textContent,
        center:el.contains(document.elementFromPoint(x,y)),fits:left>=-1&&top>=-1&&bottom<=innerHeight+1&&right<=innerWidth+1}
    })
    assert.ok(r.center&&r.fits&&Math.min(r.width,r.height)>=min-.01,JSON.stringify([p.viewportSize(),large,r]))
    return r
  }
  const touch=async(loc,min=0)=>{
    const r=await hit(loc,min)
    await p.touchscreen.tap(r.x,r.y)
    await frame()
  }
  try{
    await p.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw)},{key:KEY,raw:value})
    await p.goto(target.href)
    await b('继续游戏').click()
    await (input.growth?.after?p.locator('.v-nav'):b(input.week>=23?'群岛海图':'研发中心')).waitFor()
    await frame()
    await run({p,b,read,frame,resize,hit,touch,shot,large})
    assert.deepEqual(issues,[])
    if(offline)assert.deepEqual([...requests],[target.href])
  }finally{await ctx.close()}
}
async function invites({p,b,read,frame,resize,hit,touch,shot,large}){
  await b('私人邀约').tap()
  const grid=p.locator('.invites .cast-grid')
  const note=p.locator('#day-invite')
  const send=b('发出邀约')
  const old=await read()
  for(const [width,height] of desk){
    await resize(width,height)
    await grid.evaluate(el=>el.closest('.scroll').scrollTop=0)
    await frame()
    for(const id of leads){
      const name=cast[id].name
      await touch(b(name,grid),40)
      assert.equal(await b(name,grid).getAttribute('aria-pressed'),'true')
      assert.ok((await note.innerText()).includes(name))
      if(id==='chi'||id==='tao'){
        await hit(b('前往招聘'))
      }else{
        assert.ok((await note.innerText()).includes('半周 / '+visitFee+' 万'))
        assert.equal(await send.getAttribute('aria-describedby'),'day-invite')
        await hit(send,40)
      }
    }
    await touch(b(cast.xia.name,grid),40)
    if([1366,568,320].includes(width))await shot('invite-'+width)
    samples.invite.push({width,height,large,choices:leads.length})
  }
  assert.deepEqual(await read(),old)
  await touch(send,40)
  await grid.waitFor({state:'detached'})
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).auto.game.plan.length===1,KEY)
  const g=await read()
  assert.equal(g.cash,old.cash)
  assert.deepEqual(g.plan,[{id:'visit',person:'xia'}])
}

async function islands({p,b,read,frame,resize,hit,touch,shot,large}){
  await b('群岛海图').tap()
  const make=b('在燕尾港建站'),body=p.locator('.chart-body')
  const jumped=b('看站点 · 燕尾港')
  await make.waitFor()
  const before=await read()
  for(const [width,height] of [...desktop,...small]){
    await resize(width,height)
    await body.evaluate(el=>el.scrollTop=0)
    await frame()
    const metrics=await body.evaluate(el=>{
      const bounds=q=>el.querySelector(q).getBoundingClientRect()
      const map=bounds('.marine-map'),cfg=bounds('.chart-config')
      return {width:el.scrollWidth-el.clientWidth,ratio:map.width/map.height,
        config:innerHeight-cfg.bottom,button:innerHeight-bounds('.station-quote .primary').bottom,
        last:bounds('.chart-water').bottom,view:el.clientHeight}
    })
    assert.ok(metrics.width<2&&Math.abs(metrics.ratio-16/9)<.01,JSON.stringify({width,height,large,metrics}))
    if(width>=901){
      await hit(make,40)
      assert.ok(metrics.button>=4&&metrics.config>=4,JSON.stringify({width,height,large,metrics}))
      for(const q of ['节能','标准','追踪','留货 45 批'])await hit(b(q),40)
    }
    if([1366,1280,1024,320,568].includes(width))await shot('chart-'+width+'x'+height)
    if(width<=900||height<=650){
      await hit(jumped,40)
      await jumped.focus()
      await p.keyboard.press('Enter')
      await frame()
      assert.ok(await p.locator('.station-content').evaluate(el=>el===document.activeElement))
      const y=await p.locator('.station-content').evaluate(el=>el.getBoundingClientRect().top)
      if(height>=560)await hit(make,40)
      assert.ok(y<height-52)
      await touch(b('回海图选址'),40)
      assert.equal(await b('燕尾港').evaluate(el=>el===document.activeElement),true)
      await hit(b('燕尾港'))
      await hit(jumped,40)
    }
    samples.islands.push({large,width,height,remaining:Math.round(metrics.button),controls:Math.round(metrics.config)})
  }
  // Changing locations, reading the assumptions or navigating does not erect a station.
  await touch(b('折青灯塔'))
  await touch(b('看站点 · 折青灯塔'),40)
  assert.ok(await p.locator('.station-quote .primary').isDisabled())
  await touch(b('回海图选址'),40)
  await touch(b('燕尾港'))
  await touch(jumped,40)
  const details=p.locator('.station-quote details')
  await details.locator('summary').tap()
  assert.ok(await details.evaluate(el=>el.open))
  await details.locator('summary').tap()
  assert.deepEqual(await read(),before)
  await touch(make,40)
  await b(/拾音调谐/).first().waitFor()
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).auto.game.isles.stations.length===1,KEY)
  const g=await read(),price=stationCost(before,'pier')
  assert.equal(g.cash,before.cash-price.cash)
  assert.equal(g.stock,before.stock-price.parts)
  assert.equal(g.company.spent,before.company.spent+1)
  assert.equal(g.isles.stations[0].tuned,false)
  await p.reload()
  await b('继续游戏').click()
  await b('群岛海图').tap()
  assert.deepEqual(await read(),g)
}
async function inventory({p,b,frame,resize,read,touch,shot,large}){
  await b('群岛海图').tap()
  const text=sailLock(short,{kind:'erect',id:'tower'})
  await b('折青灯塔').tap()
  const saved=await read()
  const quote=p.locator('.station-quote .primary')
  assert.equal((await quote.textContent()).trim(),text)
  assert.ok(await quote.isDisabled())
  for(const [width,height] of desk){
    await resize(width,height)
    await p.locator('.chart-body').evaluate(el=>el.scrollTop=0)
    await frame()
    if(width<=900||height<=650)await touch(b('看站点 · 折青灯塔'),40)
    if(width===320||width===1366)await shot('inventory-'+width)
    const wide=await p.locator('.station-quote').evaluate(el=>el.scrollWidth-el.clientWidth)
    assert.ok(wide<=2)
    await b('安排生产').waitFor()
    assert.ok(await quote.isDisabled())
    samples.quotes.push({large,width,height,blocked:text})
  }
  assert.deepEqual(await read(),saved)
}

async function ledger({p,b,read,frame,resize,hit,touch,shot,large}){
  await b('市场反馈',p.locator('.v-nav')).tap()
  const chart=p.locator('.v-chart')
  const plot=p.locator('.v-plot')
  const summary=chart.locator('.v-insight')
  const prev=b('上一份周账'),next=b('下一份周账')
  const current=plot.locator('button[aria-pressed=true]')
  const entry=async w=>{
    const name='第 '+w+' 周'
    assert.ok((await current.getAttribute('aria-label')).startsWith(name))
    assert.equal((await summary.locator('span').innerText()).trim(),name+' · '+(w===33?'预测':'实绩'))
    assert.ok((await p.locator('.v-ledger>.v-title h3').innerText()).startsWith(name))
  }
  const position=()=>plot.evaluate(el=>el.getBoundingClientRect().top)
  const g=await read()
  for(const [width,height] of desk){
    await resize(width,height)
    await p.mouse.move(2,2)
    await b('上周实绩').click()
    await current.focus()
    await chart.evaluate(el=>el.scrollIntoView({block:'center'}))
    await frame()
    await entry(32)
    const top=await position()
    const visible=await chart.evaluate(el=>{
      const pane=el.closest('.v-body')
      const s=pane.getBoundingClientRect(),r=el.getBoundingClientRect()
      return r.top>=s.top-1&&r.bottom<=s.bottom+1&&el.scrollWidth-el.clientWidth<=1
    })
    assert.ok(visible,JSON.stringify([large,width,height,top]))
    let drift=0
    for(const [key,w] of [['ArrowLeft',31],['ArrowRight',32],['Home',21],['End',33]]){
      await p.keyboard.press(key)
      await frame()
      await entry(w)
      const r=await hit(current)
      assert.equal(await current.evaluate(el=>el===document.activeElement),true)
      drift=Math.max(drift,Math.abs(top-await position()))
      assert.ok(drift<2,JSON.stringify([width,height,large,key,r,top,drift]))
    }
    assert.equal(await next.getAttribute('aria-disabled'),'true')
    await touch(next,40)
    await entry(33)
    await touch(prev,40)
    await entry(32)
    await touch(prev,40)
    await entry(31)
    await touch(next,40)
    await entry(32)
    await hit(current)
    if([1366,568,320].includes(width))await shot('ledger-'+width)
    const first=await hit(plot.locator('button').first())
    await p.mouse.move(first.x,first.y)
    await frame()
    assert.ok((await summary.innerText()).includes('预览'))
    assert.ok((await current.getAttribute('aria-label')).startsWith('第 32 周'))
    await current.focus()
    await p.keyboard.press('ArrowRight')
    await frame()
    await entry(33)
    await hit(current)
    samples.ledger.push({width,height,large,drift:Math.round(drift*10)/10})
  }
  assert.deepEqual(await read(),g)
}

try{
  for(const large of [false,true]){
    for(const [input,step] of [[first,invites],[coast,islands],[short,inventory],[company,ledger]]){
      await sample(input,large,step)
      console.log(channel,offline?'file':'web',large?'大字':'常规',step.name,'ok')
    }
  }
  const proof={version,channel,browser:browser.version(),offline,samples}
  if(out)await writeFile(join(out,'wayfinding.json'),JSON.stringify(proof,null,2)+'\n')
}finally{await browser.close()}
