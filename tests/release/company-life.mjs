// Paired decisions from one ordinary W20 export. No fabricated sales, saves or UI state.
// From the source root: PROOF_DIR must be fresh. Only aggregate figures leave the browser.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {parseLibrary} from '../../src/storage.ts'
import {version} from '../../src/release.ts'
import {allClips} from '../../src/coast.ts'
import {closingStory} from '../../src/companyPortrait.ts'
import {turn,funds} from '../../src/venture.ts'
import {ownership} from '../../src/capital.ts'
import {achieved,letter} from '../../src/mandates.ts'

const target=browserTarget(process.argv[2])
assert.equal(target.protocol,'file:')
const root=process.env.PROOF_DIR
assert.ok(root,'Choose a new PROOF_DIR for the matched company run')
const digest=b=>createHash('sha256').update(b).digest('hex')
const sha256=digest(await readFile(fileURLToPath(target)))
const until=process.argv.includes('--smoke')?44:200
const label=(n)=>String(n).padStart(2,'0')
const sum=(rows,key)=>rows.reduce((n,v)=>n+(v[key]??0),0)
const weeks=[1,20,23,33,until===44?41:101,until+1]

async function runner(channel,kind,source){
  const out=join(root,channel+'-'+kind)
  await mkdir(root,{recursive:true})
  await mkdir(out)
  const listed=kind==='listed'
  const slow=channel==='msedge'&&process.argv.includes('--throttle')
  const browser=await chromium.launch({channel,headless:true,args:slow?['--disable-gpu']:[]})
  const ctx=await browser.newContext({offline:true,locale:'zh-CN',viewport:{width:1280,height:720},acceptDownloads:true})
  const p=await ctx.newPage()
  const {issues,requests}=observePage(p,target)
  const cdp=await ctx.newCDPSession(p)
  const monitor=await browser.newBrowserCDPSession()
  const log={version,sha256,browser:browser.version(),channel,kind,cpuRate:slow?4:1,until,
    seedFileSha256:source?digest(source):undefined,rows:[],points:[],targets:[],slots:[],memory:[],network:0}
  p.setDefaultTimeout(16000)
  p.setDefaultNavigationTimeout(90000)
  const at=s=>p.locator(s)
  const button=(name,where=p)=>where.getByRole('button',{name,exact:typeof name==='string'})
  const click=(name,where)=>button(name,where).click()
  const nav=name=>click(name,at('.v-nav'))
  const accounts=()=>click('公司管理')
  const back=()=>click('完成管理')
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
  const shot=async name=>{
    await frame()
    await p.screenshot({animations:'disabled',path:join(out,name+'.png')})
  }
  const timestamp=performance.now()
  const mb=n=>Math.round(n/10485.76)/100
  async function memory(week,when='running'){
    // No forced GC or pressure notifications. Same in-session browser, no reload through W200.
    const {processInfo}=await monitor.send('SystemInfo.getProcessInfo')
    const heap=await cdp.send('Runtime.getHeapUsage')
    const data={week,when,elapsedMs:Math.round(performance.now()-timestamp),jsMiB:mb(heap.usedSize),
      buffersMiB:mb(heap.backingStorageSize),elements:await at('*').count()}
    if(process.platform==='win32'){
      const ids=processInfo.filter(r=>r.type==='renderer'&&Number.isSafeInteger(r.id)&&r.id>0).map(r=>r.id)
      assert.ok(ids.length)
      const total=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
        '(Get-Process -Id '+ids.join(',')+' -ErrorAction SilentlyContinue | Measure-Object -Property PrivateMemorySize64 -Sum).Sum'],
        {windowsHide:true,encoding:'utf8'})
      assert.ok(Number(total)>0)
      data.rendererMiB=mb(Number(total))
    }
    log.memory.push(data)
  }
  async function story(){
    for(let n=0;n<36;n++){
      if(!await at('.reading').count())return
      const picks=at('.choices button')
      if(!await picks.count())await click('快进')
      else{
        const fix=picks.filter({hasText:'分开指示灯和模拟前端的回流路径'})
        await (await fix.count()?fix:picks.first()).click()
      }
    }
    throw new Error('Dialogue did not finish')
  }
  async function next(w){
    assert.match(await at('.week-index').innerText(),new RegExp('第 0?'+w+'\\s'))
    await click('经营简报')
    await click('填入空闲日程')
    await click('推进本周')
    if(await button('仍然推进').count())await click('仍然推进')
    await story()
    await click(w===32?'查看结局':/进入第.*周/)
    await story()
  }
  async function exportFile(){
    const [download]=await Promise.all([p.waitForEvent('download'),click('导出备份')])
    const bytes=await readFile(await download.path())
    const library=parseLibrary(bytes.toString('utf8'))
    assert.ok(library?.auto)
    return {library,bytes}
  }
  const previous=new Map(),history=new Map(),sent=[]
  let endReports,oldCash,baseCash
  async function check(w,{slot=weeks.indexOf(w)+1,after=w>32}={}){
    if(after)await click('存档')
    else{await click('菜单');await click('保存进度')}
    if(slot){
      await click('位置 '+label(slot)+' 空')
      await button('位置 '+label(slot)+' 第 '+w+' 周').waitFor()
    }
    const {library,bytes}=await exportFile()
    const game=library.auto.game,b=game.growth
    assert.equal(turn(game),w)
    if(slot){
      assert.deepEqual(library.manual[slot-1].game,game)
      previous.set(slot,library.manual[slot-1])
      log.slots.push(w)
    }
    for(const [i,data] of previous)assert.deepEqual(library.manual[i-1],data)
    if(w>=20){
      assert.equal(b.capital.partner.share,15)
      if(w>=23){
        assert.equal(ownership(b.capital),listed?69.7:85)
        assert.equal(b.capital.listing?.week,listed?22:undefined)
      }
      for(const row of b.history.filter(r=>r.week>=20)){
        if(history.has(row.week))assert.deepEqual(history.get(row.week),row)
        else history.set(row.week,row)
      }
      log.points.push({week:w,cash:funds(game),raised:b.capital.raised,share:ownership(b.capital),
        storyCash:game.cash,receipts:b.receipts,net:b.net,dividends:b.capital.listing?.dividends??0,
        reviews:b.capital.listing?.reviews??0,wins:b.capital.listing?.wins??0,saveBytes:bytes.byteLength})
    }
    if(after){
      assert.equal(game.reports.length,32)
      assert.equal(game.isles.stations.length,3)
      assert.equal(game.week,32)
      assert.equal(b.after.mode,'service')
      if(w===33){
        endReports=game.reports
        baseCash=game.cash
        assert.equal(b.after.cash,baseCash)
        const portrait=closingStory(game)
        assert.equal(portrait.passed,3)
        assert.equal(portrait.title,listed?'敲钟以后':'扩编的那一年')
        log.outcome=game.ending
        log.record=portrait.title
        log.handover={passed:portrait.passed,shipped:game.shipped,clips:allClips(game),
          team:b.after.delivery.team,cities:b.after.footprint.cities,stations:game.isles.stations.length}
        assert.equal(log.handover.team,13)
      }
      assert.deepEqual(game.reports,endReports)
      assert.deepEqual(b.after.delivery,previous.get(4).game.growth.after.delivery)
      assert.deepEqual(b.after.footprint,previous.get(4).game.growth.after.footprint)
      assert.equal(game.cash,baseCash)
      const tail=sent.slice(-4)
      assert.deepEqual((b.after.goals?.archive??[]).map(t=>t.start+3),tail.map(t=>t.week))
      for(const t of b.after.goals?.archive??[]){
        const seen=sent.find(k=>k.week===t.start+3)
        assert.ok(seen.text.includes(letter(t)))
        assert.ok(seen.text.startsWith('第 '+seen.week+' 周回信'))
        assert.equal(!seen.text.includes('未达成'),achieved(t))
      }
      if(oldCash){
        const changes=[]
        for(let prev=oldCash.week;prev<w;prev++)changes.push(history.get(prev))
        assert.ok(changes.every(Boolean))
        assert.equal(b.after.cash,oldCash.cash+sum(changes,'core')+sum(changes,'net')-sum(changes,'dividend')-sum(changes,'interest'))
      }
      oldCash={week:w,cash:b.after.cash}
    }
    await click('关闭')
    if(!after)await click('返回游戏')
    return {bytes,library}
  }
  let w=0
  try{
    if(slow)await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
    await p.goto(target.href)
    await button('开始游戏').waitFor()
    assert.equal(await button('继续游戏').count(),0)
    if(!source){
      await click('开始游戏')
      await story()
      for(w=1;w<20;w++){
        await button('办公室全景').waitFor()
        if(w===1){
          await accounts()
          await click('启动薄荷小队')
          await click('立项并扩招')
          await back()
          await check(w)
        }else if(w===2){
          await accounts()
          await nav('融资上市')
          await click('接受天使投资')
          await click('接受投资')
          await back()
        }else if(w===4){
          await accounts()
          await nav('园区扩招')
          await click('扩租一层')
          await click('签订租约')
          for(const [name,n] of [['研发',3],['验证',2],['制造',5],['市场',3]])
            await at('.v-firm').getByLabel(name+'人数',{exact:true}).fill(String(n))
          await click('批量招聘')
          await click('确认扩招')
          await shot('crew')
          await back()
        }else if(w===5||[9,13,17].includes(w)){
          await accounts()
          await nav('自主项目')
          if(w===5||w===13)await click(/玄岩/,at('.v-firm'))
          if(w===5){
            await click('立项 · 玄岩')
            await click('确认立项')
          }else{
            await click(/^改版 /)
            await click('启动改版')
          }
          await back()
        }
        await next(w)
      }
      const input=await check(20)
      log.seedFileSha256=digest(input.bytes)
      assert.equal(input.library.auto.game.growth.projects.length,2)
      assert.equal(input.library.auto.game.growth.capital.audit,undefined)
      await accounts()
      await nav('融资上市')
      await shot('week20')
      assert.ok(await button(/启动审计/).isEnabled())
      await back()
      assert.deepEqual(issues,[])
      assert.deepEqual([...requests],[target.href])
      await writeFile(join(out,'summary.json'),JSON.stringify({...log,until:19},null,2)+'\n',{flag:'wx'})
      return input.bytes
    }
    const pristine=parseLibrary(source.toString('utf8'))
    for(let i=0;i<2;i++)previous.set(i+1,pristine.manual[i])
    log.slots.push(1,20)
    await click('读取存档')
    await at('input[type=file]').setInputFiles({name:'第20周.json',mimeType:'application/json',buffer:source})
    await click('确认导入')
    await click('继续游戏')
    await button('办公室全景').waitFor()
    const initial=await check(20,{slot:0})
    assert.deepEqual(initial.library,pristine)
    await memory(20)
    for(w=20;w<=32;w++){
      await button('办公室全景').waitFor()
      if(w===23)await check(23)
      if(w<=23){
        await accounts()
        await nav('融资上市')
        if(!listed){
          assert.ok(await button(/启动审计/).isEnabled())
        }else if(w===20){
          await click(/启动审计/)
          await shot('audit')
          await click('提交申请')
        }else if(w===21){
          assert.equal(await button('挂牌发行').isEnabled(),false)
        }else if(w===22){
          await shot('offer')
          await click('挂牌发行')
          await click('敲钟上市')
          assert.match(await at('.v-firm').innerText(),/69\.7%/)
        }else await click('15%',at('.v-firm'))
        if(w===23)await shot('holdings')
        await back()
        if(w===20){
          const updated=(await check(w,{slot:0})).library.auto.game
          assert.equal(updated.cash,pristine.auto.game.cash-(listed?46:0))
          assert.equal(updated.growth.capital.audit,listed?20:undefined)
        }
      }
      if(w>=23&&w<=25){
        const name=['燕尾港','芦花荡','镜盐田'][w-23]
        await click('群岛海图')
        await click(w===25?'留货 0 批':'留货 30 批')
        await click(name)
        await click('在'+name+'建站')
        await click('返回工作室')
      }
      await next(w)
    }
    await at('.company-portrait summary').click()
    assert.match(await at('.company-portrait').innerText(),listed?/69\.7%/:/85%/)
    assert.match(await at('.company-portrait').innerText(),/三次验收通过 3 次/)
    await shot('record')
    await click('继续经营')
    await click('进入第 33 周')
    await button('推进第 33 周').waitFor()
    await check(33)
    await memory(33)
    let latest
    for(w=33;w<=until;w++){
      if((w-33)%4===0){
        const choice=(w-33)%8===0?(listed?/给股东的第二封信/:/原班厂房/):/把电话留在临津/
        // A product with no sales cannot open another production-volume challenge.
        const panel=at('.mandate-choices')
        const available=button(choice,panel)
        await (await available.count()?available:button(/把电话留在临津/,panel)).click()
        await button('放下约定').waitFor()
      }
      await click('推进第 '+w+' 周')
      await click('结算并看反馈')
      await button('推进第 '+(w+1)+' 周').waitFor()
      if(w%4===0){
        const block=at('.mandate-fresh')
        await block.waitFor()
        await frame()
        const box=await block.evaluate(el=>{
          const body=el.closest('.v-body')
          const a=el.getBoundingClientRect(),b=body.getBoundingClientRect()
          return {top:a.top-b.top,remaining:b.bottom-a.bottom,scroll:body.scrollTop}
        })
        assert.ok(box.top>=0&&box.remaining>=0&&box.scroll===0,JSON.stringify(box))
        const text=await block.locator('.mandate-reply').innerText()
        sent.push({week:w,text})
        log.targets.push({week:w,heading:text.split('\n')[0],...box})
        if([36,40,100,200].includes(w))await shot('week'+w)
        if(w%20===0||w===36)await memory(w)
        await click('去总览续选')
      }
      if(w%8===0||w===100||w===until){
        latest=(await check(w+1)).library
        assert.deepEqual(issues,[])
      }
      if(w%40===0)console.log(channel,kind,w,log.memory.at(-1).rendererMiB)
    }
    assert.deepEqual(log.slots,weeks)
    assert.equal(log.targets.length,(until-32)/4)
    assert.equal(history.size,until-19)
    assert.equal(latest.auto.game.growth.capital.listing?.reviews,listed?Math.floor((until-21)/4):undefined)
    if(listed)assert.equal(latest.auto.game.growth.capital.listing.dividends,sum([...history.values()],'dividend'))
    for(let n=20;n<=until;n++){
      const r=history.get(n)
      assert.equal(r.filing,listed&&n>=22?8:0)
      assert.equal(r.net,r.receipts-r.direct-r.wages-r.rent-r.filing)
      assert.equal(r.dividend,listed&&n>=23?Math.floor(Math.max(0,r.net)*.15):0)
      assert.equal(Boolean(r.review),listed&&n>=25&&(n-25)%4===0)
      log.rows.push(Object.fromEntries(['week','receipts','direct','wages','rent','filing','net','dividend','investment','raised','core','price'].map(k=>[k,r[k]])))
    }
    if(listed){
      const l=latest.auto.game.growth.capital.listing
      assert.equal(l.payout,15)
      assert.equal(l.float,18)
      assert.equal(Math.round(l.founderPaid*100),log.rows.reduce((n,r)=>n+Math.round(69.7*r.dividend),0))
      log.founderPaid=l.founderPaid
    }
    const last=log.points.at(-1)
    assert.equal(last.week,until+1)
    await nav('融资上市')
    await shot('capital')
    await p.reload()
    await click('读取存档')
    const reread=(await exportFile()).library
    assert.deepEqual(reread,latest)
    await click('关闭')
    await click('继续游戏')
    await button('推进第 '+(until+1)+' 周').waitFor()
    await frame()
    await memory(until+1,'reloaded')
    assert.deepEqual(issues,[])
    assert.deepEqual([...requests],[target.href])
    log.restored=true
    await writeFile(join(out,'summary.json'),JSON.stringify(log,null,2)+'\n',{flag:'wx'})
    console.log(channel,kind,'PASS',log.outcome,last.cash,last.dividends,last.reviews,log.slots,log.targets.length)
    return log
  }catch(e){
    console.log(channel,kind,w,(await p.locator('body').ariaSnapshot().catch(()=>'')).slice(-950))
    await shot('failure').catch(()=>{})
    throw e
  }finally{await browser.close()}
}
const first=await runner('chrome','opening')
const comparisons=[]
for(const channel of until===44?['chrome']:['chrome','msedge']){
  const hold=await runner(channel,'held',first)
  const ipo=await runner(channel,'listed',first)
  assert.equal(hold.seedFileSha256,ipo.seedFileSha256)
  assert.equal(hold.outcome,ipo.outcome)
  assert.deepEqual(hold.handover,ipo.handover)
  const extra=ipo.points.at(-1).raised-hold.points.at(-1).raised
  const delta=ipo.points.at(-1).cash-hold.points.at(-1).cash
  assert.equal(extra,ipo.rows.find(row=>row.week===22).raised)
  const timeline=[]
  let change=0
  for(const [index,r] of ipo.rows.entries()){
    const s=hold.rows[index]
    for(const key of ['week','wages','rent','receipts','direct','core'])assert.equal(r[key],s[key],r.week+' '+key)
    assert.equal(r.investment-s.investment,r.week===20?46:0)
    change+=r.raised-s.raised-(r.investment-s.investment)-r.filing-r.dividend
    timeline.push({week:r.week,extraCash:change})
  }
  for(const a of ipo.points.filter(v=>v.week>=23)){
    const b=hold.points.find(v=>v.week===a.week)
    assert.equal(a.cash-b.cash,timeline[a.week-21].extraCash)
  }
  assert.equal(change,delta)
  comparisons.push({channel,extra,audit:46,filing:sum(ipo.rows,'filing'),dividends:sum(ipo.rows,'dividend'),delta,
    firstDeficit:timeline.find(r=>r.week>22&&r.extraCash<0)?.week,timeline})
  console.log(channel,'matched W20 to W'+until,extra,'raised',delta,'cash difference')
}
if(comparisons.length===2)assert.deepEqual(comparisons[0].timeline,comparisons[1].timeline)
await writeFile(join(root,'comparison.json'),JSON.stringify({version,sha256,seedFileSha256:digest(first),until,comparisons},null,2)+'\n',{flag:'wx'})
