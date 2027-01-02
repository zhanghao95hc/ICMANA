// Independent, disposable contexts for denied IndexedDB, mid-transaction
// aborts, reservations without data, and both sides of the trial handover.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {KEY,TRIAL_KEY,serialize,fresh,restoreLibrary,saveTurn} from '../../src/storage.ts'
import {companyCase} from '../companyCase.ts'
import {reportWeek} from '../play.ts'
import {version} from '../../src/release.ts'

const url=browserTarget(process.argv[2])
const offline=url.protocol==='file:'
const channel=process.env.BROWSER||'chrome'
const b=await chromium.launch({channel,headless:true})
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'})
const click=(p,name)=>button(p,name).click()
const raw=(p,key=KEY)=>p.evaluate(k=>localStorage.getItem(k),key)
const action=async(p,raw)=>{
  await click(p,'读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'完整备份.json',mimeType:'application/json',buffer:Buffer.from(raw)})
  await click(p,'确认导入')
  await p.locator('.toast').filter({hasText:'备份已导入'}).waitFor()
}
const waitWrite=async(p,k=KEY,prev=null)=>{
  await p.waitForFunction(([key,before])=>localStorage.getItem(key)!==before,[k,prev])
}
async function booking(p){
  await click(p,'角色衣橱')
  await click(p,'雨落第一轨')
  await click(p,'购买立绘')
}
const finish=async p=>{
  await click(p,'确认购买')
  await p.locator('.newly-bought').waitFor()
  const record=restoreLibrary(await raw(p))
  assert.deepEqual(record.closet.paid,['shen-spring'])
}
const purse=fresh()
Object.assign(purse.settings,{edition:'original',reduce:true,muted:true})
purse.closet={credited:{42:48},special:{},paid:[],favorites:[]}
const week=companyCase('mint',12)
const sample=fresh()
sample.auto=saveTurn(reportWeek(week),saveTurn(week))
sample.settings.reduce=true
sample.settings.muted=true
const dbName=KEY+'.writer'
const ticket=async(p,change=false)=>p.evaluate(([name,change])=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(name)
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
    const db=open.result
    const tx=db.transaction('order',change?'readwrite':'readonly')
    const store=tx.objectStore('order'),lookup=store.get('areas')
    lookup.onsuccess=()=>{
      if(change)store.put({...lookup.result,full:crypto.randomUUID()},'areas')
    }
    tx.oncomplete=()=>{resolve(lookup.result);db.close()}
    tx.onabort=()=>reject(tx.error)
  }
}),[dbName,change])
const formats=async p=>{
  const data=await ticket(p)
  for(const [name,value] of Object.entries(data)){
    assert.ok(name==='full'||name==='trial')
    assert.match(value,/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i)
  }
}
async function scenario(label,run){
  const ctx=await b.newContext({offline,locale:'zh-CN',viewport:{width:1280,height:720},acceptDownloads:true})
  const reports=[]
  const page=async(trial=false,mode='')=>{
    const p=await ctx.newPage()
    p.setDefaultTimeout(16000)
    p.setDefaultNavigationTimeout(60000)
    reports.push(observePage(p,url))
    if(mode)await p.addInitScript(({mode,name})=>{
      if(mode==='denied')Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('disabled','SecurityError')}})
      if(mode==='timeout')Object.defineProperty(window,'indexedDB',{value:{open:()=>({})}})
      if(mode==='abort'){
        const put=IDBObjectStore.prototype.put
        IDBObjectStore.prototype.put=function(...params){
          const result=put.apply(this,params)
          if(this.transaction.db.name===name)this.transaction.abort()
          return result
        }
      }
    },{mode,name:dbName})
    await p.goto(url.href+(trial?'#trial-12':''))
    await button(p,'开始游戏').waitFor()
    assert.equal(await p.locator('.edition-link small').textContent(),version)
    return p
  }
  try{
    await run(page)
    for(const r of reports){
      assert.deepEqual(r.issues,[])
      if(offline)assert.deepEqual([...r.requests],[url.href])
    }
    console.log(channel,label,'PASS')
  }finally{await ctx.close()}
}

