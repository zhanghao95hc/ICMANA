// Reproduce a past data-loss scenario only in disposable contexts. No real player files.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fresh,KEY,parseLibrary,serialize,saveTurn} from '../src/storage.ts'
import {start} from '../src/engine.ts'
import {islandSample} from '../tests/checkpoints.ts'
import {observePage,browserTarget} from './browser-target.mjs'

const baseline=process.argv.includes('--baseline')
const target=browserTarget(process.argv.slice(2).find(v=>!v.startsWith('--')))
const offline=target.protocol==='file:'
const channel=process.env.BROWSER||'chrome'
const browser=await chromium.launch({channel,headless:true})
const issues=[]
const click=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).click()
const visible=(p,text)=>p.getByText(text,{exact:typeof text==='string'}).first().waitFor()
const raw=p=>p.evaluate(key=>localStorage.getItem(key),KEY)
const disk=async p=>JSON.parse(await raw(p))
const root=p=>p.getByRole('button',{name:'开始游戏',exact:true}).waitFor()
const backup=(data)=>({name:'测试公司.json',mimeType:'application/json',buffer:Buffer.from(serialize(data))})
const download=async(p,button)=>{
 const [event]=await Promise.all([p.waitForEvent('download'),click(p,button)])
 return readFile(await event.path(),'utf8')
}
const shot=async(p,label)=>{
 if(!process.env.PROOF_DIR)return
 await p.screenshot({path:join(process.env.PROOF_DIR,[channel,offline?'file':'web',label].join('-')+'.png'),animations:'disabled'})
}
async function scenario(name,run){
 const c=await browser.newContext({offline,reducedMotion:'reduce',acceptDownloads:true,viewport:{width:1366,height:768}})
 async function page(lib){
  const p=await c.newPage()
  p.setDefaultTimeout(8500)
  const watch=observePage(p,target)
  await p.goto(target.href)
  if(lib){
   await p.evaluate(([k,v])=>localStorage.setItem(k,v),[KEY,serialize(lib)])
   await p.reload()
  }
  await root(p)
  assert.equal(p.url(),target.href)
  assert.match(await p.title(),/心动阈值/)
  assert.equal(await p.locator('vite-error-overlay').count(),0)
  issues.push(watch.issues)
  return p
 }
 try{await run(page);console.log(name,'OK')}
 finally{await c.close()}
}
const fill=p=>p.evaluate(()=>{
 let id=0
 for(let size=1048576;size>=8;size>>=1){
  for(let n=0;n<32;n++){
   try{localStorage.setItem('quota-test-'+id++,'Q'.repeat(size))}catch{break}
  }
 }
})
const free=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('quota-test-')).forEach(k=>localStorage.removeItem(k)))
const full={...fresh(),auto:saveTurn(islandSample()),manual:Array.from({length:6},(_,n)=>saveTurn(start(false,n)))}
full.album.pinned='xia'
full.closet={paid:[],special:{},credited:{'123':200},favorites:[]}
assert.ok(parseLibrary(serialize(full)))
try{
 console.log(channel,browser.version(),offline?'offline':'web',baseline?'3.12.0 reproduction':'candidate')
 await scenario('Two tabs',async page=>{
  const a=await page(),b=await page()
  await click(a,'开始游戏');await click(a,'存档');await click(a,'位置 01 空')
  await visible(a,/进度已存入位置 01/)
  const original=await raw(a)
  assert.ok(JSON.parse(original).manual[0])
  await b.bringToFront()
  await click(b,'切换至夏岚')
  if(!baseline){
   await visible(b,/其他窗口|另一窗口/)
   await shot(b,'conflict')
   assert.equal(await raw(b),original)
   await click(b,'读取存档')
   const branch=await download(b,'导出备份')
   assert.equal(parseLibrary(branch)?.album.pinned,'xia')
   await click(b,'载入本机记录')
   await click(b,'放弃本页更改')
   await b.getByRole('button',{name:'继续游戏'}).waitFor()
  }
  await a.reload();await root(a)
  assert.equal(!!(await disk(a)).manual[0],!baseline)
  assert.equal(await a.getByRole('button',{name:'继续游戏'}).count(),baseline?0:1)
 })
 await scenario('Full storage / manual save',async page=>{
  const p=await page()
  await click(p,'开始游戏');await click(p,'存档')
  await p.waitForFunction(k=>!!localStorage.getItem(k),KEY)
  const before=await raw(p)
  await fill(p)
  await click(p,'位置 01 空')
  await visible(p,baseline?/进度已存入位置 01/:/没有写入|未保存到本机/)
  await shot(p,'quota')
  assert.equal(await raw(p),before)
  if(!baseline){
   assert.equal(await p.getByText(/进度已存入/).count(),0)
   await free(p);await click(p,'位置 01 空')
   await visible(p,/进度已存入位置 01/)
  }
  await p.reload();await root(p)
  assert.equal(!!(await disk(p)).manual[0],!baseline)
 })
 await scenario('Full storage / import',async page=>{
  const p=await page()
  await click(p,'开始游戏');await click(p,'存档')
  await p.waitForFunction(k=>!!localStorage.getItem(k),KEY)
  const old=await raw(p)
  await fill(p)
  const run=async()=>{await p.locator('input[type=file]').setInputFiles(backup(full));await click(p,'确认导入')}
  await run()
  await visible(p,baseline?/备份已导入/:/导入失败|没有写入/)
  assert.equal(await raw(p),old)
  if(!baseline){
   await p.getByRole('button',{name:'位置 01 空'}).waitFor()
   assert.equal(await p.getByText(/备份已导入/).count(),0)
   await free(p);await run()
   await visible(p,/备份已导入/)
  }
  await p.reload();await root(p)
  const after=await disk(p)
  assert.equal(after.auto.game.week,baseline?1:23)
  if(!baseline){
   assert.deepEqual(after.closet,full.closet)
   assert.deepEqual(after.album,full.album)
   assert.deepEqual(after.manual,full.manual)
   assert.deepEqual(after.auto,full.auto)
  }
 })
 await scenario('One bad slot',async page=>{
  const bad=structuredClone(full)
  bad.manual[5].game.week=-1
  const p=await page(bad)
  await click(p,'读取存档')
  assert.equal(await raw(p),serialize(bad))
  if(baseline)assert.equal(await p.getByRole('button',{name:/^位置 .*第 1 周/}).count(),0)
  else{
   await visible(p,/位置 06.*损坏/)
   await shot(p,'recovery')
   assert.equal(await download(p,'下载原始记录'),serialize(bad))
   const repaired=parseLibrary(await download(p,'导出可恢复副本'))
   assert.equal(repaired.manual.filter(Boolean).length,5)
   assert.equal(repaired.auto.game.week,23)
   assert.equal(await raw(p),serialize(bad))
   await click(p,'恢复可用进度');await click(p,'确认恢复')
   await visible(p,/已恢复/)
   await p.reload();await root(p)
   const data=await disk(p)
   assert.deepEqual(data.manual.slice(0,5),full.manual.slice(0,5))
   assert.equal(data.manual[5],null)
   assert.deepEqual(data.closet,full.closet)
  }
 })
 if(!baseline){
  await scenario('Quota on gameplay / retry / reject invalid file',async page=>{
   const p=await page()
   await fill(p)
   await click(p,'开始游戏')
   await visible(p,/进度仅在此窗口/)
   assert.equal(await raw(p),null)
   await click(p,/检查存档/)
   const memory=parseLibrary(await download(p,'导出备份'))
   assert.ok(memory.auto)
   await free(p);await click(p,'重试保存')
   await visible(p,/已保存本页进度/)
   const before=await raw(p)
   assert.deepEqual(parseLibrary(before),memory)
   await p.locator('input[type=file]').setInputFiles(backup({...full,v:2}))
   await visible(p,/记录来自更新/)
   assert.equal(await raw(p),before)
   await p.reload();await root(p)
   await p.getByRole('button',{name:'继续游戏'}).waitFor()
  })
  await scenario('No lock provider / no persistent storage',async page=>{
   const p=await page()
   await p.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}))
   await p.reload()
   await click(p,'开始游戏');await visible(p,/无法协调多个窗口/)
   assert.equal(await raw(p),null)
   const q=await page()
   await q.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('disabled','SecurityError')}}))
   await q.reload()
   await click(q,'开始游戏');await visible(q,/进度仅在此窗口/)
   await click(q,'存档')
   assert.ok(parseLibrary(await download(q,'导出备份')).auto)
   await click(q,'位置 02 空')
   await visible(q,/未保存到本机/)
  })
  if(process.argv.includes('--stress'))await scenario('100 alternating tab writes',async page=>{
   const a=await page(full),b=await page()
   for(const p of [a,b])p.on('dialog',async dialog=>{assert.equal(dialog.type(),'beforeunload');await dialog.accept()})
   for(let i=0;i<100;i++){
    const [writer,stale]=i%2?[b,a]:[a,b]
    if(i){
     await writer.reload();await root(writer)
    }
    await writer.bringToFront()
    const old=await disk(writer)
    if(i%3===0){
     await click(writer,'游戏设置')
     await click(writer,old.settings.edition==='family'?'原版':'全年龄版')
     await click(writer,'关闭')
    }else if(i%3===1){
     await click(writer,'角色衣橱')
     await click(writer,old.album.wardrobe?.xia==='after'?'发布会':'下班以后')
     await click(writer,'设为主视觉')
     await root(writer)
    }else{
     await click(writer,'读取存档')
     await click(writer,'位置 0'+(i%6+1)+' 第 1 周');await click(writer,'读取')
     await click(writer,'菜单');await click(writer,'回到主菜单')
    }
    await writer.waitForFunction(([k,previous])=>JSON.parse(localStorage.getItem(k))._revision!==previous,[KEY,old._revision])
    const changed=await raw(writer)
    const now=parseLibrary(changed)
    assert.deepEqual(now.manual,full.manual)
    assert.deepEqual(now.closet,full.closet)
    if(i%3===0)assert.notEqual(now.settings.edition,old.settings.edition)
    if(i%3===1)assert.notEqual(now.album.wardrobe.xia,old.album.wardrobe?.xia)
    if(i%3===2)assert.equal(now.auto.game.daybook.seed,i%6)
    await stale.bringToFront()
    await click(stale,'切换至沈知微')
    await visible(stale,/进度仅在此窗口/)
    assert.equal(await raw(stale),changed)
    if(i%20===19)console.log('round',i+1)
   }
  })
 }
 assert.deepEqual(issues.flat(),[])
} finally{await browser.close()}
