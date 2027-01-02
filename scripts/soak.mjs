// Real-time endurance run on a locally unpacked HTML, with a new browser
// profile. No virtual clock, forced collection during the run or external URL.
import {chromium} from 'playwright-core'
import {mkdir,writeFile,appendFile,readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {browserTarget,observePage} from './browser-target.mjs'
import {companyCase} from '../tests/companyCase.ts'
import {build,post} from '../tests/play.ts'
import {viewRoom} from '../src/management.ts'
import {KEY,fresh,saveTurn,serialize,restoreLibrary} from '../src/storage.ts'

const target=browserTarget(process.argv[2])
assert.equal(target.protocol,'file:')
const out=process.env.PROOF_DIR
assert.ok(out,'Choose a new PROOF_DIR for the soak log')
const minutes=Number(process.env.MINUTES??120)
const delay=Number(process.env.PERIOD??60)*1000
const rate=Number(process.env.CPU_RATE??4)
assert.ok(Number.isFinite(minutes)&&minutes>0&&Number.isFinite(delay)&&delay>=1000&&rate>=1)
const hash=createHash('sha256').update(await readFile(fileURLToPath(target))).digest('hex')
const channel=process.env.BROWSER||'chrome'
const options={channel,headless:true,args:rate>1?['--disable-gpu']:[]}
const sample=companyCase('public',23)
const current=viewRoom(post(build(sample,'branch'),'su','river'),'office')
const slot=saveTurn(current,saveTurn(sample))
const lib={...fresh(),auto:slot,manual:Array(6).fill(slot)}
lib.settings.muted=true
lib.settings.workspace='full'
const raw=serialize(lib)
const valid=restoreLibrary(raw)
assert.ok(valid)
await mkdir(out,{recursive:true})
const rows=join(out,'soak.jsonl')
await writeFile(rows,'',{flag:'wx'})
const browser=await chromium.launch(options)
const ctx=await browser.newContext({offline:true,locale:'zh-CN',viewport:{width:1366,height:768}})
const p=await ctx.newPage()
const {requests,issues}=observePage(p,target)
let ended=false
function warn(event){
  if(!ended)console.warn(new Date().toISOString(),event)
}
p.on('crash',()=>warn('renderer crashed'))
p.on('close',()=>warn('page closed'))
p.on('pageerror',e=>warn(e.message.slice(0,160)))
browser.on('disconnected',()=>warn('browser disconnected'))
p.on('framenavigated',frame=>{if(process.env.PROBE&&frame===p.mainFrame())warn('main navigation')})
const session=await ctx.newCDPSession(p)
const monitor=await browser.newBrowserCDPSession()
p.setDefaultTimeout(22000)
p.setDefaultNavigationTimeout(90000)
const btn=(name,root=p)=>root.getByRole('button',{name,exact:typeof name==='string'})
const click=(name,root)=>btn(name,root).click()
const ready=()=>btn('办公室全景').waitFor()
const waitFrame=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
const port=p.locator('.location-ribbon')
async function cycle(){
  await click('公司管理')
  await click('市场反馈',p.locator('.v-nav'))
  await p.locator('.v-sales').waitFor()
  await waitFrame()
  await click('完成管理')
  await click(/临津总部/,port)
  await btn(/栖川分部/,port).waitFor()
  await waitFrame()
  await click(/栖川分部/,port)
  await btn(/临津总部/,port).waitFor()
  await click('菜单')
  await click('回到主菜单')
  await click('角色衣橱')
  await click('全员图鉴')
  await p.locator('.dress-index .index-grid button').first().waitFor()
  assert.equal(await p.locator('.dress-index .index-grid button').count(),92)
  await click('欣赏已拥有的立绘',p.locator('.dress-index'))
  for(let i=0;i<4;i++){
    await p.keyboard.press('ArrowRight')
    await p.locator('.closet-full img').evaluate(el=>el.decode())
    await waitFrame()
  }
  await p.keyboard.press('Escape')
  await click('退出图鉴')
  await click('关闭')
  await click('继续游戏')
  await ready()
  await waitFrame()
}
async function memory(){
  const heap=await session.send('Runtime.getHeapUsage')
  const dom=await session.send('Memory.getDOMCounters')
  const metrics=Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
  const {processInfo}=await monitor.send('SystemInfo.getProcessInfo')
  const mb=n=>Math.round(n/1048576*100)/100
  let ram
  if(process.platform==='win32'){
    const ids=processInfo.map(r=>r.id).filter(v=>Number.isSafeInteger(v)&&v>0)
    // Only the launched process tree. Private bytes exclude shared libraries.
    const measure=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
      '(Get-Process -Id '+ids.join(',')+' -ErrorAction SilentlyContinue | Measure-Object -Property PrivateMemorySize64 -Sum).Sum'],
      {windowsHide:true,encoding:'utf8'})
    ram=mb(Number(measure.trim()))
  }
  return {jsMiB:mb(heap.usedSize),nativeMiB:mb(heap.embedderHeapUsedSize),buffersMiB:mb(heap.backingStorageSize),
    browserPrivateMiB:ram,...dom,liveNodes:await p.locator('*').count(),
    cpuTaskSeconds:metrics.TaskDuration,layouts:metrics.LayoutCount,frames:metrics.Frames}
}
try{
  await session.send('Emulation.setCPUThrottlingRate',{rate})
  await session.send('Performance.enable')
  const t=performance.now()
  await p.goto(target.href)
  await btn('读取存档').waitFor()
  const boot=Math.round(performance.now()-t)
  await click('读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'双城.json',mimeType:'application/json',buffer:Buffer.from(raw)})
  await click('确认导入')
  await click('继续游戏')
  await ready()
  const config={channel,version:browser.version(),boot,rate,hash,minutes,periodMs:delay,profileBytes:Buffer.byteLength(raw),settings:options.args,started:new Date().toISOString()}
  console.log(JSON.stringify(config))
  await writeFile(join(out,'setup.json'),JSON.stringify(config,null,2))
  const start=performance.now()
  const log=[]
  for(let n=0;;n++){
    if(process.env.PROBE)console.log('starting',n+1,'dt',Math.round(performance.now()-start),await memory())
    const before=performance.now()
    await cycle()
    const duration=performance.now()-before
    const elapsed=performance.now()-start
    const disk=restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
    assert.equal(disk?.auto?.game.week,23)
    assert.equal(disk.auto.game.cash,current.cash)
    assert.equal(disk.auto.game.company.town,'bay')
    assert.deepEqual(disk.manual,valid.manual)
    assert.deepEqual(issues,[])
    const row={n:n+1,ms:Math.round(elapsed),cycleMs:Math.round(duration),...await memory()}
    await appendFile(rows,JSON.stringify(row)+'\n')
    log.push(row)
    if(n===0||n%10===0||elapsed>=minutes*60_000)console.log(JSON.stringify(row))
    if(n===0||elapsed>=minutes*60_000)await p.screenshot({path:join(out,'office-'+n+'.png')})
    if(elapsed>=minutes*60_000)break
    await sleep(Math.max(0,Math.min(start+(n+1)*delay,start+minutes*60_000)-performance.now()))
  }
  // One end-of-run probe separates collectible objects from retained pages.
  await session.send('HeapProfiler.collectGarbage')
  const retained=await memory()
  const end=await p.evaluate(k=>localStorage.getItem(k),KEY)
  await p.reload()
  await click('继续游戏')
  await ready()
  const restored=restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
  assert.deepEqual(restored,restoreLibrary(end))
  assert.deepEqual(issues,[])
  assert.equal(requests.size,1)
  const output={...config,completed:new Date().toISOString(),cycles:log.length,first:log[0],last:log.at(-1),retained,network:0,restored:true}
  await writeFile(join(out,'summary.json'),JSON.stringify(output,null,2))
  console.log(JSON.stringify(output))
}catch(e){
  console.log('failure',issues.slice(0,5),'closed',p.isClosed(),'connected',browser.isConnected())
  await p.screenshot({path:join(out,'failure.png'),timeout:6000}).catch(e=>warn(e.message.slice(0,90)))
  console.log((await p.locator('body').ariaSnapshot({timeout:3000}).catch(()=>'' )).slice(-800))
  throw e
}finally{ended=true;await browser.close()}