try{
  for(const delay of ['short','timeout'])await scenario('import queue '+delay,async page=>{
    const p=await page(false)
    await action(p,serialize(purse))
    const before=await raw(p),marker=await ticket(p)
    const input=serialize(sample)
    const stage=async()=>{
      await click(p,'读取存档')
      await p.locator('input[type=file]').setInputFiles({name:'新公司.json',mimeType:'application/json',buffer:Buffer.from(input)})
      await button(p,'确认导入').waitFor()
    }
    await stage()
    await p.evaluate(k=>new Promise(ready=>{
      navigator.locks.request(k,()=>new Promise(release=>{window.unlock=release;ready()}))
    }),dbName)
    await click(p,'确认导入')
    const wait=p.locator('[role=status][data-writing]').filter({hasText:'正在导入备份'})
    await wait.waitFor()
    assert.equal(await raw(p),before)
    assert.deepEqual(await ticket(p),marker)
    assert.equal(await button(p,'导入').isDisabled(),true)
    assert.equal(await p.evaluate(()=>{
      const e=new Event('beforeunload',{cancelable:true})
      window.dispatchEvent(e)
      return e.defaultPrevented
    }),true)
    await p.keyboard.press('Escape')
    await p.getByRole('dialog',{name:'读取存档'}).waitFor()
    if(delay==='timeout'){
      await p.locator('.toast').filter({hasText:'导入失败，当前进度未切换'}).waitFor()
      assert.equal(await p.evaluate(async k=>(await navigator.locks.query()).pending.some(r=>r.name===k),dbName),false)
    }
    await p.evaluate(()=>window.unlock())
    if(delay==='timeout'){
      // Join the queue behind any abandoned request before checking the disk.
      await p.evaluate(k=>navigator.locks.request(k,()=>{}),dbName)
      assert.equal(await raw(p),before)
      assert.deepEqual(await ticket(p),marker)
      assert.equal(await button(p,'导入').isEnabled(),true)
      await p.locator('input[type=file]').setInputFiles({name:'重试.json',mimeType:'application/json',buffer:Buffer.from(input)})
      await click(p,'确认导入')
    }
    await p.locator('.toast').filter({hasText:'备份已导入'}).waitFor()
    assert.deepEqual(restoreLibrary(await raw(p)),restoreLibrary(input))
    assert.notDeepEqual(await ticket(p),marker)
    await p.reload()
    await button(p,'继续游戏').waitFor()
    assert.deepEqual(restoreLibrary(await raw(p)),restoreLibrary(input))
  })
  for(const mode of ['denied','timeout','abort'])await scenario(mode,async page=>{
    const p=await page(false,mode)
    await click(p,'开始游戏')
    await p.locator('.save-warning').filter({hasText:'无法协调'}).waitFor()
    assert.equal(await raw(p),null)
    await click(p,'存档')
    const [backup]=await Promise.all([p.waitForEvent('download'),click(p,'导出备份')])
    assert.equal(restoreLibrary(await readFile(await backup.path(),'utf8')).auto.game.week,1)
    await click(p,'位置 01 空')
    await p.locator('.toast').filter({hasText:'未保存到本机'}).waitFor()
    assert.equal(await raw(p),null)
    const q=await page()
    await click(q,'切换至夏岚')
    await waitWrite(q)
    assert.equal(restoreLibrary(await raw(q)).album.pinned,'xia')
  })
  await scenario('failure releases only the reserved ticket',async page=>{
    const p=await page()
    await action(p,serialize(purse))
    const other=await page()
    const before=await ticket(p)
    const old=await raw(p)
    await booking(p)
    await p.evaluate(key=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k===key)throw new DOMException('limit','QuotaExceededError')
        return write.call(this,k,v)
      }
    },KEY)
    await click(p,'确认购买')
    await p.locator('.toast').filter({hasText:'未扣衣橱金'}).waitFor()
    assert.deepEqual(await ticket(p),before)
    assert.equal(await raw(p),old)
    await booking(other)
    await finish(other)
    const after=await ticket(other)
    assert.notDeepEqual(after,before)
    assert.deepEqual(Object.keys(after),['full'])
    await formats(other)
  })
  await scenario('reserved ticket after interruption',async page=>{
    const p=await page()
    await action(p,serialize(purse))
    const old=await raw(p)
    await booking(p)
    await ticket(p,true)
    await click(p,'确认购买')
    await button(p,'核对存档').waitFor()
    assert.equal(await raw(p),old)
    await click(p,'核对存档')
    await Promise.all([p.waitForEvent('load'),click(p,'载入本机记录')])
    await booking(p)
    await finish(p)
    await formats(p)
  })
  for(const side of [KEY,TRIAL_KEY])await scenario('stale '+(side===KEY?'destination':'source'),async page=>{
    const p=await page(true)
    await action(p,serialize(sample))
    const peer=await page(side===TRIAL_KEY)
    await click(p,'继续游戏')
    await click(p,'试玩小结')
    await click(p,'带档继续')
    await button(p,'确认接续试玩').waitFor()
    // Hide the external update in the first window. The transaction must
    // still notice the changed ticket for the corresponding save area.
    await p.evaluate(key=>{
      const read=Storage.prototype.getItem
      const old=localStorage.getItem(key)
      window.frozen=true
      Storage.prototype.getItem=function(name){
        return window.frozen&&name===key?old:read.call(this,name)
      }
    },side)
    const initial=await raw(peer,side)
    await click(peer,'切换至夏岚')
    await waitWrite(peer,side,initial)
    const edited=await raw(peer,side)
    assert.equal(restoreLibrary(edited).album.pinned,'xia')
    const before=await ticket(peer)
    await click(p,'确认接续试玩')
    await p.locator('.toast').filter({hasText:'未切换到完整模式。其他窗口'}).waitFor()
    await p.evaluate(()=>window.frozen=false)
    assert.deepEqual(await ticket(peer),before)
    assert.equal(await raw(peer,side),edited)
    if(side===TRIAL_KEY)assert.equal(await raw(peer),null)
    assert.equal(restoreLibrary(await raw(peer,TRIAL_KEY)).auto.game.week,12)
    await formats(peer)
  })
  await scenario('trial and full write independently',async page=>{
    const a=await page(false),b=await page(true)
    await Promise.all([click(a,'切换至夏岚'),click(b,'切换至林听雨')])
    await waitWrite(a)
    await waitWrite(b,TRIAL_KEY)
    assert.equal(restoreLibrary(await raw(a)).album.pinned,'xia')
    assert.equal(restoreLibrary(await raw(b,TRIAL_KEY)).album.pinned,'lin')
    assert.deepEqual(Object.keys(await ticket(a)).sort(),['full','trial'])
    await formats(a)
  })
  console.log(version,b.version(),url.protocol,'writer order verified')
}finally{await b.close()}
